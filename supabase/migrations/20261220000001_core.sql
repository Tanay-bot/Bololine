-- Milestone 2: BoloLine core data model.
--
-- Apply in Supabase → SQL Editor, AFTER 20261217000001_marketing.sql:
-- paste this whole file and run it. Safe to run again: every statement is
-- idempotent (create ... if not exists, create or replace, drop policy if exists).
--
-- Who can read what:
--   * Server code (post-call webhooks, server tools, cron, sync scripts) uses
--     the service-role key, which bypasses RLS.
--   * An owner signs in through Supabase Auth and sees only rows for their own
--     business (public.my_business_id()).
--   * A team_admin can read and write every row.
--   * anon has no policies and no privileges on these tables.
--
-- Times are stored in UTC (timestamptz); the app shows them in America/Chicago.

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

-- One row per business (restaurant, salon, auto shop, tutoring center, other).
create table if not exists public.businesses (
  id                uuid primary key default gen_random_uuid(),
  name              text not null check (char_length(name) between 1 and 120),
  type              text not null check (type in ('restaurant', 'salon', 'auto_shop', 'tutoring', 'other')),
  address           text,
  timezone          text not null default 'America/Chicago',
  -- Main language besides English that the greeting offers (D3: Spanish by default).
  primary_language  text not null default 'es' check (primary_language in ('en', 'hi', 'ur', 'es', 'vi', 'zh')),
  offered_languages text[] not null default '{en,hi,ur,es,vi,zh}'
                    check (offered_languages <@ array['en', 'hi', 'ur', 'es', 'vi', 'zh']::text[]),
  plan              text not null default 'founding' check (plan in ('founding', 'standard')),
  status            text not null default 'setup' check (status in ('setup', 'live', 'paused')),
  is_demo           boolean not null default false,
  created_at        timestamptz not null default now()
);

