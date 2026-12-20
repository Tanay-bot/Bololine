#!/usr/bin/env bash
# Local Postgres test for the BoloLine migrations (no Docker, no Supabase CLI, no root).
#
#   bash scripts/db/local-test.sh
#
# What it does:
#   1. Downloads a portable PostgreSQL 17 server (zonky embedded-postgres) into a
#      cache folder if it is missing. No root and no apt-get needed.
#   2. Starts a throw-away cluster on a private unix socket (no TCP port).
#   3. Applies supabase/migrations/20261217000001_marketing.sql and then
#      20261220000001_core.sql (twice, to prove it is re-runnable).
#   4. Runs the schema, constraint and row-level-security checks in run-tests.cjs.
#
# Requirements: bash, curl, unzip, tar (xz), node + npm.
# The cache and the temporary cluster live outside the repo; nothing in the
# project is modified by a test run.
#
# Environment overrides:
#   BOLOLINE_PG_VERSION  PostgreSQL version (default 17.12.0)
#   BOLOLINE_PG_CACHE    cache folder (default ${TMPDIR:-/tmp}/bololine-pg)
#   BOLOLINE_PG_PORT     unix socket port name (default 55432)

set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
PG_VERSION="${BOLOLINE_PG_VERSION:-17.12.0}"
CACHE_DIR="${BOLOLINE_PG_CACHE:-${TMPDIR:-/tmp}/bololine-pg}"
PORT="${BOLOLINE_PG_PORT:-55432}"
DIST="$CACHE_DIR/dist"
JAR="$CACHE_DIR/pg-$PG_VERSION.jar"

for tool in curl tar node npm; do
  if ! command -v "$tool" >/dev/null 2>&1; then
    echo "Missing required tool: $tool" >&2
    exit 2
  fi
done

if [ ! -x "$DIST/bin/postgres" ]; then
  echo "==> Downloading PostgreSQL $PG_VERSION server binaries (one time)"
  mkdir -p "$CACHE_DIR"
  curl -fsSL -o "$JAR" \
    "https://repo1.maven.org/maven2/io/zonky/test/postgres/embedded-postgres-binaries-linux-amd64/${PG_VERSION}/embedded-postgres-binaries-linux-amd64-${PG_VERSION}.jar"
  rm -rf "$DIST"
  mkdir -p "$DIST"
  TXZ="$CACHE_DIR/postgres-linux-x86_64.txz"
  if command -v unzip >/dev/null 2>&1; then
    unzip -p "$JAR" postgres-linux-x86_64.txz > "$TXZ"
  elif command -v python3 >/dev/null 2>&1; then
    python3 - "$JAR" "$TXZ" <<'PY'
import sys, zipfile
with zipfile.ZipFile(sys.argv[1]) as z:
    with z.open("postgres-linux-x86_64.txz") as src, open(sys.argv[2], "wb") as dst:
        dst.write(src.read())
PY
  else
    echo "Need unzip or python3 to unpack $JAR" >&2
    exit 2
  fi
  tar -xJf "$TXZ" -C "$DIST"
  rm -f "$TXZ"
fi

if [ ! -d "$CACHE_DIR/node_modules/pg" ]; then
  echo "==> Installing the pg client module into the cache (one time)"
  npm install --prefix "$CACHE_DIR" --no-audit --no-fund --silent pg
fi

WORK="$(mktemp -d "${TMPDIR:-/tmp}/bololine-db-test.XXXXXX")"
cleanup() {
  if [ -d "$WORK/data" ] && "$DIST/bin/pg_ctl" -D "$WORK/data" status >/dev/null 2>&1; then
    "$DIST/bin/pg_ctl" -D "$WORK/data" -m immediate stop >/dev/null 2>&1 || true
  fi
  rm -rf "$WORK"
}
trap cleanup EXIT
mkdir -p "$WORK/socket"

echo "==> initdb (PostgreSQL $( "$DIST/bin/postgres" --version | awk '{print $3}' ))"
if ! "$DIST/bin/initdb" -D "$WORK/data" -U postgres --auth=trust --encoding=UTF8 \
  --locale=C.UTF-8 --no-sync > "$WORK/initdb.log" 2>&1; then
  cat "$WORK/initdb.log" >&2
  exit 1
fi

echo "==> starting Postgres on a private unix socket"
if ! "$DIST/bin/pg_ctl" -D "$WORK/data" -l "$WORK/postgres.log" \
  -o "-k $WORK/socket -p $PORT -c listen_addresses='' -c fsync=off" -w start >/dev/null; then
  cat "$WORK/postgres.log" >&2
  exit 1
fi

STATUS=0
BOLOLINE_ROOT="$ROOT" \
BOLOLINE_PG_SOCKET="$WORK/socket" \
BOLOLINE_PG_PORT="$PORT" \
NODE_PATH="$CACHE_DIR/node_modules" \
  node "$ROOT/scripts/db/run-tests.cjs" || STATUS=$?

exit "$STATUS"
