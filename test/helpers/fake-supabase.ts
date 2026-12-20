import type { SupabaseClient } from "@supabase/supabase-js";

// Shared in-memory stand-in for the small part of the Supabase query builder
// the webhook and tool handlers use. It keeps the PostgREST semantics that
// matter for correctness:
//   * upsert on a conflict column replaces the existing row (same id); with
//     ignoreDuplicates it keeps the old row and inserts only when absent;
//   * update().eq().is() touches only matching rows (null-aware);
//   * insert into requests checks the business foreign key (error 23503) when
//     `businesses` is given;
//   * every operation is recorded in `ops`, so tests can assert "no DB call".

export type Row = Record<string, unknown>;
export type FakeError = { message: string; code?: string };
export type FakeTable = "phone_numbers" | "requests" | "calls";
export type ExecResult = { data: unknown; error: FakeError | null };

export type FakeDbOptions = {
  phone_numbers?: Row[];
  requests?: Row[];
  calls?: Row[];
  /** Existing business ids for the requests foreign key check. Omit to skip the check. */
  businesses?: string[];
  /** Force every operation to fail with this error. */
  fail?: FakeError;
};

export type FakeDb = {
  client: SupabaseClient;
  state: { phone_numbers: Row[]; requests: Row[]; calls: Row[] };
  ops: string[];
  /** Errors keyed `${op}:${table}`, e.g. "upsert:calls", read when the query runs. */
  errors: Map<string, FakeError>;
};

type FakeContext = {
  state: FakeDb["state"];
  ops: string[];
  errors: Map<string, FakeError>;
  nextId: () => string;
  businesses?: Set<string>;
  fail?: FakeError;
};

class FakeBuilder {
  private ctx: FakeContext;
  private table: FakeTable;
  private op: "select" | "insert" | "upsert" | "update" = "select";
  private filters: { col: string; value: unknown }[] = [];
  private limitN: number | null = null;
  private columns: string | null = null;
  private payload: Row | null = null;
  private upsertOptions: { onConflict?: string; ignoreDuplicates?: boolean } = {};
  private mode: "many" | "single" | "maybeSingle" = "many";

  constructor(table: FakeTable, ctx: FakeContext) {
    this.table = table;
    this.ctx = ctx;
  }

  select(columns: string) {
    this.columns = columns;
    return this;
  }

  eq(col: string, value: unknown) {
    this.filters.push({ col, value });
    return this;
  }

  is(col: string, value: unknown) {
    this.filters.push({ col, value });
    return this;
  }

  limit(n: number) {
    this.limitN = n;
    return this;
  }

  insert(row: Row) {
    this.op = "insert";
    this.payload = row;
    return this;
  }

  upsert(row: Row, options: { onConflict?: string; ignoreDuplicates?: boolean } = {}) {
    this.op = "upsert";
    this.payload = row;
    this.upsertOptions = options;
    return this;
  }

  update(patch: Row) {
    this.op = "update";
    this.payload = patch;
    return this;
  }

  single() {
    this.mode = "single";
    return this.execute();
  }

  maybeSingle() {
    this.mode = "maybeSingle";
    return this.execute();
  }

  then(onFulfilled: (value: ExecResult) => unknown): Promise<unknown> {
    return this.execute().then(onFulfilled);
  }

  private matches(row: Row): boolean {
    return this.filters.every((filter) => (row[filter.col] ?? null) === (filter.value ?? null));
  }

  private project(row: Row): Row {
    if (!this.columns || this.columns.trim() === "*") return { ...row };
    const out: Row = {};
    for (const col of this.columns.split(",").map((c) => c.trim()).filter(Boolean)) {
      out[col] = row[col];
    }
    return out;
  }

  private singleOut(row: Row): ExecResult {
    return this.mode === "many"
      ? { data: [this.project(row)], error: null }
      : { data: this.project(row), error: null };
  }

  private async execute(): Promise<ExecResult> {
    this.ctx.ops.push(`${this.op} ${this.table}`);
    const error = this.ctx.errors.get(`${this.op}:${this.table}`) ?? this.ctx.fail;
    if (error) return { data: null, error };

    const rows = this.ctx.state[this.table];

    if (this.op === "select") {
      let matched = rows.filter((row) => this.matches(row));
      if (this.limitN !== null) matched = matched.slice(0, this.limitN);
      if (this.mode === "maybeSingle") {
        return { data: matched[0] ? this.project(matched[0]) : null, error: null };
      }
      if (this.mode === "single") {
        if (matched.length !== 1) {
          return { data: null, error: { message: `expected 1 row, got ${matched.length}` } };
        }
        return { data: this.project(matched[0]), error: null };
      }
      return { data: matched.map((row) => this.project(row)), error: null };
    }

    if (this.op === "insert") {
      const incoming = this.payload ?? {};
      if (
        this.table === "requests" &&
        this.ctx.businesses &&
        !this.ctx.businesses.has(String(incoming.business_id))
      ) {
        return {
          data: null,
          error: {
            message: 'insert or update on table "requests" violates foreign key constraint',
            code: "23503",
          },
        };
      }
      const inserted: Row = { id: this.ctx.nextId(), ...incoming };
      rows.push(inserted);
      return this.singleOut(inserted);
    }

    if (this.op === "update") {
      const patch = this.payload ?? {};
      for (const row of rows) {
        if (this.matches(row)) Object.assign(row, patch);
      }
      return { data: null, error: null };
    }

    const incoming = this.payload ?? {};
    const conflictColumn = this.upsertOptions.onConflict ?? "id";
    const index = rows.findIndex((row) => row[conflictColumn] === incoming[conflictColumn]);
    if (index >= 0) {
      if (this.upsertOptions.ignoreDuplicates) return { data: null, error: null };
      const existing = rows[index];
      rows[index] = { ...existing, ...incoming, id: existing.id };
      return this.singleOut(rows[index]);
    }
    const inserted: Row = { id: this.ctx.nextId(), ...incoming };
    rows.push(inserted);
    return this.singleOut(inserted);
  }
}

export function createFakeDb(options: FakeDbOptions = {}): FakeDb {
  const state: FakeDb["state"] = {
    phone_numbers: [...(options.phone_numbers ?? [])],
    requests: [...(options.requests ?? [])],
    calls: [...(options.calls ?? [])],
  };
  const ops: string[] = [];
  const errors = new Map<string, FakeError>();
  let seq = 0;
  const ctx: FakeContext = {
    state,
    ops,
    errors,
    nextId: () => `row_${++seq}`,
    businesses: options.businesses ? new Set(options.businesses) : undefined,
    fail: options.fail,
  };
  const client = { from: (table: FakeTable) => new FakeBuilder(table, ctx) };
  return { client: client as unknown as SupabaseClient, state, ops, errors };
}
