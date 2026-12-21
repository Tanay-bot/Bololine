#!/usr/bin/env node
"use strict";
/* eslint-disable @typescript-eslint/no-require-imports -- plain Node helper started by local-test.sh; pg comes from the local cache via NODE_PATH */

// Applies both BoloLine migrations to a fresh local Postgres database and
// checks the Milestone 2 core schema:
//   * the core migration is re-runnable
//   * every table for Milestone 2 exists with RLS on
//   * constraints reject bad data (including duplicate SMS guards)
//   * row-level security isolates owners, lets team_admin work, blocks anon,
//     and lets the service role read/write everything
//   * the Spice Garden seed (supabase/seed/spice_garden.sql) mirrors the demo
//     fixture, applies cleanly and is re-runnable without duplicates
//
// Run through scripts/db/local-test.sh, which starts the throw-away Postgres
// and puts the `pg` module on NODE_PATH.

const fs = require("node:fs");
const path = require("node:path");
const { Client } = require("pg");

const ROOT = process.env.BOLOLINE_ROOT || path.resolve(__dirname, "../..");
const socketDir = process.env.BOLOLINE_PG_SOCKET;
const port = Number(process.env.BOLOLINE_PG_PORT || 55432);
const DATABASE = "bololine_test";

if (!socketDir) {
  console.error("BOLOLINE_PG_SOCKET is not set. Run this file through scripts/db/local-test.sh.");
  process.exit(2);
}

const TABLES = [
  "businesses",
  "users",
  "phone_numbers",
  "business_knowledge",
  "catalog_items",
  "calls",
  "requests",
  "sms_messages",
  "sms_opt_outs",
  "monthly_reports",
];

// Fixed ids so failures are easy to read.
const BIZ_A = "11111111-1111-1111-1111-111111111111";
const BIZ_B = "22222222-2222-2222-2222-222222222222";
const OWNER_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const OWNER_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const ADMIN = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const PHONE_A = "33333333-3333-4333-8333-333333333331";
const PHONE_B = "33333333-3333-4333-8333-333333333332";
const KNOW_A = "44444444-4444-4444-8444-444444444441";
const KNOW_B = "44444444-4444-4444-8444-444444444442";
const CAT_A = "55555555-5555-4555-8555-555555555551";
const CAT_B = "55555555-5555-4555-8555-555555555552";
const CALL_A = "66666666-6666-4666-8666-666666666661";
const CALL_B = "66666666-6666-4666-8666-666666666662";
const REQ_A = "77777777-7777-4777-8777-777777777771";
const REQ_B = "77777777-7777-4777-8777-777777777772";
const SMS_A1 = "88888888-8888-4888-8888-888888888881";
const SMS_A2 = "88888888-8888-4888-8888-888888888882";
const SMS_B1 = "88888888-8888-4888-8888-888888888883";
const REPORT_A = "99999999-9999-4999-8999-999999999991";
const REPORT_B = "99999999-9999-4999-8999-999999999992";
const TMP_U1 = "dddddddd-dddd-4ddd-8ddd-ddddddddddd1";
const TMP_U2 = "dddddddd-dddd-4ddd-8ddd-ddddddddddd2";
const TMP_U3 = "dddddddd-dddd-4ddd-8ddd-ddddddddddd3";
const TMP_BIZ = "eeeeeeee-eeee-4eee-8eee-eeeeeeeeeee1";

let pass = 0;
let fail = 0;
const failures = [];

function ok(name, cond, detail) {
  if (cond) {
    pass += 1;
    console.log(`  PASS  ${name}`);
  } else {
    fail += 1;
    failures.push(name);
    console.log(`  FAIL  ${name}${detail ? `  (${detail})` : ""}`);
  }
}

function section(title) {
  console.log(`\n== ${title}`);
}

function same(a, b) {
  const x = [...a].sort();
  const y = [...b].sort();
  return x.length === y.length && x.every((v, i) => v === y[i]);
}