-- Profiles linked to Supabase Auth users (the spec's "users" table).
-- Owners belong to exactly one business; admins have no business_id.
-- Deleting a business removes its owner profiles (cascade), so the check holds.
create table if not exists public.users (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text unique,
  phone       text,
  role        text not null check (role in ('owner', 'team_admin')),
  business_id uuid references public.businesses(id) on delete cascade,
  created_at  timestamptz not null default now(),
  check (
    (role = 'owner' and business_id is not null)
    or (role = 'team_admin' and business_id is null)
  )
);

-- Phone numbers: the Twilio number and the voice agent that answers it.
create table if not exists public.phone_numbers (
  id                      uuid primary key default gen_random_uuid(),
  business_id             uuid references public.businesses(id) on delete set null,
  e164_number             text not null unique check (e164_number ~ '^\+1[0-9]{10}$'),
  provider                text not null default 'twilio',
  provider_sid            text,
  voice_agent_id          text,
  -- Label of the ElevenLabs API key that owns the agent (key rotation pinning).
  -- A label only, never a key value.
  voice_agent_key_label   text,
  owner_forwarding_number text,
  forwarding_tested_at    timestamptz
);

-- What the agent knows about the business. hours: {"mon": [["11:00", "22:00"]], ...}
create table if not exists public.business_knowledge (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null unique references public.businesses(id) on delete cascade,
  hours       jsonb not null default '{}'::jsonb check (jsonb_typeof(hours) = 'object'),
  faqs        jsonb not null default '[]'::jsonb check (jsonb_typeof(faqs) = 'array'),
  notes       text,
  updated_at  timestamptz not null default now()
);

-- Menu items, services or programs with prices.
create table if not exists public.catalog_items (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name        text not null,
  description text,
  price_cents integer check (price_cents is null or price_cents >= 0),
  category    text,
  active      boolean not null default true
);
create index if not exists catalog_items_business_id_idx
  on public.catalog_items (business_id);

-- Every finished or failed call. provider_conversation_id makes webhook
-- retries idempotent: a retried webhook updates the same row, never adds one.
create table if not exists public.calls (
  id                       uuid primary key default gen_random_uuid(),
  business_id              uuid not null references public.businesses(id) on delete cascade,
  provider_conversation_id text not null unique,
  caller_number            text,
  started_at               timestamptz,
  duration_seconds         integer check (duration_seconds is null or duration_seconds >= 0),
  language                 text check (language is null or language in ('en', 'hi', 'ur', 'es', 'vi', 'zh')),
  outcome                  text not null check (outcome in ('answered', 'message', 'booking', 'order', 'hung_up', 'failed')),
  summary_en               text,
  transcript               jsonb,
  cost_cents               integer,
  created_at               timestamptz not null default now()
);
create index if not exists calls_business_id_started_at_idx
  on public.calls (business_id, started_at desc);

-- Messages, booking requests and order requests the agent takes during a call.
create table if not exists public.requests (
  id                       uuid primary key default gen_random_uuid(),
  business_id              uuid not null references public.businesses(id) on delete cascade,
  call_id                  uuid references public.calls(id) on delete set null,
  provider_conversation_id text,
  kind                     text not null check (kind in ('message', 'booking', 'order')),
  caller_name              text,
  callback_number          text,
  language                 text check (language is null or language in ('en', 'hi', 'ur', 'es', 'vi', 'zh')),
  details                  jsonb not null default '{}'::jsonb check (jsonb_typeof(details) = 'object'),
  urgent                   boolean not null default false,
  status                   text not null default 'new' check (status in ('new', 'confirmed', 'declined', 'done')),
  created_at               timestamptz not null default now()
);
create index if not exists requests_business_id_status_created_at_idx
  on public.requests (business_id, status, created_at desc);
create index if not exists requests_provider_conversation_id_idx
  on public.requests (provider_conversation_id);

-- Every text message sent or received (Twilio). Insert the row before sending
-- so the unique indexes below prevent duplicate texts on webhook retries.
create table if not exists public.sms_messages (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  call_id     uuid references public.calls(id) on delete set null,
  request_id  uuid references public.requests(id) on delete set null,
  to_number   text not null,
  direction   text not null check (direction in ('outbound', 'inbound')),
  purpose     text check (purpose in ('caller_followup', 'missed_call', 'owner_alert', 'confirm', 'decline', 'reply')),
  language    text check (language is null or language in ('en', 'hi', 'ur', 'es', 'vi', 'zh')),
  body        text not null,
  provider_sid text,
  status      text not null default 'queued'
              check (status in ('queued', 'sent', 'delivered', 'failed', 'blocked_optout', 'blocked_allowlist', 'received')),
  created_at  timestamptz not null default now()
);
create index if not exists sms_messages_business_id_created_at_idx
  on public.sms_messages (business_id, created_at desc);
create index if not exists sms_messages_call_id_idx
  on public.sms_messages (call_id);
create index if not exists sms_messages_request_id_idx
  on public.sms_messages (request_id);

-- "At most one follow-up text per call (caller_followup) and one missed-call
-- text-back (missed_call)." A retried webhook hits this index and sends nothing.
create unique index if not exists sms_one_per_call
  on public.sms_messages (call_id, purpose)
  where call_id is not null and purpose in ('caller_followup', 'missed_call');

-- "At most one owner alert, confirm and decline text per request."
create unique index if not exists sms_one_per_request
  on public.sms_messages (request_id, purpose)
  where request_id is not null and purpose in ('owner_alert', 'confirm', 'decline');

-- STOP list. Server only: RLS is on with no policies, so only the service role
-- (and the SQL editor) can touch it.
create table if not exists public.sms_opt_outs (
  phone_number  text primary key,
  opted_out_at  timestamptz not null default now()
);

-- Monthly report per business. month is the first day of the month in Chicago time.
create table if not exists public.monthly_reports (
  id          uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  month       date not null,
  stats       jsonb not null check (jsonb_typeof(stats) = 'object'),
  pdf_url     text,
  sent_at     timestamptz,
  unique (business_id, month)
);

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.businesses         enable row level security;
alter table public.users              enable row level security;
alter table public.phone_numbers      enable row level security;
alter table public.business_knowledge enable row level security;
alter table public.catalog_items      enable row level security;
alter table public.calls              enable row level security;
alter table public.requests           enable row level security;
alter table public.sms_messages       enable row level security;
alter table public.sms_opt_outs       enable row level security;
alter table public.monthly_reports    enable row level security;

-- Helpers used by the policies. security definer lets them read public.users
-- without recursing into the users policies.
create or replace function public.is_team_admin() returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.users where id = auth.uid() and role = 'team_admin'
  )
$$;

create or replace function public.my_business_id() returns uuid
  language sql stable security definer set search_path = public as $$
  select business_id from public.users where id = auth.uid()
$$;

revoke all on function public.is_team_admin() from public, anon;
revoke all on function public.my_business_id() from public, anon;
grant execute on function public.is_team_admin() to authenticated, service_role;
grant execute on function public.my_business_id() to authenticated, service_role;

-- Table privileges first; the policies below decide the rows.
revoke all on
  public.businesses, public.users, public.phone_numbers, public.business_knowledge,
  public.catalog_items, public.calls, public.requests, public.sms_messages,
  public.monthly_reports
from anon;

revoke all on public.sms_opt_outs from public, anon, authenticated;

grant select, insert, update, delete on
  public.businesses, public.users, public.phone_numbers, public.business_knowledge,
  public.catalog_items, public.calls, public.requests, public.sms_messages,
  public.monthly_reports
to authenticated;

grant all on
  public.businesses, public.users, public.phone_numbers, public.business_knowledge,
  public.catalog_items, public.calls, public.requests, public.sms_messages,
  public.sms_opt_outs, public.monthly_reports
to service_role;

-- Policies. Each table gets one "admin all" policy (team_admin) plus the
-- owner's own rows. Permissive policies are OR-ed together.

-- users ---------------------------------------------------------------------
drop policy if exists users_admin_all on public.users;
create policy users_admin_all on public.users
  for all to authenticated
  using (public.is_team_admin()) with check (public.is_team_admin());

