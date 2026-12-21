# BoloLine

A done-for-you AI phone receptionist for small businesses in Fort Bend County, Texas. It answers in English, Hindi, Urdu, Spanish, Vietnamese and Mandarin.

This repo is one Next.js app: the marketing website now, and later the owner dashboard and the phone and text webhooks. **See [`docs/BUILD_PLAN.md`](docs/BUILD_PLAN.md)** for the milestones, risks and open decisions.

| Layer | Choice |
|---|---|
| Web app | Next.js 16 (App Router, TypeScript), Tailwind CSS 4 |
| Hosting | Vercel |
| Database | Supabase (Postgres with row-level security) |
| Team alert emails | Resend (optional) |
| Voice / texts (Milestone 2+) | ElevenLabs Agents + Twilio |

## Run it locally (about 10 minutes)

You need Node.js 20 or newer (`node -v`).

```bash
git clone <this repo> && cd Bololine
```

```bash
npm install
```

```bash
cp .env.example .env.local
```

```bash
npm run dev
```

Open http://localhost:3000. **The site works with an empty `.env.local`.** In development, waitlist sign-ups are printed in the terminal instead of saved. To save them for real, set up Supabase (below).

Other commands:

```bash
npm run build && npm start   # production build, as Vercel runs it
```

```bash
npm run lint
```

## Environment variables

All of them are listed in [`.env.example`](.env.example). Put real values in `.env.local` (git ignores it) and in Vercel. **Never commit a key.**

