-- Milestone 1: marketing site tables.
-- Run in Supabase → SQL Editor, or with `supabase db push` if you use the CLI.
--
-- Both tables are written only by the server with the service-role key.
-- Row-level security is ON with no policies, so the public anon key can
-- neither read nor write them.

-- Waitlist and demo requests from /get-started and the home page.
create table if not exists public.waitlist_leads (
  id            uuid primary key default gen_random_uuid(),
  business_name text not null check (char_length(business_name) between 1 and 120),
  business_type text not null check (business_type in ('restaurant', 'salon', 'auto_shop', 'tutoring', 'other')),
  owner_name    text not null check (char_length(owner_name) between 1 and 120),
  phone         text not null check (phone ~ '^\+1[2-9][0-9]{2}[2-9][0-9]{6}$'),
  email         text check (email is null or char_length(email) <= 200),
  languages     text[] not null default '{}'
                check (languages <@ array['en', 'hi', 'ur', 'es', 'vi', 'zh']::text[]),
  best_time     text check (best_time is null or best_time in
                  ('weekday_morning', 'weekday_afternoon', 'weekday_evening', 'weekend', 'anytime')),
  note          text check (note is null or char_length(note) <= 1000),
  wants_demo    boolean not null default false,
  source        text not null default 'site',
  status        text not null default 'new'
                check (status in ('new', 'contacted', 'demo_booked', 'signed', 'lost')),
  ip_hash       text,           -- salted SHA-256 of the IP, for rate limiting only
  created_at    timestamptz not null default now()
);

create index if not exists waitlist_leads_ip_hash_created_at_idx
  on public.waitlist_leads (ip_hash, created_at desc);
create index if not exists waitlist_leads_created_at_idx
  on public.waitlist_leads (created_at desc);

alter table public.waitlist_leads enable row level security;

-- Cookie-free counters for the pitch: page views, demo-number taps, sign-ups.
create table if not exists public.analytics_events (
  id         bigint generated always as identity primary key,
  event      text not null check (event in ('page_view', 'demo_tap', 'waitlist_signup')),
  path       text check (path is null or char_length(path) <= 200),
  referrer   text check (referrer is null or char_length(referrer) <= 300),
  created_at timestamptz not null default now()
);

create index if not exists analytics_events_event_created_at_idx
  on public.analytics_events (event, created_at desc);

alter table public.analytics_events enable row level security;

-- Totals for the pitch slides. Days are in Fort Bend time (America/Chicago).
-- Query with: select * from public.marketing_stats_daily order by day desc;
create or replace view public.marketing_stats_daily
with (security_invoker = true) as
select
  (created_at at time zone 'America/Chicago')::date as day,
  count(*) filter (where event = 'page_view')       as page_views,
  count(*) filter (where event = 'demo_tap')        as demo_taps,
  count(*) filter (where event = 'waitlist_signup') as waitlist_signups
from public.analytics_events
group by 1;

create or replace view public.marketing_stats_total
with (security_invoker = true) as
select
  count(*) filter (where event = 'page_view')       as page_views,
  count(*) filter (where event = 'demo_tap')        as demo_taps,
  count(*) filter (where event = 'waitlist_signup') as waitlist_signups
from public.analytics_events;

-- The views run with the caller's permissions (security_invoker), so with RLS
-- on and no policies, only the service role and the SQL editor can read them.
revoke all on public.marketing_stats_daily, public.marketing_stats_total from anon, authenticated;