drop policy if exists users_select_own on public.users;
create policy users_select_own on public.users
  for select to authenticated
  using (id = auth.uid());

-- businesses ----------------------------------------------------------------
drop policy if exists businesses_admin_all on public.businesses;
create policy businesses_admin_all on public.businesses
  for all to authenticated
  using (public.is_team_admin()) with check (public.is_team_admin());

drop policy if exists businesses_select_own on public.businesses;
create policy businesses_select_own on public.businesses
  for select to authenticated
  using (id = public.my_business_id());

drop policy if exists businesses_update_own on public.businesses;
create policy businesses_update_own on public.businesses
  for update to authenticated
  using (id = public.my_business_id())
  with check (id = public.my_business_id());

-- phone_numbers -------------------------------------------------------------
drop policy if exists phone_numbers_admin_all on public.phone_numbers;
create policy phone_numbers_admin_all on public.phone_numbers
  for all to authenticated
  using (public.is_team_admin()) with check (public.is_team_admin());

drop policy if exists phone_numbers_select_own on public.phone_numbers;
create policy phone_numbers_select_own on public.phone_numbers
  for select to authenticated
  using (business_id = public.my_business_id());

-- business_knowledge --------------------------------------------------------
drop policy if exists business_knowledge_admin_all on public.business_knowledge;
create policy business_knowledge_admin_all on public.business_knowledge
  for all to authenticated
  using (public.is_team_admin()) with check (public.is_team_admin());

drop policy if exists business_knowledge_select_own on public.business_knowledge;
create policy business_knowledge_select_own on public.business_knowledge
  for select to authenticated
  using (business_id = public.my_business_id());

drop policy if exists business_knowledge_insert_own on public.business_knowledge;
create policy business_knowledge_insert_own on public.business_knowledge
  for insert to authenticated
  with check (business_id = public.my_business_id());

drop policy if exists business_knowledge_update_own on public.business_knowledge;
create policy business_knowledge_update_own on public.business_knowledge
  for update to authenticated
  using (business_id = public.my_business_id())
  with check (business_id = public.my_business_id());

-- catalog_items -------------------------------------------------------------
drop policy if exists catalog_items_admin_all on public.catalog_items;
create policy catalog_items_admin_all on public.catalog_items
  for all to authenticated
  using (public.is_team_admin()) with check (public.is_team_admin());

drop policy if exists catalog_items_select_own on public.catalog_items;
create policy catalog_items_select_own on public.catalog_items
  for select to authenticated
  using (business_id = public.my_business_id());

drop policy if exists catalog_items_insert_own on public.catalog_items;
create policy catalog_items_insert_own on public.catalog_items
  for insert to authenticated
  with check (business_id = public.my_business_id());

drop policy if exists catalog_items_update_own on public.catalog_items;
create policy catalog_items_update_own on public.catalog_items
  for update to authenticated
  using (business_id = public.my_business_id())
  with check (business_id = public.my_business_id());

drop policy if exists catalog_items_delete_own on public.catalog_items;
create policy catalog_items_delete_own on public.catalog_items
  for delete to authenticated
  using (business_id = public.my_business_id());

-- calls ---------------------------------------------------------------------
drop policy if exists calls_admin_all on public.calls;
create policy calls_admin_all on public.calls
  for all to authenticated
  using (public.is_team_admin()) with check (public.is_team_admin());

drop policy if exists calls_select_own on public.calls;
create policy calls_select_own on public.calls
  for select to authenticated
  using (business_id = public.my_business_id());

-- requests ------------------------------------------------------------------
drop policy if exists requests_admin_all on public.requests;
create policy requests_admin_all on public.requests
  for all to authenticated
  using (public.is_team_admin()) with check (public.is_team_admin());

drop policy if exists requests_select_own on public.requests;
create policy requests_select_own on public.requests
  for select to authenticated
  using (business_id = public.my_business_id());

drop policy if exists requests_update_own on public.requests;
create policy requests_update_own on public.requests
  for update to authenticated
  using (business_id = public.my_business_id())
  with check (business_id = public.my_business_id());

-- sms_messages --------------------------------------------------------------
drop policy if exists sms_messages_admin_all on public.sms_messages;
create policy sms_messages_admin_all on public.sms_messages
  for all to authenticated
  using (public.is_team_admin()) with check (public.is_team_admin());

drop policy if exists sms_messages_select_own on public.sms_messages;
create policy sms_messages_select_own on public.sms_messages
  for select to authenticated
  using (business_id = public.my_business_id());

-- monthly_reports -----------------------------------------------------------
drop policy if exists monthly_reports_admin_all on public.monthly_reports;
create policy monthly_reports_admin_all on public.monthly_reports
  for all to authenticated
  using (public.is_team_admin()) with check (public.is_team_admin());

drop policy if exists monthly_reports_select_own on public.monthly_reports;
create policy monthly_reports_select_own on public.monthly_reports
  for select to authenticated
  using (business_id = public.my_business_id());

-- sms_opt_outs: intentionally no policies (server only).