| Variable | Needed for | Notes |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | sitemap, links | e.g. `https://bololine.vercel.app` |
| `DEMO_PHONE_NUMBER` | the big call button | Empty shows "Demo line opening soon". Change it in Vercel and redeploy; no code edit. |
| `TEAM_EMAIL` | footer, login and privacy pages | One shared team inbox, never a personal one |
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | saving waitlist sign-ups and page counts | The key is a secret key (`sb_secret_…`) or the legacy `service_role` key. Secret and server only. |
| `RESEND_API_KEY`, `TEAM_NOTIFY_EMAIL`, `NOTIFY_FROM_EMAIL` | emailing the team on each sign-up | Optional. `TEAM_NOTIFY_EMAIL` can be a comma-separated list. |
| `IP_HASH_SALT` | waitlist rate limit | Any random string |
| `CRON_SECRET` | the daily keep-alive job (`vercel.json`) that stops the free Supabase project from pausing | Any long random string |
| `ELEVENLABS_API_KEYS` (or `ELEVENLABS_API_KEY`) | the phone agent (Milestone 2) | Comma-separated `label:key` list. A key that fails rests for a minute and the next one takes over. |
| `ELEVENLABS_AGENT_KEY` | the phone agent | Optional. Label of the key whose account owns the agents (default: the first key). |
| `ELEVENLABS_VOICE_IDS` | the phone agent | Optional per-language voices, e.g. `en:VOICE_ID,es:VOICE_ID` |
| `ELEVENLABS_WEBHOOK_SECRET` | the post-call webhook | The signing secret shown when you create the workspace webhook in ElevenLabs |
| `TOOL_WEBHOOK_SECRET` | the server tools | Any long random string. ElevenLabs sends it in the `x-bololine-tool-secret` header. |
| `TOOL_BASE_URL` | the server tools | Optional. Where ElevenLabs calls the tools; defaults to `https://bololine.vercel.app` |
| `VOICE_PLATFORM` | the phone agent | Optional. Default `elevenlabs` |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | owner dashboard and admin sign-in (M3) | Same project URL, plus the **publishable** key (`sb_publishable_…` from Settings → API Keys). Safe in the browser; never the secret key. Redeploy after adding. |
| `SMS_TEST_ALLOWLIST` | owner alert texts and the Test forwarding call (M3) | Comma-separated team phones in `+1XXXXXXXXXX` form: the owner alert phone and the owner's business number for the forwarding test. Every other number is blocked and logged. |
| `SMS_LIVE` | real caller texts (M4) | Leave empty until texting registration is approved. Only `true` turns the allowlist off. |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` | the Twilio number (M2.8), the forwarding test call and texts (M3/M4) | Leave empty to disable those features. Not needed until the Twilio number is bought |

In production, if Supabase isn't configured, the form refuses sign-ups instead of silently dropping them.

## Set up Supabase (free)

1. Create a project at supabase.com. Use the team's shared account, owned by an adult.
2. In **SQL Editor**, paste and run every file in `supabase/migrations/`, oldest first. Then paste and run `supabase/seed/spice_garden.sql` to add the Spice Garden demo business, its hours, FAQs and 16 menu items. Both are safe to run again.
3. Copy the **Project URL** and a **secret key** (`sb_secret_…`) into `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`: click **Connect** at the top of the project for the URL, then **Settings → API Keys** → **Publishable and secret API keys** for the key. The legacy `service_role` key also works. Step-by-step with checks: [`docs/SETUP_SUPABASE_AND_SECRETS.md`](docs/SETUP_SUPABASE_AND_SECRETS.md) Part 3.
4. Restart `npm run dev` and submit the waitlist form. The row appears in **Table Editor → waitlist_leads**.

Pitch numbers (page views, demo taps, sign-ups), in the SQL Editor:

```sql
select * from marketing_stats_total;
select * from marketing_stats_daily order by day desc;
```

Note: free Supabase projects pause after about a week with no activity. Open the dashboard to wake one up.

## Deploy to Vercel

**Full step-by-step guide, with checks: [`docs/DEPLOY.md`](docs/DEPLOY.md).** The short version:

1. Import the GitHub repo at vercel.com/new. The framework is detected automatically.
2. Add the environment variables above under **Settings → Environment Variables**.
3. Deploy. You get a `*.vercel.app` URL. Connecting a custom domain is a separate step; ask the team first.

## Milestone 2: the phone agent (part built)

The phone side is in the repo: the core data model, the voice adapter (`src/lib/voice/`), the prompt builder (`src/lib/agent/prompt.ts`), the post-call webhook (`/api/webhooks/elevenlabs`), the three server tools (`/api/tools/take_message`, `request_booking`, `request_order`), the agent sync script and the Spice Garden seed. Nothing is live on a phone number yet.

Set up the demo agent (Spice Garden):

1. In Supabase → **SQL Editor**, run `supabase/migrations/20261220000001_core.sql` and then `supabase/seed/spice_garden.sql`.
2. Put `ELEVENLABS_API_KEYS` (`key1:sk_...`, no angle brackets), `TOOL_WEBHOOK_SECRET` (any long random string), `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in Vercel and in `.env.local`. `TOOL_BASE_URL` is optional and defaults to `https://bololine.vercel.app`.
3. In the ElevenLabs account of the agent key (the first key, unless `ELEVENLABS_AGENT_KEY` is set), open **Settings → Webhooks** and create a webhook to `https://bololine.vercel.app/api/webhooks/elevenlabs` (HMAC auth). The event boxes there are workspace events (transcriptions, voice removal and so on), not agent call events. Leave them empty; if the screen will not save, tick any one of them (the route ignores event types it does not use). Copy the signing secret into `ELEVENLABS_WEBHOOK_SECRET` in Vercel and `.env.local`, then redeploy. Step 4 finds this webhook by URL and sets it on the Spice Garden agent with the **transcript** and **call initiation failure** events. After step 4, the agent's **Settings → Post-call webhooks** section shows the webhook with both events on.
4. Run `npm run sync:agent -- --phone +12815550100` (use the real number later; `--phone` only creates the `phone_numbers` row when none exists). It builds the Spice Garden prompt, creates the agent and saves its id. Run it again after editing hours, menu or FAQs: it updates the same agent.
5. **Phone number (M2.8, needs the team's OK first; about $1.15/month):** buy a local Twilio number (Sugar Land 281/832 or Houston 713/346). In ElevenLabs: **Telephony → Phone numbers → Import number → From Twilio**, then assign it to the Spice Garden agent. In Supabase, open the `phone_numbers` row and set `e164_number` to the real Twilio number (it replaces the temporary number from step 4) and save the Twilio SID in `provider_sid`. Set `DEMO_PHONE_NUMBER` in Vercel and redeploy.
6. On an owner's line, turn on conditional call forwarding (no answer and busy) to the BoloLine number.

Checks:

```bash
npm test                     # Vitest: voice adapter, prompt, webhook, server tools
bash scripts/db/local-test.sh   # Local PostgreSQL: migrations, RLS, constraints, seed
```

See [`docs/M2_TEST_LOG.md`](docs/M2_TEST_LOG.md) for the test plan and the live-call checklist, and [`docs/M2_LANGUAGE_SPIKE.md`](docs/M2_LANGUAGE_SPIKE.md) for the six-language browser check (not run yet).

## Milestone 3: owner dashboard, admin and owner alerts (built, needs live checks)

Sign-in, the owner dashboard (`/dashboard`), the team admin area (`/admin`) and owner alert texts are in the repo. Full test notes and the live checklist: [`docs/M3_TEST_LOG.md`](docs/M3_TEST_LOG.md).

Set up sign-in on the live site:

1. In Supabase → **Authentication → URL Configuration**, keep the Site URL as `https://bololine.vercel.app` and add both **Redirect URLs**: `https://bololine.vercel.app/**` and `http://localhost:3000/**`.
2. In Vercel → **Settings → Environment Variables**, add `NEXT_PUBLIC_SUPABASE_URL` (the project URL) and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (the publishable key, `sb_publishable_…`), then **redeploy**.
3. Add the first people (safe to run again):
   ```bash
   npm run bootstrap:user -- --email tanaychatwani@gmail.com --role team_admin
   npm run bootstrap:user -- --email motivationaldailybest@gmail.com --role owner --business "Spice Garden"
   ```
   Add `--print-link` to also print a one-time sign-in link. For an owner, add `--phone +1XXXXXXXXXX` to set the phone that gets owner alert texts (the team admin can change it later on the business page).
4. Sign in at `/login` with the email; open the link in the same browser. Team admins land on `/admin`, owners on `/dashboard`. Only emails on the `users` table can sign in.

Email limits: Supabase's built-in email service sends only to addresses on the Supabase organization team (Organization → Team) and only 2 emails per hour. That is fine for team testing. For real owners, set up custom SMTP or use the links on the admin business page (**Owners → Invite owner** for a new owner, **New sign-in link** for an owner who already has an account). Login error messages and fixes are listed in [`docs/M3_TEST_LOG.md`](docs/M3_TEST_LOG.md#if-sign-in-fails-what-each-message-means).

Owner alert texts and the **Test forwarding** button stay off for real numbers until Twilio and `SMS_TEST_ALLOWLIST` are set. Leave `SMS_LIVE` empty.

## Project layout

```
src/app/(marketing)/       public website pages (layout adds the night-theme header and footer)
src/app/styleguide/        internal design manual (noindex): every component and effect
src/app/api/track/         page-view and demo-tap counter (cookie-free)
src/app/api/webhooks/elevenlabs/  post-call webhook (signature check, idempotent save)
src/app/api/tools/[tool]/   server tools: take_message, request_booking, request_order
src/app/auth/callback/     sign-in callback (magic link code and invite token_hash)
src/app/(dashboard)/       owner dashboard (/dashboard/*) and admin (/admin/*) pages
src/lib/supabase/          Supabase clients for server, browser and proxy (session refresh)
src/lib/auth/              viewer lookup, role guards, sign-in actions and redirects
src/lib/dashboard/         dashboard helpers and Server Actions (requests, business editor, forwarding)
src/lib/admin/             admin actions: create business, invite owner, leads
src/lib/sms/               sendSms (Twilio), owner alert templates and notifyOwnerAlert
src/components/dashboard|admin|auth/   dashboard, admin and login UI
src/lib/voice/             voice adapter (ElevenLabs): agents, keys, webhook check, parser
src/lib/agent/prompt.ts    builds the agent prompt and first message from the business facts
src/lib/webhooks/          post-call webhook logic (testable, no server-only import)
src/lib/tools/             server tool auth, validation and request rows
scripts/sync-agent.ts      creates or updates a business's agent (npm run sync:agent)
scripts/bootstrap-user.ts  adds a person to the team (npm run bootstrap:user)
src/components/ui/         design system: buttons, call card, live hero, header, footer…
src/components/motion/     animation pieces: script morph, waveform, night map, stat fills…
src/components/home|industry|story|conversion/   page-specific sections
src/components/WaitlistForm.tsx   the waitlist / demo form (client side)
src/lib/site.ts            site settings: demo number, pricing, stats
src/lib/options.ts         languages + taglines (need native-speaker review), form options
src/lib/industries.ts      industry page content and sample calls
src/lib/waitlist-*.ts      waitlist validation and the server action
src/lib/fonts.ts           the site's three web fonts
src/instrumentation-client.ts  sends page views and demo taps
supabase/migrations/       database SQL
supabase/seed/             Spice Garden demo seed (spice_garden.sql)
docs/HANDOFF.md            START HERE: status + everything left to build (for agents)
docs/M2_TEST_LOG.md        M2 test plan and results; docs/M2_LANGUAGE_SPIKE.md: six-language check
docs/M3_TEST_LOG.md        M3 test results, live checklist and sign-in setup
docs/SETUP_SUPABASE_AND_SECRETS.md  very specific Supabase + secrets setup
docs/DEPLOY.md             deploy guide
docs/BUILD_PLAN.md         milestones, risks, open decisions
docs/SWARM_PLAN.md         how the website redesign was built, and the decisions made
docs/DESIGN_SYSTEM.md      rules for building new pages in the same style
docs/REVIEW_CHECKLIST.md   what the team must check before launch
```

## Before launch

See [`docs/REVIEW_CHECKLIST.md`](docs/REVIEW_CHECKLIST.md): native-speaker review of every non-English line, claims only the team can confirm, and the settings to fill in (`NEXT_PUBLIC_SITE_URL`, `TEAM_EMAIL`, `DEMO_PHONE_NUMBER`). Audio samples go in `public/audio/` and are listed in `src/components/home/samples.ts`.