async function main() {
  const admin = new Client({ host: socketDir, port, user: "postgres", database: "postgres" });
  await admin.connect();
  await admin.query(`drop database if exists ${DATABASE}`);
  await admin.query(`create database ${DATABASE}`);
  await admin.end();

  const client = new Client({ host: socketDir, port, user: "postgres", database: DATABASE });
  await client.connect();

  // Simulate the Supabase environment: the API roles and the auth schema.
  await client.query(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
    alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  `);
  await client.query(`
    create schema auth;
    create table auth.users (id uuid primary key, email text);
    create or replace function auth.uid() returns uuid
      language sql stable as $$
        select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid
      $$;
    grant usage on schema auth to anon, authenticated, service_role;
    grant execute on function auth.uid() to anon, authenticated, service_role;
  `);

  // -------------------------------------------------------------------------
  section("Migrations");
  const marketing = fs.readFileSync(
    path.join(ROOT, "supabase/migrations/20261217000001_marketing.sql"),
    "utf8",
  );
  const core = fs.readFileSync(
    path.join(ROOT, "supabase/migrations/20261220000001_core.sql"),
    "utf8",
  );

  await client.query(marketing);
  console.log("  applied 20261217000001_marketing.sql");
  await client.query(core);
  console.log("  applied 20261220000001_core.sql");
  ok("core migration applies after the marketing migration", true);

  try {
    await client.query(core);
    ok("core migration is re-runnable (second run succeeds)", true);
  } catch (e) {
    ok("core migration is re-runnable (second run succeeds)", false, e.message);
  }

  const t = await client.query(
    `select count(*)::int as n
       from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r' and c.relname = any($1::text[])`,
    [TABLES],
  );
  ok("all 10 core tables exist", t.rows[0].n === TABLES.length, `found ${t.rows[0].n}`);

  const rls = await client.query(
    `select c.relname, c.relrowsecurity
       from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relname = any($1::text[])`,
    [TABLES],
  );
  const rlsOff = rls.rows.filter((r) => !r.relrowsecurity).map((r) => r.relname);
  ok("row-level security is enabled on every core table", rlsOff.length === 0, rlsOff.join(", "));

  const priv = await client.query(
    `select t as name,
            has_table_privilege('anon', 'public.' || t, 'select') as sel,
            has_table_privilege('anon', 'public.' || t, 'insert') as ins,
            has_table_privilege('anon', 'public.' || t, 'update') as upd,
            has_table_privilege('anon', 'public.' || t, 'delete') as del
       from unnest($1::text[]) as t`,
    [TABLES],
  );
  const anonBad = priv.rows.filter((r) => r.sel || r.ins || r.upd || r.del).map((r) => r.name);
  ok("anon has no privileges on the core tables", anonBad.length === 0, anonBad.join(", "));

  const locked = await client.query(
    `select has_table_privilege('authenticated', 'public.sms_opt_outs', 'select') as sel,
            has_table_privilege('authenticated', 'public.sms_opt_outs', 'insert') as ins,
            has_table_privilege('authenticated', 'public.sms_opt_outs', 'update') as upd,
            has_table_privilege('authenticated', 'public.sms_opt_outs', 'delete') as del`,
  );
  ok(
    "sms_opt_outs is locked for signed-in users (server only)",
    !locked.rows[0].sel && !locked.rows[0].ins && !locked.rows[0].upd && !locked.rows[0].del,
  );

  const fnPriv = await client.query(
    `select has_function_privilege('anon', 'public.is_team_admin()', 'execute') as anon_admin,
            has_function_privilege('anon', 'public.my_business_id()', 'execute') as anon_biz,
            has_function_privilege('authenticated', 'public.is_team_admin()', 'execute') as auth_admin,
            has_function_privilege('authenticated', 'public.my_business_id()', 'execute') as auth_biz`,
  );
  ok(
    "helper functions: anon blocked, authenticated allowed",
    !fnPriv.rows[0].anon_admin &&
      !fnPriv.rows[0].anon_biz &&
      fnPriv.rows[0].auth_admin &&
      fnPriv.rows[0].auth_biz,
  );

  // -------------------------------------------------------------------------
  section("Seed test data (as postgres)");
  await client.query(
    `insert into public.businesses (id, name, type, address, primary_language, status, is_demo)
     values ($1, 'Spice Garden', 'restaurant', '1234 Demo Drive, Sugar Land, TX 77479', 'es', 'live', true),
            ($2, 'Example Salon', 'salon', '99 Test Lane, Stafford, TX 77477', 'hi', 'setup', false)`,
    [BIZ_A, BIZ_B],
  );
  await client.query(
    `insert into auth.users (id, email)
     values ($1, 'owner-a@example.test'), ($2, 'owner-b@example.test'), ($3, 'admin@example.test')`,
    [OWNER_A, OWNER_B, ADMIN],
  );
  await client.query(
    `insert into public.users (id, email, role, business_id)
     values ($1, 'owner-a@example.test', 'owner', $2),
            ($3, 'owner-b@example.test', 'owner', $4),
            ($5, 'admin@example.test', 'team_admin', null)`,
    [OWNER_A, BIZ_A, OWNER_B, BIZ_B, ADMIN],
  );
  await client.query(
    `insert into public.phone_numbers
       (id, business_id, e164_number, provider_sid, voice_agent_id, voice_agent_key_label)
     values ($1, $2, '+12815550100', 'PNA', 'agent_a', 'key1'),
            ($3, $4, '+12815550101', 'PNB', null, null)`,
    [PHONE_A, BIZ_A, PHONE_B, BIZ_B],
  );
  await client.query(
    `insert into public.business_knowledge (id, business_id, hours, faqs, notes)
     values ($1, $2, '{"mon": [["11:00", "22:00"]]}'::jsonb, '[{"q": "Parking?", "a": "Yes."}]'::jsonb, 'Pickup only.'),
            ($3, $4, '{}'::jsonb, '[]'::jsonb, null)`,
    [KNOW_A, BIZ_A, KNOW_B, BIZ_B],
  );
  await client.query(
    `insert into public.catalog_items (id, business_id, name, price_cents, category)
     values ($1, $2, 'Butter Chicken', 1499, 'Mains'),
            ($3, $4, 'Gel Manicure', 3500, 'Nails')`,
    [CAT_A, BIZ_A, CAT_B, BIZ_B],
  );
  await client.query(
    `insert into public.calls
       (id, business_id, provider_conversation_id, caller_number, started_at, duration_seconds,
        language, outcome, summary_en, transcript)
     values ($1, $2, 'conv_a', '+12815550142', now() - interval '1 hour', 45,
             'hi', 'order', 'Caller ordered pickup.', '[]'::jsonb),
            ($3, $4, 'conv_b', '+12815550143', now() - interval '2 hours', 30,
             'es', 'answered', 'Caller asked about hours.', '[]'::jsonb)`,
    [CALL_A, BIZ_A, CALL_B, BIZ_B],
  );
  await client.query(
    `insert into public.requests
       (id, business_id, call_id, provider_conversation_id, kind, caller_name, callback_number,
        language, details, urgent, status)
     values ($1, $2, $3, 'conv_a', 'order', 'Priya', '+12815550142', 'hi',
             '{"items": [{"name": "Butter Chicken", "quantity": 2}]}'::jsonb, false, 'new'),
            ($4, $5, $6, 'conv_b', 'booking', 'Ana', '+12815550143', 'es',
             '{"service": "Gel Manicure"}'::jsonb, false, 'new')`,
    [REQ_A, BIZ_A, CALL_A, REQ_B, BIZ_B, CALL_B],
  );
  await client.query(
    `insert into public.sms_messages
       (id, business_id, call_id, request_id, to_number, direction, purpose, language, body, status)
     values ($1, $2, $3, null, '+12815550142', 'outbound', 'caller_followup', 'hi',
             'Thanks for calling Spice Garden.', 'sent'),
            ($4, $2, null, $5, '+12815550190', 'outbound', 'owner_alert', 'en',
             'New order request from Priya.', 'sent'),
            ($6, $7, $8, null, '+12815550143', 'outbound', 'caller_followup', 'es',
             'Gracias por llamar.', 'sent')`,
    [SMS_A1, BIZ_A, CALL_A, SMS_A2, REQ_A, SMS_B1, BIZ_B, CALL_B],
  );
  await client.query(`insert into public.sms_opt_outs (phone_number) values ('+12815550198')`);
  await client.query(
    `insert into public.monthly_reports (id, business_id, month, stats)
     values ($1, $2, '2027-01-01', '{"calls_answered": 1}'::jsonb),
            ($3, $4, '2027-01-01', '{"calls_answered": 1}'::jsonb)`,
    [REPORT_A, BIZ_A, REPORT_B, BIZ_B],
  );
  console.log("  seeded 2 businesses, 3 users and rows in every table");

  // -------------------------------------------------------------------------
  // Run `fn` inside a transaction as `role` with simulated JWT claims, then
  // roll back so fixtures stay clean.
  async function withRole(sub, role, fn) {
    await client.query("begin");
    try {
      await client.query("select set_config('request.jwt.claims', $1, true)", [
        sub ? JSON.stringify({ sub, role }) : "",
      ]);
      await client.query(`set local role ${role}`);
      const out = await fn();
      await client.query("rollback");
      return out;
    } catch (e) {
      try {
        await client.query("rollback");
      } catch {
        /* ignore */
      }
      throw e;
    }
  }

  // Same, but returns the SQLSTATE of the error (or null when the statement worked).
  async function roleError(sub, role, sql, params) {
    await client.query("begin");
    let code = null;
    try {
      await client.query("select set_config('request.jwt.claims', $1, true)", [
        sub ? JSON.stringify({ sub, role }) : "",
      ]);
      await client.query(`set local role ${role}`);
      await client.query(sql, params);
    } catch (e) {
      code = e.code || e.message;
    }
    try {
      await client.query("rollback");
    } catch {
      /* ignore */
    }
    return code;
  }

  async function allIds(table, orderBy = "id") {
    const res = await client.query(`select id from public.${table} order by ${orderBy}`);
    return res.rows.map((row) => row.id);
  }

  // -------------------------------------------------------------------------
  section("RLS: owner A sees only business A");
  const asA = await withRole(OWNER_A, "authenticated", async () => ({
    businesses: await allIds("businesses"),
    users: await allIds("users"),
    phone_numbers: await allIds("phone_numbers"),
    business_knowledge: await allIds("business_knowledge"),
    catalog_items: await allIds("catalog_items"),
    calls: await allIds("calls"),
    requests: await allIds("requests"),
    sms_messages: await allIds("sms_messages"),
    monthly_reports: await allIds("monthly_reports"),
  }));
  ok("businesses", same(asA.businesses, [BIZ_A]), JSON.stringify(asA.businesses));
  ok("users (own profile only)", same(asA.users, [OWNER_A]), JSON.stringify(asA.users));
  ok("phone_numbers", same(asA.phone_numbers, [PHONE_A]), JSON.stringify(asA.phone_numbers));
  ok("business_knowledge", same(asA.business_knowledge, [KNOW_A]), JSON.stringify(asA.business_knowledge));
  ok("catalog_items", same(asA.catalog_items, [CAT_A]), JSON.stringify(asA.catalog_items));
  ok("calls", same(asA.calls, [CALL_A]), JSON.stringify(asA.calls));
  ok("requests", same(asA.requests, [REQ_A]), JSON.stringify(asA.requests));
  ok("sms_messages", same(asA.sms_messages, [SMS_A1, SMS_A2]), JSON.stringify(asA.sms_messages));
  ok("monthly_reports", same(asA.monthly_reports, [REPORT_A]), JSON.stringify(asA.monthly_reports));

  const probeB = await withRole(OWNER_A, "authenticated", async () => {
    const callB = await client.query("select id from public.calls where id = $1", [CALL_B]);
    const bizB = await client.query("select id from public.businesses where id = $1", [BIZ_B]);
    const reqB = await client.query("select id from public.requests where id = $1", [REQ_B]);
    return { callB: callB.rowCount, bizB: bizB.rowCount, reqB: reqB.rowCount };
  });
  ok(
    "owner A cannot select owner B's rows even by id",
    probeB.callB === 0 && probeB.bizB === 0 && probeB.reqB === 0,
    JSON.stringify(probeB),
  );

  section("RLS: owner B sees only business B");
  const asB = await withRole(OWNER_B, "authenticated", async () => ({
    businesses: await allIds("businesses"),
    users: await allIds("users"),
    phone_numbers: await allIds("phone_numbers"),
    business_knowledge: await allIds("business_knowledge"),
    catalog_items: await allIds("catalog_items"),
    calls: await allIds("calls"),
    requests: await allIds("requests"),
    sms_messages: await allIds("sms_messages"),
    monthly_reports: await allIds("monthly_reports"),
  }));
  ok(
    "owner B sees only business B rows",
    same(asB.businesses, [BIZ_B]) &&
      same(asB.users, [OWNER_B]) &&
      same(asB.phone_numbers, [PHONE_B]) &&
      same(asB.business_knowledge, [KNOW_B]) &&
      same(asB.catalog_items, [CAT_B]) &&
      same(asB.calls, [CALL_B]) &&
      same(asB.requests, [REQ_B]) &&
      same(asB.sms_messages, [SMS_B1]) &&
      same(asB.monthly_reports, [REPORT_B]),
    JSON.stringify(asB),
  );

  section("RLS: team_admin sees everything");
  const asAdmin = await withRole(ADMIN, "authenticated", async () => {
    const out = {};
    for (const table of [
      "businesses",
      "users",
      "phone_numbers",
      "business_knowledge",
      "catalog_items",
      "calls",
      "requests",
      "sms_messages",
      "monthly_reports",
    ]) {
      const res = await client.query(`select count(*)::int as n from public.${table}`);
      out[table] = res.rows[0].n;
    }
    return out;
  });
  ok(
    "admin row counts across all tables",
    asAdmin.businesses === 2 &&
      asAdmin.users === 3 &&
      asAdmin.phone_numbers === 2 &&
      asAdmin.business_knowledge === 2 &&
      asAdmin.catalog_items === 2 &&
      asAdmin.calls === 2 &&
      asAdmin.requests === 2 &&
      asAdmin.sms_messages === 3 &&
      asAdmin.monthly_reports === 2,
    JSON.stringify(asAdmin),
  );
  const adminOptOut = await roleError(ADMIN, "authenticated", "select count(*) from public.sms_opt_outs");
  ok("admin (signed in) still cannot read sms_opt_outs", adminOptOut === "42501", String(adminOptOut));

  section("RLS: owner A can edit only their own business data");
  const ownEdits = await withRole(OWNER_A, "authenticated", async () => ({
    updateBusiness: (
      await client.query("update public.businesses set address = $1 where id = $2", [
        "1250 Demo Drive, Sugar Land, TX 77479",
        BIZ_A,
      ])
    ).rowCount,
    updateKnowledge: (
      await client.query("update public.business_knowledge set notes = 'Pickup only' where id = $1", [KNOW_A])
    ).rowCount,
    updateCatalog: (
      await client.query("update public.catalog_items set price_cents = 1599 where id = $1", [CAT_A])
    ).rowCount,
    insertCatalog: (
      await client.query(
        "insert into public.catalog_items (business_id, name, price_cents) values ($1, 'Garlic Naan', 349)",
        [BIZ_A],
      )
    ).rowCount,
    deleteCatalog: (await client.query("delete from public.catalog_items where id = $1", [CAT_A])).rowCount,
    updateRequest: (
      await client.query("update public.requests set status = 'confirmed' where id = $1", [REQ_A])
    ).rowCount,
  }));
  ok(
    "owner A can update own business, knowledge, catalog, request and add/delete catalog items",
    ownEdits.updateBusiness === 1 &&
      ownEdits.updateKnowledge === 1 &&
      ownEdits.updateCatalog === 1 &&
      ownEdits.insertCatalog === 1 &&
      ownEdits.deleteCatalog === 1 &&
      ownEdits.updateRequest === 1,
    JSON.stringify(ownEdits),
  );

  const foreignEdits = await withRole(OWNER_A, "authenticated", async () => ({
    updateBusinessB: (
      await client.query("update public.businesses set name = 'Hacked' where id = $1", [BIZ_B])
    ).rowCount,
    updateKnowledgeB: (
      await client.query("update public.business_knowledge set notes = 'x' where id = $1", [KNOW_B])
    ).rowCount,
    updateCatalogB: (
      await client.query("update public.catalog_items set name = 'x' where id = $1", [CAT_B])
    ).rowCount,
    deleteCatalogB: (
      await client.query("delete from public.catalog_items where id = $1", [CAT_B])
    ).rowCount,
    updateRequestB: (
      await client.query("update public.requests set status = 'done' where id = $1", [REQ_B])
    ).rowCount,
    updateCallB: (
      await client.query("update public.calls set outcome = 'failed' where id = $1", [CALL_B])
    ).rowCount,
    updateSmsB: (
      await client.query("update public.sms_messages set body = 'x' where id = $1", [SMS_B1])
    ).rowCount,
    deleteRequestOwn: (
      await client.query("delete from public.requests where id = $1", [REQ_A])
    ).rowCount,
    escalateRole: (
      await client.query("update public.users set role = 'team_admin' where id = $1", [OWNER_A])
    ).rowCount,
  }));
  ok(
    "owner A cannot change or delete owner B's rows (0 rows affected)",
    Object.values(foreignEdits).every((n) => n === 0),
    JSON.stringify(foreignEdits),
  );

  const forbiddenInserts = {
    catalogForB: await roleError(
      OWNER_A,
      "authenticated",
      "insert into public.catalog_items (business_id, name) values ($1, 'x')",
      [BIZ_B],
    ),
    callForA: await roleError(
      OWNER_A,
      "authenticated",
      `insert into public.calls (business_id, provider_conversation_id, outcome)
       values ($1, 'conv_owner_insert', 'answered')`,
      [BIZ_A],
    ),
    phoneForA: await roleError(
      OWNER_A,
      "authenticated",
      "insert into public.phone_numbers (business_id, e164_number) values ($1, '+12815550111')",
      [BIZ_A],
    ),
    requestForA: await roleError(
      OWNER_A,
      "authenticated",
      "insert into public.requests (business_id, kind) values ($1, 'message')",
      [BIZ_A],
    ),
    optOutsSelect: await roleError(OWNER_A, "authenticated", "select count(*) from public.sms_opt_outs"),
    userForA: await roleError(
      OWNER_A,
      "authenticated",
      "insert into public.users (id, email, role, business_id) values (gen_random_uuid(), 'new-owner@example.test', 'owner', $1)",
      [BIZ_A],
    ),
  };
  ok(
    "owner A cannot insert calls, phone numbers, requests, users or another business's catalog, and cannot read sms_opt_outs",
    forbiddenInserts.catalogForB === "42501" &&
      forbiddenInserts.callForA === "42501" &&
      forbiddenInserts.phoneForA === "42501" &&
      forbiddenInserts.requestForA === "42501" &&
      forbiddenInserts.optOutsSelect === "42501" &&
      forbiddenInserts.userForA === "42501",
    JSON.stringify(forbiddenInserts),
  );

  section("RLS: team_admin can write");
  const adminWrites = await withRole(ADMIN, "authenticated", async () => {
    const upd = await client.query("update public.businesses set name = 'Renamed by admin' where id = $1", [
      BIZ_B,
    ]);
    const ins = await client.query(
      `insert into public.calls (business_id, provider_conversation_id, outcome)
       values ($1, 'conv_admin_insert', 'answered')`,
      [BIZ_B],
    );
    const usr = await client.query("update public.users set phone = '+12815550195' where id = $1", [
      OWNER_A,
    ]);
    return { upd: upd.rowCount, ins: ins.rowCount, usr: usr.rowCount };
  });
  ok(
    "admin can update a business, insert a call and edit a user profile",
    adminWrites.upd === 1 && adminWrites.ins === 1 && adminWrites.usr === 1,
    JSON.stringify(adminWrites),
  );

  section("RLS: anon and service_role");
  const anonCalls = await roleError(null, "anon", "select count(*) from public.calls");
  const anonInsert = await roleError(
    null,
    "anon",
    "insert into public.businesses (name, type) values ('Anon', 'other')",
  );
  const anonFn = await roleError(null, "anon", "select public.my_business_id()");
  ok(
    "anon is denied on tables and helper functions",
    anonCalls === "42501" && anonInsert === "42501" && anonFn === "42501",
    JSON.stringify({ anonCalls, anonInsert, anonFn }),
  );

  const asService = await withRole(null, "service_role", async () => {
    const calls = await client.query("select count(*)::int as n from public.calls");
    const optOuts = await client.query("select count(*)::int as n from public.sms_opt_outs");
    const ins = await client.query(
      "insert into public.sms_opt_outs (phone_number) values ('+12815550197')",
    );
    return { calls: calls.rows[0].n, optOuts: optOuts.rows[0].n, ins: ins.rowCount };
  });
  ok(
    "service_role bypasses RLS: reads all calls and sms_opt_outs and can write",
    asService.calls === 2 && asService.optOuts === 1 && asService.ins === 1,
    JSON.stringify(asService),
  );

  // -------------------------------------------------------------------------
  section("Constraints");
  async function expectCode(name, sql, params, want) {
    try {
      await client.query(sql, params);
      ok(name, false, "statement succeeded but should have failed");
    } catch (e) {
      ok(`${name} [${e.code}]`, want.includes(e.code), `got ${e.code}: ${e.message}`);
    }
  }

  await expectCode(
    "duplicate calls.provider_conversation_id is rejected",
    `insert into public.calls (business_id, provider_conversation_id, outcome)
     values ($1, 'conv_a', 'answered')`,
    [BIZ_A],
    ["23505"],
  );

  await expectCode(
    "a second caller_followup text for the same call is rejected",
    `insert into public.sms_messages (business_id, call_id, to_number, direction, purpose, body)
     values ($1, $2, '+12815550142', 'outbound', 'caller_followup', 'again')`,
    [BIZ_A, CALL_A],
    ["23505"],
  );

  const missed1 = await client.query(
    `insert into public.sms_messages (business_id, call_id, to_number, direction, purpose, body)
     values ($1, $2, '+12815550142', 'outbound', 'missed_call', 'Sorry we missed you')`,
    [BIZ_A, CALL_A],
  );
  await expectCode(
    "a second missed_call text for the same call is rejected",
    `insert into public.sms_messages (business_id, call_id, to_number, direction, purpose, body)
     values ($1, $2, '+12815550142', 'outbound', 'missed_call', 'again')`,
    [BIZ_A, CALL_A],
    ["23505"],
  );
  ok("the first missed_call text is accepted", missed1.rowCount === 1);

  await expectCode(
    "a second owner_alert text for the same request is rejected",
    `insert into public.sms_messages (business_id, request_id, to_number, direction, purpose, body)
     values ($1, $2, '+12815550190', 'outbound', 'owner_alert', 'again')`,
    [BIZ_A, REQ_A],
    ["23505"],
  );

  const confirm1 = await client.query(
    `insert into public.sms_messages (business_id, request_id, to_number, direction, purpose, body)
     values ($1, $2, '+12815550142', 'outbound', 'confirm', 'Your order is confirmed')`,
    [BIZ_A, REQ_A],
  );
  await expectCode(
    "a second confirm text for the same request is rejected",
    `insert into public.sms_messages (business_id, request_id, to_number, direction, purpose, body)
     values ($1, $2, '+12815550142', 'outbound', 'confirm', 'again')`,
    [BIZ_A, REQ_A],
    ["23505"],
  );
  ok("the first confirm text is accepted", confirm1.rowCount === 1);

  await expectCode(
    "invalid calls.outcome is rejected",
    `insert into public.calls (business_id, provider_conversation_id, outcome)
     values ($1, 'conv_bad_outcome', 'bogus')`,
    [BIZ_A],
    ["23514"],
  );
  await expectCode(
    "invalid calls.language is rejected",
    `insert into public.calls (business_id, provider_conversation_id, outcome, language)
     values ($1, 'conv_bad_lang', 'answered', 'fr')`,
    [BIZ_A],
    ["23514"],
  );
  await expectCode(
    "invalid requests.kind is rejected",
    `insert into public.requests (business_id, kind) values ($1, 'bogus')`,
    [BIZ_A],
    ["23514"],
  );
  await expectCode(
    "invalid requests.language is rejected",
    `insert into public.requests (business_id, kind, language) values ($1, 'message', 'fr')`,
    [BIZ_A],
    ["23514"],
  );
  await expectCode(
    "invalid businesses.type is rejected",
    `insert into public.businesses (name, type) values ('Bad', 'bogus')`,
    [],
    ["23514"],
  );
  await expectCode(
    "invalid businesses.primary_language is rejected",
    `insert into public.businesses (name, type, primary_language) values ('Bad', 'other', 'fr')`,
    [],
    ["23514"],
  );
  await expectCode(
    "invalid offered_languages entry is rejected",
    `insert into public.businesses (name, type, offered_languages) values ('Bad', 'other', array['en','fr'])`,
    [],
    ["23514"],
  );
  await expectCode(
    "invalid phone number (not +1 E.164) is rejected",
    `insert into public.phone_numbers (e164_number) values ('2815550102')`,
    [],
    ["23514"],
  );
  await expectCode(
    "invalid sms_messages.status is rejected",
    `insert into public.sms_messages (business_id, to_number, direction, body, status)
     values ($1, '+12815550142', 'outbound', 'x', 'bogus')`,
    [BIZ_A],
    ["23514"],
  );
  await expectCode(
    "duplicate phone_numbers.e164_number is rejected",
    `insert into public.phone_numbers (business_id, e164_number) values ($1, '+12815550100')`,
    [BIZ_B],
    ["23505"],
  );
  await expectCode(
    "business_knowledge.hours must be a JSON object",
    `insert into public.business_knowledge (business_id, hours) values ($1, '[]'::jsonb)`,
    [BIZ_B],
    ["23505", "23514"],
  );

  // users role / business_id check
  await client.query(`insert into auth.users (id, email) values ($1, 'tmp1@example.test'), ($2, 'tmp2@example.test'), ($3, 'tmp3@example.test')`, [TMP_U1, TMP_U2, TMP_U3]);
  await expectCode(
    "an owner profile without a business is rejected",
    `insert into public.users (id, role, business_id) values ($1, 'owner', null)`,
    [TMP_U1],
    ["23514"],
  );
  await expectCode(
    "a team_admin profile with a business is rejected",
    `insert into public.users (id, role, business_id) values ($1, 'team_admin', $2)`,
    [TMP_U2, BIZ_A],
    ["23514"],
  );

  // Deleting a business removes its owner profiles by cascade, so the check
  // constraint above never blocks the delete.
  await client.query(`insert into public.businesses (id, name, type) values ($1, 'Temp Biz', 'other')`, [TMP_BIZ]);
  await client.query(`insert into public.users (id, role, business_id) values ($1, 'owner', $2)`, [TMP_U3, TMP_BIZ]);
  let cascadeOk = false;
  try {
    await client.query(`delete from public.businesses where id = $1`, [TMP_BIZ]);
    const gone = await client.query(`select count(*)::int as n from public.users where id = $1`, [TMP_U3]);
    cascadeOk = gone.rows[0].n === 0;
  } catch (e) {
    console.log(`  cascade delete error: ${e.message}`);
  }
  ok("deleting a business cascades to its owner profile without tripping the check", cascadeOk);

  // -------------------------------------------------------------------------
  section("Spice Garden seed");
  const DEMO_ID = "00000000-0000-4000-8000-000000000001";
  const seedSql = fs.readFileSync(path.join(ROOT, "supabase/seed/spice_garden.sql"), "utf8");
  const bizBefore = (
    await client.query("select count(*)::int as n from public.businesses")
  ).rows[0].n;

  let seed1Ok = false;
  let seed1Error = null;
  try {
    await client.query(seedSql);
    seed1Ok = true;
  } catch (e) {
    seed1Error = e.message;
  }
  ok("Spice Garden seed applies", seed1Ok, seed1Error);

  const demo1 = await client.query(
    `select name, type, address, timezone, primary_language, offered_languages, plan, status, is_demo
       from public.businesses where id = $1`,
    [DEMO_ID],
  );
  const d1 = demo1.rows[0];
  ok(
    "seed creates the Spice Garden demo business with the expected fields",
    demo1.rowCount === 1 &&
      d1.name === "Spice Garden" &&
      d1.type === "restaurant" &&
      d1.address === "1234 Demo Drive, Sugar Land, TX 77479" &&
      d1.timezone === "America/Chicago" &&
      d1.primary_language === "es" &&
      same(d1.offered_languages, ["en", "hi", "ur", "es", "vi", "zh"]) &&
      d1.plan === "founding" &&
      d1.status === "setup" &&
      d1.is_demo === true,
    JSON.stringify(d1),
  );
  const bizAfter1 = (
    await client.query("select count(*)::int as n from public.businesses")
  ).rows[0].n;
  ok(
    "seed adds exactly one business",
    bizAfter1 === bizBefore + 1,
    `${bizBefore} before, ${bizAfter1} after`,
  );

  const know = await client.query(
    "select hours, faqs, notes from public.business_knowledge where business_id = $1",
    [DEMO_ID],
  );
  const k = know.rows[0];
  const dayKeys = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"];
  const hoursOk =
    k != null &&
    dayKeys.every(
      (day) =>
        Array.isArray(k.hours[day]) &&
        k.hours[day].length === 1 &&
        k.hours[day][0][0] === "11:00" &&
        k.hours[day][0][1] === "22:00",
    );
  ok(
    "seed creates hours for all 7 days, 3 FAQs and the pickup-only notes",
    know.rowCount === 1 &&
      hoursOk &&
      Array.isArray(k.faqs) &&
      k.faqs.length === 3 &&
      k.faqs[0].q === "Where do I park?" &&
      k.faqs[1].q === "Do you have vegetarian or halal options?" &&
      k.faqs[2].q === "Do you cater for parties of 40?" &&
      typeof k.notes === "string" &&
      k.notes.toLowerCase().includes("pickup only"),
    JSON.stringify(k),
  );

  async function catalogSnapshot() {
    const res = await client.query(
      "select name, price_cents, category, active from public.catalog_items where business_id = $1",
      [DEMO_ID],
    );
    const byName = Object.fromEntries(res.rows.map((r) => [r.name, r]));
    const cats = {};
    for (const r of res.rows) cats[r.category] = (cats[r.category] || 0) + 1;
    return { rows: res.rows, byName, cats };
  }

  const cat1 = await catalogSnapshot();
  ok(
    "seed inserts exactly 16 menu items with the expected categories",
    cat1.rows.length === 16 &&
      cat1.cats.Starters === 3 &&
      cat1.cats.Mains === 6 &&
      cat1.cats.Breads === 3 &&
      cat1.cats.Sides === 2 &&
      cat1.cats.Drinks === 2 &&
      cat1.rows.every((r) => r.active === true),
    JSON.stringify(cat1.cats),
  );
  ok(
    "seed prices match the site fixture (Butter Chicken $14.99, Garlic Naan $3.49, Chicken Biryani $13.99, Masala Chai $2.49)",
    cat1.byName["Butter Chicken"]?.price_cents === 1499 &&
      cat1.byName["Garlic Naan"]?.price_cents === 349 &&
      cat1.byName["Chicken Biryani"]?.price_cents === 1399 &&
      cat1.byName["Masala Chai"]?.price_cents === 249,
    JSON.stringify([
      cat1.byName["Butter Chicken"]?.price_cents,
      cat1.byName["Garlic Naan"]?.price_cents,
      cat1.byName["Chicken Biryani"]?.price_cents,
      cat1.byName["Masala Chai"]?.price_cents,
    ]),
  );

  // Simulate the business going live, then re-run the seed. The seed must not
  // reset status, and must not duplicate the business, knowledge or menu.
  await client.query("update public.businesses set status = 'live' where id = $1", [DEMO_ID]);
  let seed2Ok = false;
  let seed2Error = null;
  try {
    await client.query(seedSql);
    seed2Ok = true;
  } catch (e) {
    seed2Error = e.message;
  }
  ok("Spice Garden seed is re-runnable (second run succeeds)", seed2Ok, seed2Error);

  const afterSecond = await client.query(
    `select b.status,
            (select count(*)::int from public.businesses) as businesses,
            (select count(*)::int from public.business_knowledge where business_id = b.id) as knowledge_rows,
            (select count(*)::int from public.catalog_items where business_id = b.id) as catalog_rows
       from public.businesses b where b.id = $1`,
    [DEMO_ID],
  );
  const a2 = afterSecond.rows[0];
  ok(
    "after a second seed run: no duplicate business, knowledge or menu rows, and status stays 'live'",
    afterSecond.rowCount === 1 &&
      a2.status === "live" &&
      a2.businesses === bizBefore + 1 &&
      a2.knowledge_rows === 1 &&
      a2.catalog_rows === 16,
    JSON.stringify(a2),
  );

  const cat2 = await catalogSnapshot();
  ok(
    "a second seed run leaves no duplicate menu items",
    cat2.rows.length === 16 && new Set(cat2.rows.map((r) => r.name)).size === 16,
    `${cat2.rows.length} rows, ${new Set(cat2.rows.map((r) => r.name)).size} unique names`,
  );

  await client.end();
}

main()
  .then(() => {
    console.log(`\n== Summary: ${pass} passed, ${fail} failed`);
    if (fail > 0) {
      console.log(`Failed: ${failures.join("; ")}`);
      process.exit(1);
    }
  })
  .catch((e) => {
    console.error("\nTest run aborted:", e && e.stack ? e.stack : e);
    process.exit(1);
  });
