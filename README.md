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
| `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` | saving waitlist sign-ups and page counts | The service-role key is secret and server only |
| `RESEND_API_KEY`, `TEAM_NOTIFY_EMAIL`, `NOTIFY_FROM_EMAIL` | emailing the team on each sign-up | Optional. `TEAM_NOTIFY_EMAIL` can be a comma-separated list. |
| `IP_HASH_SALT` | waitlist rate limit | Any random string |
| `CRON_SECRET` | the daily keep-alive job (`vercel.json`) that stops the free Supabase project from pausing | Any long random string |

In production, if Supabase isn't configured, the form refuses sign-ups instead of silently dropping them.

## Set up Supabase (free)

1. Create a project at supabase.com. Use the team's shared account, owned by an adult.
2. In **SQL Editor**, paste and run every file in `supabase/migrations/`, oldest first.
3. Under **Project Settings → API**, copy the Project URL into `SUPABASE_URL` and the `service_role` key into `SUPABASE_SERVICE_ROLE_KEY`.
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

## Point a phone number at the app (Milestone 2, not built yet)

The phone side will work like this, and this section will get exact steps when it's built:

1. Buy a local Twilio number (Sugar Land 281/832 or Houston 713/346). **This costs money, so ask the team first.**
2. In ElevenLabs: **Agents → Phone numbers → Import number → From Twilio**, then assign it to the business's agent.
3. Set the agent's post-call webhook to `https://<your-site>/api/webhooks/elevenlabs`.
4. Put the number in `DEMO_PHONE_NUMBER` (for the demo agent) and redeploy.
5. On the owner's phone line, turn on conditional call forwarding (no answer and busy) to the BoloLine number.

## Project layout

```
src/app/(marketing)/       public website pages (layout adds the night-theme header and footer)
src/app/styleguide/        internal design manual (noindex): every component and effect
src/app/api/track/         page-view and demo-tap counter (cookie-free)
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
docs/HANDOFF.md            START HERE: status + everything left to build (for agents)
docs/SETUP_SUPABASE_AND_SECRETS.md  very specific Supabase + secrets setup
docs/DEPLOY.md             deploy guide
docs/BUILD_PLAN.md         milestones, risks, open decisions
docs/SWARM_PLAN.md         how the website redesign was built, and the decisions made
docs/DESIGN_SYSTEM.md      rules for building new pages in the same style
docs/REVIEW_CHECKLIST.md   what the team must check before launch
```

## Before launch

See [`docs/REVIEW_CHECKLIST.md`](docs/REVIEW_CHECKLIST.md): native-speaker review of every non-English line, claims only the team can confirm, and the settings to fill in (`NEXT_PUBLIC_SITE_URL`, `TEAM_EMAIL`, `DEMO_PHONE_NUMBER`). Audio samples go in `public/audio/` and are listed in `src/components/home/samples.ts`.
