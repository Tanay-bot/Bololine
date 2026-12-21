import type { SupabaseClient } from "@supabase/supabase-js";

// Small in-memory Supabase stand-in for the SMS module tests. Supports the
// query shapes src/lib/sms uses: select/insert/update/delete with eq, is,
// limit, order, single and maybeSingle, plus unique indexes that fail with
// code 23505 like Postgres.

export type Row = Record<string, unknown>;
export type FakeError = { message: string; code?: string };

type UniqueIndex = { table: string; columns: string[]; where?: (row: Row) => boolean };

export type FakeSmsDb = {
  client: SupabaseClient;
  state: Record<string, Row[]>;
  ops: string[];
  uniqueIndexes: UniqueIndex[];
};

const DEFAULT_UNIQUE: UniqueIndex[] = [
  {
    table: "sms_messages",
    columns: ["request_id", "purpose"],
    where: (row) => typeof row.request_id === "string" && ["owner_alert", "confirm", "decline"].includes(String(row.purpose)),
  },
  {
    table: "sms_messages",
    columns: ["call_id", "purpose"],
    where: (row) => typeof row.call_id === "string" && ["caller_followup", "missed_call"].includes(String(row.purpose)),
  },
];

export function createFakeSmsDb(initial: Record<string, Row[]> = {}): FakeSmsDb {
  const state: Record<string, Row[]> = {
    businesses: [],
    users: [],
    phone_numbers: [],
    sms_messages: [],
    sms_opt_outs: [],
    ...initial,
  };
  const ops: string[] = [];
  const uniqueIndexes = [...DEFAULT_UNIQUE];
  let seq = 0;

  function builder(table: string) {
    let op: "select" | "insert" | "update" | "delete" = "select";
    const filters: { col: string; value: unknown }[] = [];
    let limitN: number | null = null;
    let orderBy: { col: string; ascending: boolean } | null = null;
    let payload: Row | Row[] | null = null;
    let mode: "many" | "single" | "maybeSingle" = "many";

    const matches = (row: Row) =>
      filters.every((f) => (row[f.col] ?? null) === (f.value ?? null));

    const project = (row: Row) => ({ ...row });

    async function execute(): Promise<{ data: unknown; error: FakeError | null }> {
      ops.push(`${op} ${table}`);
      if (!state[table]) state[table] = [];
      const rows = state[table];

      if (op === "select") {
        let matched = rows.filter(matches);
        if (orderBy) {
          const { col, ascending } = orderBy;
          matched = matched.slice().sort((a, b) => {
            const x = String(a[col] ?? "");
            const y = String(b[col] ?? "");
            return ascending ? x.localeCompare(y) : y.localeCompare(x);
          });
        }
        if (limitN !== null) matched = matched.slice(0, limitN);
        if (mode === "maybeSingle") return { data: matched[0] ? project(matched[0]) : null, error: null };
        if (mode === "single") {
          if (matched.length !== 1) return { data: null, error: { message: `expected 1 row, got ${matched.length}` } };
          return { data: project(matched[0]), error: null };
        }
        return { data: matched.map(project), error: null };
      }

      if (op === "insert") {
        const incoming = Array.isArray(payload) ? payload : [payload ?? {}];
        for (const row of incoming) {
          for (const index of uniqueIndexes) {
            if (index.table !== table) continue;
            if (index.where && !index.where(row)) continue;
            const clash = rows.some(
              (existing) =>
                (!index.where || index.where(existing)) &&
                index.columns.every((col) => (existing[col] ?? null) === (row[col] ?? null)),
            );
            if (clash) {
              return {
                data: null,
                error: { message: "duplicate key value violates unique constraint", code: "23505" },
              };
            }
          }
        }
        const inserted = incoming.map((row) => ({ id: `row_${++seq}`, ...row }));
        rows.push(...inserted);
        if (mode === "many") return { data: inserted.map(project), error: null };
        if (inserted.length !== 1) return { data: null, error: { message: `expected 1 row, got ${inserted.length}` } };
        return { data: project(inserted[0]), error: null };
      }

      if (op === "update") {
        const patch = (payload as Row) ?? {};
        for (const row of rows) {
          if (matches(row)) Object.assign(row, patch);
        }
        return { data: null, error: null };
      }

      // delete
      for (let i = rows.length - 1; i >= 0; i -= 1) {
        if (matches(rows[i])) rows.splice(i, 1);
      }
      return { data: null, error: null };
    }

    const api = {
      select(_columns?: string) {
        void _columns;
        return api;
      },
      insert(value: Row | Row[]) {
        op = "insert";
        payload = value;
        return api;
      },
      update(patch: Row) {
        op = "update";
        payload = patch;
        return api;
      },
      delete() {
        op = "delete";
        return api;
      },
      eq(col: string, value: unknown) {
        filters.push({ col, value });
        return api;
      },
      is(col: string, value: unknown) {
        filters.push({ col, value });
        return api;
      },
      limit(n: number) {
        limitN = n;
        return api;
      },
      order(col: string, options: { ascending?: boolean } = {}) {
        orderBy = { col, ascending: options.ascending !== false };
        return api;
      },
      single() {
        mode = "single";
        return execute();
      },
      maybeSingle() {
        mode = "maybeSingle";
        return execute();
      },
      then(onFulfilled: (value: { data: unknown; error: FakeError | null }) => unknown) {
        return execute().then(onFulfilled);
      },
    };
    return api;
  }

  const client = { from: (table: string) => builder(table) };
  return { client: client as unknown as SupabaseClient, state, ops, uniqueIndexes };
}
