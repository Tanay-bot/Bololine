# BoloLine handoff: where we are and everything left to build

**Written:** Dec 19, 2026. **For:** any AI coding agent, or agent swarm, picking this project up cold.
**Status:** Milestone 1 is fully done and verified (Dec 19): Supabase, the secrets and the cron are set up, and a live sign-up was saved and checked in the database.
**Read this whole file before writing code.** Then read the spec summary in §2 and the docs it points to.

---

## 0. Ground rules for every agent (non-negotiable)

These come from the team's build spec. Breaking one can cost real money, reach real people, or disqualify the competition entry.

1. **Ask the human before anything that costs money or reaches a real person:**
   - buying a phone number
   - upgrading any paid plan (ElevenLabs, Twilio, Vercel, Supabase, Resend)
   - texting or calling anyone outside the team
   - registering for A2P 10DLC or toll-free texting
   - deploying to a custom domain

   Writing the code that would do these is fine. Running it against real accounts or real people is not, until a human says yes in the conversation.
2. **Never commit secrets.** Every key lives in environment variables: Vercel for production, `.env.local` for local (git-ignored). When you add one, list it in `.env.example` with **no value**. **The GitHub repo is public.** Never print a key in logs, docs, commit messages or PR text.
3. **Keep names, languages and prices exactly as the spec says:**
   - BoloLine, and the demo restaurant "Spice Garden", Sugar Land
   - English, Hindi, Urdu, Spanish, Vietnamese, Mandarin
   - $199 setup + $99/month, founding rate for the first five
   
   Import them from `src/lib/site.ts`, `src/lib/options.ts` and `src/lib/industries.ts`; never retype them.
4. **No fake proof.** No invented testimonials, customer logos, review stars, customer counts or statistics. Anything illustrative is labelled "Illustration" or "Example".
5. **Don't promise features that don't exist** (see "Later" in §2): live calendar booking, live call transfer, payments by phone, owner-language dashboard, mobile app, in-app billing.
6. **Pick the simplest option that works.** This is a student team on a small budget. Prefer free or pay-as-you-go managed services.
7. **Stop at the end of each milestone** and show it working: a screenshot or video, test output, and what the human needs to do.
8. **Nothing new ships after Feb 15, 2027** (code freeze). The competition is Saturday Feb 20, 2027 at UH.

---

## 1. Status snapshot

**Live site:** https://bololine.vercel.app (Vercel Hobby). It deploys automatically from the GitHub default branch, `claude/friendly-carson-35fovw`.
**Repo:** https://github.com/Tanay-bot/Bololine (public).

| Milestone | Target | Status |
|---|---|---|
| 1. Website live | Dec 20 | ✅ **Done and verified Dec 19.** 13 pages; waitlist saves to Supabase (tested live); cookie-free tracking; daily keep-alive cron. Mobile Lighthouse 93–97 live, accessibility 100. |
| 2. Demo agent on a real number | Dec 27 | 🟡 **In progress (Dec 20).** Built and tested: core data model, voice adapter, prompt builder, sync script, Spice Garden seed, post-call webhook and server tools (see `README.md`, `docs/M2_TEST_LOG.md`). Left: the language spike (M2.0, needs a human), syncing the agent to the ElevenLabs account, the Twilio number (M2.8, needs D6), live calls (M2.9) and audio (M2.10). |
| 3. Multi-tenant + dashboard | Jan 3 | 🟡 **In progress (Dec 21).** Built and tested in code: auth (email magic link), owner dashboard (calls, call transcript, inbox, business editor with agent sync, setup with carrier forwarding and Test forwarding), admin (businesses, add business from type template, owner invites, leads), owner alert texts behind `SMS_TEST_ALLOWLIST`, and `npm run bootstrap:user`. Unit tests, lint, production build and local DB tests pass; first users bootstrapped in Supabase. Left: live sign-in check (needs Supabase Redirect URLs + `NEXT_PUBLIC_*` vars in Vercel), Twilio number + allowlist for real texts and the forwarding test, two-owner live RLS check. See `docs/M3_TEST_LOG.md`. |
| 4. Caller texts | Jan 17 | ⬜ Not started. **Blocked on A2P 10DLC registration, which must start ASAP** (§6). |
| 5. Reports + pitch numbers | Jan 31 | ⬜ Not started |
| 6. Booth-ready | Feb 15 | ⬜ Not started |

**Done so far, in detail:**
- **Next.js 16.5 app** (App Router, TypeScript, Tailwind 4, `cacheComponents: true`). Every marketing page is statically prerendered.
- **Pages:** `/`, `/how-it-works`, `/pricing`, `/restaurants`, `/salons`, `/auto-shops`, `/tutoring`, `/faq`, `/about`, `/get-started`, `/login` (real email sign-in since M3), `/privacy`, `/terms` (drafts marked "to be reviewed by an adult"), and a 404. M3 adds `/dashboard` (calls, inbox, business, setup), `/dashboard/calls/[id]`, `/admin`, `/admin/businesses/new`, `/admin/businesses/[id]` and `/admin/leads`.
- **Design system "night"**: tokens, three web fonts, about 25 UI components and 7 motion primitives, documented in `docs/DESIGN_SYSTEM.md` and the live manual at `/styleguide`. It was built by a 10-agent swarm (`docs/SWARM_PLAN.md` has the decision log).
- **Waitlist** (`src/components/WaitlistForm.tsx` → server action `src/lib/waitlist-action.ts`):
  - zod validation and US phone → E.164
  - honeypot field `website`, fill-time check (`elapsed_ms` ≥ 2.5 s, measured in the browser), and a rate limit of 10/hour per salted IP hash
  - works without JavaScript (values refill after an error)
  - optional team email via Resend
  - records a `waitlist_signup` event
- **Tracking:** `src/instrumentation-client.ts` sends page views and `data-track="demo_tap"` clicks to `/api/track`, which writes `analytics_events`. No cookies, no IPs. SQL views: `marketing_stats_total`, `marketing_stats_daily`.
- **Keep-alive:** `/api/cron/keepalive`, protected by `CRON_SECRET`, runs daily via `vercel.json` so the free Supabase project never pauses.
- **Database:** `supabase/migrations/20261217000001_marketing.sql` holds only `waitlist_leads` and `analytics_events`, with RLS on and no policies (server-only via the service-role key).
- **Docs:**
  - `docs/BUILD_PLAN.md`: original plan and risks
  - `docs/DEPLOY.md`: deploy guide
  - `docs/SETUP_SUPABASE_AND_SECRETS.md`
  - `docs/REVIEW_CHECKLIST.md`: native-speaker and claim review
  - `docs/DESIGN_SYSTEM.md`
  - `docs/SWARM_PLAN.md`

**Human to-dos still open from M1** (not code): native-speaker review of every non-English string, the claims to confirm, the About page team list, and adult review of the Privacy/Terms drafts. All are in `docs/REVIEW_CHECKLIST.md`.

---

## 2. The product (spec summary, the source of truth)

BoloLine is a done-for-you AI phone receptionist for small, often immigrant-owned businesses (restaurants, salons, auto shops, tutoring centers) in Fort Bend County, TX: Sugar Land, Stafford, Missouri City and Richmond. "Bolo" means "speak" in Hindi and Urdu. Students set it up in person, in the owner's language.

**Users:** the **caller**, the **owner** (who reads the dashboard), and the **team admin** (the students who set up each business).

**Flow 1, forwarding:**
- Each business gets its own BoloLine number.
- The owner keeps their number. Conditional call forwarding (no answer or busy) sends calls to BoloLine.
- The setup screen shows a short per-carrier how-to and a **"test forwarding"** button.
- The owner may also publish the BoloLine number as an after-hours line.

**Flow 2, the AI answers:**
- It picks up within two rings with a short English greeting naming the business, then offers the business's main other language (e.g. "Hindi ke liye, Hindi mein boliye").
- It switches to Hindi, Urdu, Spanish, Vietnamese or Mandarin when the caller speaks it.
- It answers **only** from the business's info (hours, address, menu or services, prices, policies). If it doesn't know, it says so and offers to take a message. It never invents prices or promises.
- It says **early** that it's an AI assistant.
- It keeps calls short. If the caller asks for a human, or it's urgent, it takes an **urgent** message.
- The demo agent tells callers it's a **BoloLine demo**.

**Flow 3, requests:**
- **Message:** name, callback number (defaults to caller ID), language, reason.
- **Booking request** (salons, tutoring, auto): service, preferred day and time, name, number. The owner confirms from the dashboard (no live calendar in the MVP).
- **Order request** (restaurants): items, pickup time, name. The owner confirms. No payment.
- Every request shows in the dashboard right away **and** texts the owner.

**Flow 4, texts:**
- **Follow-up after a finished call:** exactly **one** text to the caller, in their language, e.g. "Thanks for calling Spice Garden. We got your pickup order request and will confirm by text shortly."
- **Missed-call text-back:** if the caller hangs up early or the call fails, **one** text in the detected language (English if unknown) with the business name, hours, and a line saying they can reply or call back.
- **Owner alert:** one text per message, booking or order, with the caller's name, number and a one-line English summary.
- **STOP:** stops all texts to that number, forever. Never text an opted-out number. At most **one** follow-up text per call.
- Confirming or declining from the dashboard texts the caller in their language.

**Flow 5, owner dashboard:**
- Sign-in by email magic link (phone code later).
- **Calls:** time, caller number, language, duration, outcome (answered / message / booking / order / hung up / failed), English summary and full transcript.
- **Inbox:** messages, bookings and orders, with buttons for done, confirm and decline.
- **Business info editor:** hours, address, menu or services with prices, FAQs, offered languages. Saving updates what the agent knows.
- **Monthly report:** calls answered, after-hours calls, missed calls texted back, bookings and orders taken, top questions. Downloadable as a PDF and texted or emailed on the 1st of each month.

**Flow 6, team admin:**
- Add a business, buy or assign its number, and create its agent from a type template.
- Fill in the business info with the owner.
- One view of every business's numbers, which feeds the pitch slides.

**Later (don't build, don't promise):** self-serve sign-up or payment, live calendar booking (Google, Square, Vagaro), payment by phone, live call transfer, outbound reminder or review calls, dashboard in the owner's language, mobile app, in-app billing (no Stripe; billing is by invoice).

**Pitch numbers the product backs up:** CallRail says 78% of consumers have stopped doing business with a company after an unanswered call. U.S. Census: 41.3% of Fort Bend residents speak a language other than English at home.

### Acceptance criteria (the definition of done for the whole build)

**Calls**
- [ ] The demo number answers within two rings and names the business.
- [ ] Hindi, Urdu, Spanish, Vietnamese and Mandarin callers get answers in their language within two turns, and a native speaker rates each language "understandable".
- [ ] The agent says it's an AI early on.
- [ ] Hours, prices and menu answers come only from saved info, and it says "I don't know" when the info is missing.
- [ ] Message, booking and order requests appear in the dashboard within 30 s of hang-up, with an English summary.
- [ ] Typical reply delay is under 1.5 s.

**Texts**
- [ ] An early hang-up gets exactly one text in the caller's language within 1 minute.
- [ ] A finished call with a request sends one caller confirmation and one owner alert.
- [ ] STOP blocks all future texts.
- [ ] A retried webhook never sends a duplicate text.

**Dashboard and site**
- [ ] An owner sees only their own business.
- [ ] Editing hours or a price changes the agent's answer on the next call.
- [ ] The monthly report shows the required stats and downloads as a PDF.
- [x] Mobile Lighthouse ≥ 90, and the waitlist saves and confirms.
- [ ] Webhooks reject bad signatures.
- [x] No secrets in the repo.
- [ ] The README lets a new teammate run the app locally in under 30 min. (It exists; extend it with every milestone.)

---

## 3. Decisions waiting on the human

Ask these at the right time; don't guess.

| # | Decision | Needed by | Notes |
|---|---|---|---|
| D1 | **Which adult owns** ElevenLabs, Twilio, texting registration, Supabase and Vercel | Before M2 | Spec open question. One owner for everything is simplest. |
| D2 | **Texting registration type:** sole proprietor 10DLC (no EIN; 1 number; US mobile verified by code) vs standard brand (needs EIN) vs **toll-free verification** | **Now** | **Decided Dec 20: sole proprietor 10DLC** (adult registrant, no EIN, one number). Registration itself is still to do. Review can take 1–2+ weeks and rejections restart the clock. M4 depends on it. |
| D3 | Booth default second language: **Hindi or Spanish** | M2 | **Decided Dec 20: Spanish.** Spice Garden has `primary_language = 'es'` and offers all six; calls always start in English, then offer Spanish. |
| D4 | Domain name | Any time (costs money) | Spec open question. |
| D5 | Price after the first five founding businesses | Before signing customer #6 | The site presents $199 + $99/mo as the founding rate. |
| D6 | Buying the Twilio number (Sugar Land 281/832 or Houston 713/346) | M2 day 2 | Costs about $1.15/month plus usage. Ask first. |
| D7 | ElevenLabs plan upgrade (Free 15 min → Starter $6/mo 75 min → Creator $22/mo 275 min) | When minutes run out | Ask first. |
| D8 | Vercel Pro (about $20/mo) once the first business pays | First paying customer | Hobby terms are non-commercial. |

**On ElevenLabs accounts:** use **one** adult-owned account. The team discussed rotating several parents' free accounts for extra credits. Don't: it risks account bans under the provider's terms, and the agent, voices and imported phone number all live inside one account, so rotating means rebuilding them each time. Starter is $6/month.

---

## 4. Codebase map and conventions (read before coding)

```
src/app/(marketing)/        public pages; layout.tsx wraps them in NightRoot + SiteHeader + SiteFooter
src/app/styleguide/         internal design manual (noindex)
src/app/api/track/          page views and demo taps → analytics_events
src/app/api/cron/keepalive/ daily Supabase ping (CRON_SECRET)
src/app/not-found.tsx       404, outside the (marketing) layout, so it wraps itself
src/components/ui/          design system components (CallButton, CallCard, LiveHero, SiteHeader…)
src/components/motion/      ScriptMorph, Waveform, NightMap, StatFill, Marquee, CountUp, Reveal, hooks
src/components/{home,industry,story,conversion}/  page sections
src/components/WaitlistForm.tsx  the waitlist form (client)
src/lib/site.ts             site config (demo number from env, team email, pricing, stats, NAV)
src/lib/options.ts          LANGUAGES (+ taglines, reviewed flags), BUSINESS_TYPES, BEST_TIMES (client-safe)
src/lib/industries.ts       industry content + sample calls
src/lib/supabase-admin.ts   server-only service-role client (returns null if not configured)
src/lib/waitlist-*.ts       schema + server action
src/lib/analytics.ts, notify.ts (Resend email)
src/instrumentation-client.ts  client tracking bootstrap
supabase/migrations/        SQL, one file per milestone, applied by pasting into the Supabase SQL Editor
vercel.json                 cron schedule
```

**Next.js 16 gotchas we hit, so you don't have to:**
- **This is not the Next.js in your training data.** Read `AGENTS.md`, then the relevant file in `node_modules/next/dist/docs/` before using an API.
- **`middleware.ts` is deprecated and renamed `proxy.ts`** (`node_modules/next/dist/docs/app/api-reference/file-conventions/proxy.md`). Use `proxy.ts` for auth session refresh.
- **`cacheComponents: true` rules:**
  - No `Date.now()`, `Math.random()` or `new Date()` during server render. Use effects, or request-time code behind `await connection()`.
  - Reading `cookies()`, `headers()` or `searchParams` makes that part dynamic, and it must sit under a `<Suspense>` boundary or the build fails. The dashboard reads cookies (auth), so put its data-reading parts under Suspense, or read in a layout with Suspense.
  - The `dynamic` and `runtime` route segment exports aren't supported. Don't add them.
  - Route handlers are dynamic as soon as they read the request (all webhooks do).
- **Server-only code:** import `"server-only"` in any module holding secrets (`supabase-admin.ts` does). Never import it from a `"use client"` file.
- **Server actions:** with React 19, a `<form action>` resets fields after the action. The waitlist uses `onSubmit` + `startTransition(() => formAction(data))` to keep values. Copy that pattern for dashboard forms.
- **Font loading:** `src/lib/fonts.ts`, `display: "swap"`. Don't add fonts. Hindi, Urdu and Mandarin use system fonts. Urdu needs `lang="ur" dir="rtl"`.
- **Two servers on one port:** an old `next start` still holding the port made us measure a stale build. Before measuring, kill only your own server by PID and confirm with `pgrep -af next-server`.
- **ResizeObserver loops:** a component that changes its own size inside its observer callback loops forever. Guard on "did the observed width actually change".

**Design system rules** (all new UI, including the dashboard): read `docs/DESIGN_SYSTEM.md`.
- Everything goes inside `NightRoot`.
- Use the tokens (`bg-night-*`, `text-moon` / `text-mist` / `text-haze`) and `data-lang` for language colours.
- Server components by default; at most one hero-scale moment per page.
- Every motion needs a still version under reduced motion.
- Mobile Lighthouse ≥ 90 and accessibility 100.
- The dashboard can be calmer than the marketing site (owners use it daily on phones): readable lists, big tap targets, no heavy canvas.

**Commits and branches:**
- Commit on a feature branch, then merge into the default branch, which deploys to production.
- End commit messages with a `Co-Authored-By:` line for the agent.
- Run `npm run lint` and `npx next build` before every merge.

---

## 5. Remaining work, milestone by milestone

Each task gives the files to create, the behaviour and the acceptance checks. **Before using any third-party API, read its current docs.** Endpoint names and payload fields below were written from the spec and knowledge as of Dec 2026, so verify them.

### Milestone 2: Demo agent "Spice Garden" on a real number (target Dec 27)

**Human prerequisites:** D1 done; an ElevenLabs account (Free is fine to start); later a Twilio account and an approved number purchase (D6).
**Secrets** (listed in `.env.example` without values; values go in Vercel and `.env.local`):
- `ELEVENLABS_API_KEYS` (comma-separated `label:key` list; a single `ELEVENLABS_API_KEY` also works), plus optional `ELEVENLABS_AGENT_KEY` and `ELEVENLABS_VOICE_IDS`
- `ELEVENLABS_WEBHOOK_SECRET` (the HMAC secret shown when you create the workspace webhook in the agent's account under Settings → Webhooks; the sync script attaches it to the agent)
- `TOOL_WEBHOOK_SECRET` (a random string; server tools send it as a header)
- `TOOL_BASE_URL` (optional; defaults to `https://bololine.vercel.app`)
- `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`
- `DEMO_PHONE_NUMBER` (E.164, e.g. `+12815550123`)

The agent id is saved on `phone_numbers.voice_agent_id` (with `voice_agent_key_label`) by `npm run sync:agent`; no env var holds it.

**M2.0 Language spike (do first, about half a day, free tier).** The biggest platform risk is **Urdu** (BUILD_PLAN R2).
- In the ElevenLabs dashboard, create a throwaway agent:
  - turn on the **language detection** system tool
  - add the six languages: English, Hindi, Urdu, Spanish, Vietnamese, Chinese
  - pick a natural voice for each
- Talk to it in the browser test widget in each language.
- Record: does it switch within two turns? Does the Urdu sound right to a native speaker? Is the reply delay under 1.5 s?
- If Urdu fails, report options to the human: Retell AI (documents Urdu support, about $0.07–0.44/min, $2/mo per number) or Vapi ($0.05/min + providers). The voice adapter (M2.2) exists so this swap is cheap.
- **Output:** `docs/M2_LANGUAGE_SPIKE.md` with a table (language, works, switch speed, quality notes, delay) and a recommendation.

**M2.1 Full data model (migration `supabase/migrations/20261220000001_core.sql`).** Create every table in §7 now, so M3–M5 don't need risky schema changes. Apply it by pasting into the Supabase SQL Editor. Also test it on a local Postgres first (see §8).

**M2.2 Voice adapter (`src/lib/voice/`).** The only code that knows about ElevenLabs.
```ts
// src/lib/voice/types.ts
export interface VoicePlatform {
  /** Create or update the agent; returns its id and the label of the key that owns it. */
  syncAgent(input: AgentConfig): Promise<{ agentId: string; keyLabel: string }>;
  /** Verify a webhook request. Returns the parsed body or throws WebhookVerificationError. */
  verifyWebhook(rawBody: string, headers: Headers): Promise<unknown>;
  /** Normalize a post-call payload: a call, a failure, or an ignored event. */
  parsePostCall(body: unknown): NormalizedPostCall;
  // NormalizedPostCall = NormalizedCall | NormalizedFailure | { kind: "ignored"; eventType: string }
}
export type AgentConfig = {
  businessId: string;
  name: string;              // "Spice Garden"
  systemPrompt: string;      // built by buildPrompt()
  firstMessage: string;      // English greeting naming the business + offer of main other language
  languages: LanguageCode[]; // from businesses.offered_languages
  primaryLanguage: LanguageCode;
  toolBaseUrl: string;       // https://<site>/api/tools
  existingAgentId?: string;
  existingKeyLabel?: string; // key label that owns the agent (pinned for updates)
};
```
- `src/lib/voice/elevenlabs.ts` implements it with `fetch` against `https://api.elevenlabs.io` (no SDK needed).
  - Agent create/update endpoints: verify the current paths; they're under `/v1/convai/agents`.
  - Configure: system prompt, first message, the language detection system tool, supported languages with a voice per language, the post-call webhook URL (`/api/webhooks/elevenlabs`), and three **server tools** pointing at `/api/tools/{take_message,request_booking,request_order}`. Each sends a header `x-bololine-tool-secret: <TOOL_WEBHOOK_SECRET>` plus `business_id` as a constant parameter.
  - Data collection fields for the post-call analysis: `caller_name`, `language`, `outcome`, `summary_en`, `urgent`.
- `src/lib/voice/index.ts` exports `voice: VoicePlatform`, chosen by `VOICE_PLATFORM` (default `elevenlabs`).
- **Unit tests** (add `vitest` as a dev dependency; it's free): `verifyWebhook` accepts a correctly signed body and rejects a wrong signature, a stale timestamp (> 30 min) and a missing header.

**M2.3 Prompt builder (`src/lib/agent/prompt.ts`).** `buildPrompt(business, knowledge, catalogItems)` returns `{ systemPrompt, firstMessage }`. It must encode every rule in Flow 2:
- answer only from the provided facts (paste hours by weekday, address, FAQs, catalog with prices)
- if unknown, say so and offer a message
- never invent prices or promises
- disclose being an AI early
- keep it short
- take urgent messages if asked for a human
- switch language when the caller does
- for `type=restaurant`, use `request_order`; for salon, tutoring and auto, use `request_booking`; for anything else, use `take_message`
- the demo variant adds: "Tell callers this is a BoloLine demo."

Unit test: snapshot the prompt for the Spice Garden seed, and check it contains the AI disclosure, the demo line and every price.

**M2.4 Seed Spice Garden (`supabase/seed/spice_garden.sql` or `scripts/seed-demo.ts`).**
- Business type `restaurant`, Sugar Land address (fictional, clearly a demo), timezone `America/Chicago`, `primary_language` = D3, all six offered.
- Hours by weekday.
- About 15 menu items with prices (the items used on the site: butter chicken, garlic naan, chicken biryani…).
- FAQs: parking, vegetarian/halal, catering for 40.

Keep it consistent with the site copy: open until 10 PM, dinner rush at 6:47 PM, pickup orders.

**M2.5 Sync script (`scripts/sync-agent.ts`, run with `npx tsx`).** Reads a business from Supabase, builds the prompt, calls `voice.syncAgent`, and saves `voice_agent_id` on its `phone_numbers` row. It's idempotent: if an agent id exists, update instead of creating.

**M2.6 Post-call webhook (`src/app/api/webhooks/elevenlabs/route.ts`).**
1. Read the **raw** body (`await request.text()`) and verify the `ElevenLabs-Signature` HMAC through `voice.verifyWebhook`. At the time of writing the header looks like `t=<unix>,v0=<hex>`, with the HMAC-SHA256 of `"<t>.<rawBody>"` using `ELEVENLABS_WEBHOOK_SECRET`; **verify against current docs**. Compare with `crypto.timingSafeEqual`. If it's bad, return **401** and do nothing.
2. `post_call_transcription` → **upsert** into `calls` on `provider_conversation_id` (unique). A retried webhook must neither create a second row nor re-trigger texts. Save the transcript JSON, English summary, language, duration, outcome and caller number. Look up `business_id` through the called number or agent id in `phone_numbers`.
3. `call_initiation_failure` → upsert the call with `outcome='failed'`.
4. Return 200 quickly. Text sending (M4) happens after the upsert, guarded by DB uniqueness (see M4).

**M2.7 Server tools (`src/app/api/tools/[tool]/route.ts`).**
- Check `x-bololine-tool-secret` and return 401 if it's wrong.
- Validate input with zod.
- Insert a `requests` row (`kind`: message / booking / order, `details` JSON, `urgent`, `status='new'`, `call_id` null for now). The post-call webhook later links it by `provider_conversation_id` if the tool payload includes the conversation id; verify what the platform sends.
- Return a short spoken-friendly confirmation string for the agent.
- Owner alert texts come in M3/M4, behind the allowlist.

**M2.8 Phone number.** After D6, the human buys a local Twilio number. In ElevenLabs: **Telephony / Phone numbers → Import number → From Twilio** (SID and auth token), then assign it to the Spice Garden agent. Insert the `phone_numbers` row. Set `DEMO_PHONE_NUMBER` in Vercel and redeploy. The site's CallButton automatically becomes a real `tel:` link with tap tracking.

**M2.9 Test plan (record results in `docs/M2_TEST_LOG.md`).**
- Call six times, once per language.
- Ask hours, a price and an unknown item.
- Place an order, ask for a human, hang up early.
- Check: answered within two rings, the AI disclosure, the demo disclosure, switching within two turns, no invented prices, a `calls` row within 30 s with summary and transcript, `requests` rows for tool calls.
- Replay a webhook with the same body: no duplicate row. Send a bad signature: 401.

**M2.10 "Hear it" audio.** Cut short clips (about 8–15 s, mp3 around 64 kbps) from real demo calls in each language, after native-speaker approval. Put them in `public/audio/` and list them in `src/components/home/samples.ts` (the optional timed `lines` give a synced transcript).

**M2 done when:** Spice Garden answers the Twilio number, switches into all six languages, and every call lands in `calls` through the verified webhook.

### Milestone 3: Multi-tenant, owner dashboard and admin (target Jan 3)

**New dependency:** `@supabase/ssr` (cookie-based auth for Next.js). Supabase Auth email magic link is free (built-in email is rate-limited; fine for a handful of owners).

**M3.1 Auth.**
- `src/lib/supabase/server.ts`: `createServerClient` with Next `cookies()`.
- `src/lib/supabase/client.ts`: browser client using the anon/publishable key, added as `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`. Those are safe to expose because RLS protects the data.
- `proxy.ts` refreshes the session for `/dashboard` and `/admin` paths only.
- Replace the `/login` placeholder with an email form → `signInWithOtp` → a "check your email" state.
- `src/app/auth/callback/route.ts` exchanges the code.
- In Supabase **Authentication → URL Configuration**: set Site URL and redirect URLs to the Vercel URL plus `http://localhost:3000`.
- Owners can't self-register: only emails on a `users` row (created by an admin) can sign in. Check in the callback, and sign out unknown users with a friendly message.

**M3.2 Roles and RLS** (the core of "an owner can only see their own business"). See §7 for the `users` table and policies. Policies are keyed on `auth.uid()`:
- owners → rows where `business_id = (select business_id from users where id = auth.uid())`
- `team_admin` → all rows

Write SQL tests: as owner A, `select` from calls returns only A's rows; insert into B's business fails. Run them against the local Postgres with a simulated `request.jwt.claims` (§8) **and** once against Supabase with two test owners.

**M3.3 Owner dashboard (`src/app/(dashboard)/dashboard/…`).** Use a separate route group with its own layout: NightRoot, a compact header, a business name and a sign-out button.
- **`/dashboard` (Calls):**
  - newest first, times in `America/Chicago`
  - each row shows the caller number, a language chip, duration, an outcome badge and a one-line English summary
  - tapping a row opens `/dashboard/calls/[id]` with the full transcript, using TranscriptBubble (each line tagged with its language)
  - paginate 25 per page
- **`/dashboard/inbox`:**
  - open requests grouped by kind, urgent first
  - buttons: **Done** (message), **Confirm** and **Decline** (booking/order)
  - Confirm and Decline update the status and, from M4 on, queue the caller text in their language
  - use server actions with the `onSubmit` + `startTransition` pattern
- **`/dashboard/business`:**
  - edit hours (7 weekdays, open and close times or closed), address, FAQs (add/remove pairs), catalog items (name, description, price in dollars → `price_cents`, category, active) and offered languages
  - on save: write the DB, then `voice.syncAgent(...)`; show "BoloLine will use this on the next call", or an error if the sync failed (keep the DB change and offer a retry)
- **`/dashboard/setup`:**
  - the forwarding how-to per carrier (AT&T, Verizon, T-Mobile, landline/VoIP), shown as code snippets with the BoloLine number filled in
  - a **Test forwarding** button that calls the owner's number from the BoloLine number through Twilio's Calls API with a short TwiML message, and records `forwarding_tested_at` when that call reaches the agent
  - **Placing calls costs money and reaches a person, so only allow it to numbers on `SMS_TEST_ALLOWLIST` until the human approves**
  - **Verify carrier forwarding codes against each carrier's current support page before shipping.** Conditional forwarding often uses GSM codes like `*61*number#` (no answer), `*67*number#` (busy) and `**004*number#` (all conditional), but they vary by carrier and plan.

**M3.4 Admin (`src/app/(dashboard)/admin/…`, `team_admin` only).**
- `/admin`: a table of all businesses with calls, requests and status.
- `/admin/businesses/new`:
  - create a business from a **type template** (`src/lib/agent/templates.ts`: default FAQs and catalog categories per type, the greeting style and which tool to use)
  - assign a phone number: pick an unassigned row, or enter one bought manually; **buying through the API needs the human's approval each time**
  - create the agent (`syncAgent`)
  - invite the owner by email: create the `users` row, then send the sign-in link. Implemented with `auth.admin.generateLink` (invite, fallback magic link) and our own `/auth/callback?token_hash=…` link verified with `verifyOtp` (see `src/lib/admin/invite.ts`; `inviteUserByEmail` returns hash tokens a server callback cannot read). Resend is optional: without it, the admin sees the link to copy and send.
- `/admin/businesses/[id]`: the same editors as the owner, plus status (setup / live / paused) and plan (founding / standard).
- `/admin/leads`: `waitlist_leads` with a status dropdown (new, contacted, demo_booked, signed, lost).

**M3.5 Owner alert texts (team phones only).**
- `src/lib/sms/` (see M4 for the full module) sends the owner alert when a tool inserts a request.
- Until texting registration is approved, **only** to numbers in `SMS_TEST_ALLOWLIST` (comma-separated E.164 list). Anything else is logged and skipped, with `sms_messages.status='blocked_allowlist'`.

**M3 done when:**
- an admin adds a business, assigns a number and agent, and edits its info
- an owner signs in and sees only their calls and inbox
- owner alerts reach team phones
- the RLS tests pass

### Milestone 4: Caller texts (target Jan 17)

**Human prerequisite:** D2 approved. Until then, everything ships behind `SMS_TEST_ALLOWLIST`, and **no real caller is ever texted**.

**M4.1 SMS module (`src/lib/sms/`).**
- `sendSms({ businessId, to, body, purpose, language, callId?, requestId? })`, in this order:
  1. normalize to E.164
  2. refuse if `sms_opt_outs` has the number
  3. refuse if not allowlisted, while `SMS_LIVE !== "true"`
  4. **insert the `sms_messages` row first**, with a unique constraint that enforces "at most one" (below); on a unique violation, return "already sent"
  5. call the Twilio Messages API, from the business's number (or its Messaging Service)
  6. update `provider_sid` and `status`
- Idempotency constraints (in the §7 migration):
  - `unique (call_id, purpose)` where purpose is in (`caller_followup`, `missed_call`): one follow-up per call, so retried webhooks can't double-send
  - `unique (request_id, purpose)` where purpose is in (`owner_alert`, `confirm`, `decline`)
- Retries: a daily Vercel Cron (the Hobby plan allows daily only) re-sends `status='failed'` rows less than 24 h old.

**M4.2 Templates (`src/lib/sms/templates.ts`).**
- Templates per purpose × six languages. Purposes: `caller_followup` per kind (message, booking, order), `missed_call`, `confirm`, `decline`, `owner_alert` (always English).
- Keep each under 160 GSM characters where possible. Non-Latin scripts use UCS-2, where a segment is 70 characters, so keep them short.
- Include the business name. Missed-call texts include today's hours and "reply or call back".
- Write the English versions; **native speakers must approve the other five** (add them to `docs/REVIEW_CHECKLIST.md`).
- Example in English: "Thanks for calling Spice Garden. We got your pickup order request and will confirm by text shortly. Reply STOP to opt out."

**M4.3 Decision logic** runs after the post-call upsert in `/api/webhooks/elevenlabs`:
- call finished with a request → `caller_followup` in the detected language, plus an `owner_alert` if it wasn't already sent by the tool
- caller hung up early, or `failed` → `missed_call` in the detected language (English if unknown)
- finished with no request → nothing (the spec only requires texts for requests and early hang-ups)
- Must happen within 1 minute of hang-up. Webhooks arrive within seconds, so send inline, not via cron.

**M4.4 Inbound SMS and STOP (`src/app/api/webhooks/twilio/sms/route.ts`).**
- Validate `X-Twilio-Signature` (HMAC-SHA1 of the full URL plus sorted POST params, keyed with `TWILIO_AUTH_TOKEN`). Use the `twilio` package's `validateRequest`, or a few lines of crypto. Return 403 if invalid.
- `STOP`, `STOPALL`, `UNSUBSCRIBE`, `CANCEL`, `END`, `QUIT` → upsert `sms_opt_outs`. `START` / `UNSTOP` → delete it.
- Twilio also blocks opted-out numbers by default (error 21610); handle that error as "opted out" too.
- Other replies → store as an inbound `sms_messages` row and create a `requests` message for the owner ("caller replied by text").

**M4.5 Go-live switch.** After approval, the human sets `SMS_LIVE=true`. Document this in the README.

**M4 done when:** in allowlist mode, each scenario sends exactly one text in the right language; STOP blocks; replaying a webhook sends nothing; then, after approval, it works for real callers.

### Milestone 5: Monthly reports and pitch numbers (target Jan 31)

- **`src/lib/reports/stats.ts`:** `monthlyStats(businessId, monthStartChicago)` returns:
  - **calls answered:** outcome is not `failed`/`hung_up`, or define it with the team
  - **after-hours calls:** `started_at` outside that day's `business_knowledge.hours` in America/Chicago
  - **missed calls texted back:** `sms_messages.purpose='missed_call'` with status `sent`/`delivered`
  - **bookings and orders taken:** `requests` by kind
  - **top questions:** use the post-call data collection field `top_question` if configured; otherwise group the English summaries by keyword (hours, price, menu, booking, location). Keep it simple.
- **Page `/dashboard/reports/[month]`:** a stats card grid in the design system plus a month picker.
- **PDF:** render a print-specific HTML page and convert it on the server.
  - Option A: `@react-pdf/renderer` (pure JS, works on Vercel).
  - Option B: headless Chromium via `@sparticuz/chromium` + `puppeteer-core` (heavier; check the Vercel function size limit).
  - Prefer A.
  - Upload to Supabase Storage (bucket `reports`, private), save `monthly_reports.pdf_url`, and serve through a signed URL.
- **Monthly cron** (`0 15 1 * *` UTC, 9–10 AM Chicago): generate every live business's report, then email the PDF link (Resend) and/or text a short summary (via `sendSms`, allowlist rules apply). Set `sent_at`.
- **Admin totals `/admin/pitch`:** across all businesses, calls answered, missed calls texted back, requests by kind, waitlist leads, page views and demo taps (from `marketing_stats_total`). Add a "copy as text" button for the slides.

**M5 done when:** the report page and PDF show the five stats for the demo business, the cron run produces `monthly_reports` rows, and the admin pitch page shows the totals.

### Milestone 6: Booth-ready (target Feb 15, then code freeze)

- **Load test:** 4–5 people call the demo number at once. Check the ElevenLabs plan's concurrency limit first; if it's too low, ask the human about upgrading for February only.
- **Minutes budget:** estimate booth calls (say 60 calls × 1.5 min = 90 min) and make sure the plan covers February.
- **Backup demo:** screen-record a full Hindi call and a Spanish call with audio, showing the dashboard and the owner text arriving. Keep it offline on two devices.
- **Booth kit:** the demo number printed big, a QR code to the site, and the live `/admin/pitch` numbers.
- **Final checks:** every acceptance box in §2 ticked by a person, Lighthouse re-run, README walk-through by a teammate in under 30 min.
- **Freeze:** tag a release (`git tag booth-2027-02-15`). From then on, only fixes for actual breakages.

---

## 6. Calendar and effort

Today is Dec 19. Estimates are for focused agent build time; the human-side waits are the real bottleneck.

| Dates | Build | Human, in parallel |
|---|---|---|
| Dec 19–21 | M2.0 language spike, M2.1 migration, M2.2 adapter, M2.3 prompt | D1, D2 (**start texting registration**), D3; create the ElevenLabs account; native-speaker review of the site |
| Dec 22–27 | M2.4–M2.10 | Buy the number (D6); test calls in six languages |
| Dec 28–Jan 3 | M3 (the biggest chunk, about 4–6 days) | Two test owner emails; review the dashboard on phones |
| Jan 4–17 | M4 (about 2–3 days of build, then waiting on approval) | Texting registration follow-ups; approve the SMS templates in five languages |
| Jan 18–31 | M5 (about 2 days), buffer | Pick the report format; first real business setups |
| Feb 1–15 | M6 (about 1–2 days), buffer, freeze Feb 15 | Booth rehearsal; load test with friends |

**Total remaining build: roughly 2–3 weeks of agent work.** Sign the first businesses in January, using the demo line and the live site.

---

## 7. Data model (migration for M2.1)

Draft SQL. Review it, adapt it, and test locally before applying. Times are stored UTC (`timestamptz`) and shown in America/Chicago. Every table except `waitlist_leads` and `analytics_events` has `business_id`. RLS is on everywhere.

```sql
-- supabase/migrations/20261220000001_core.sql  (draft)

create table public.businesses (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  type text not null check (type in ('restaurant','salon','auto_shop','tutoring','other')),
  address text,
  timezone text not null default 'America/Chicago',
  primary_language text not null default 'hi' check (primary_language in ('en','hi','ur','es','vi','zh')),
  offered_languages text[] not null default '{en,hi,ur,es,vi,zh}',
  plan text not null default 'founding' check (plan in ('founding','standard')),
  status text not null default 'setup' check (status in ('setup','live','paused')),
  is_demo boolean not null default false,
  created_at timestamptz not null default now()
);

-- Profiles linked to Supabase Auth users (the spec's "users" table).
create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique,
  phone text,
  role text not null check (role in ('owner','team_admin')),
  business_id uuid references public.businesses(id) on delete set null,
  created_at timestamptz not null default now(),
  check ((role = 'owner') = (business_id is not null))
);

create table public.phone_numbers (
  id uuid primary key default gen_random_uuid(),
  business_id uuid references public.businesses(id) on delete set null,
  e164_number text not null unique check (e164_number ~ '^\+1[0-9]{10}$'),
  provider text not null default 'twilio',
  provider_sid text,
  voice_agent_id text,
  owner_forwarding_number text,
  forwarding_tested_at timestamptz
);

create table public.business_knowledge (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null unique references public.businesses(id) on delete cascade,
  hours jsonb not null default '{}',   -- {"mon":[["11:00","22:00"]], "tue":[], ...}
  faqs jsonb not null default '[]',    -- [{"q":"Is there parking?","a":"Yes, free lot in front."}]
  notes text,
  updated_at timestamptz not null default now()
);

create table public.catalog_items (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  name text not null,
  description text,
  price_cents integer check (price_cents is null or price_cents >= 0),
  category text,
  active boolean not null default true
);

create table public.calls (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  provider_conversation_id text not null unique,          -- idempotency key
  caller_number text,
  started_at timestamptz,
  duration_seconds integer,
  language text check (language is null or language in ('en','hi','ur','es','vi','zh')),
  outcome text not null check (outcome in ('answered','message','booking','order','hung_up','failed')),
  summary_en text,
  transcript jsonb,
  cost_cents integer,
  created_at timestamptz not null default now()
);
create index on public.calls (business_id, started_at desc);

create table public.requests (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  call_id uuid references public.calls(id) on delete set null,
  provider_conversation_id text,                           -- to link tool calls to the call row later
  kind text not null check (kind in ('message','booking','order')),
  caller_name text,
  callback_number text,
  language text,
  details jsonb not null default '{}',
  urgent boolean not null default false,
  status text not null default 'new' check (status in ('new','confirmed','declined','done')),
  created_at timestamptz not null default now()
);
create index on public.requests (business_id, status, created_at desc);

create table public.sms_messages (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  call_id uuid references public.calls(id) on delete set null,
  request_id uuid references public.requests(id) on delete set null,
  to_number text not null,
  direction text not null check (direction in ('outbound','inbound')),
  purpose text check (purpose in ('caller_followup','missed_call','owner_alert','confirm','decline','reply')),
  language text,
  body text not null,
  provider_sid text,
  status text not null default 'queued',  -- queued|sent|delivered|failed|blocked_optout|blocked_allowlist|received
  created_at timestamptz not null default now()
);
-- "At most one follow-up per call" and "a retried webhook never sends a duplicate text":
create unique index sms_one_per_call on public.sms_messages (call_id, purpose)
  where call_id is not null and purpose in ('caller_followup','missed_call');
create unique index sms_one_per_request on public.sms_messages (request_id, purpose)
  where request_id is not null and purpose in ('owner_alert','confirm','decline');

create table public.sms_opt_outs (
  phone_number text primary key,
  opted_out_at timestamptz not null default now()
);

create table public.monthly_reports (
  id uuid primary key default gen_random_uuid(),
  business_id uuid not null references public.businesses(id) on delete cascade,
  month date not null,               -- first day of month (Chicago)
  stats jsonb not null,
  pdf_url text,
  sent_at timestamptz,
  unique (business_id, month)
);

-- RLS -----------------------------------------------------------------------
alter table public.businesses enable row level security;
alter table public.users enable row level security;
alter table public.phone_numbers enable row level security;
alter table public.business_knowledge enable row level security;
alter table public.catalog_items enable row level security;
alter table public.calls enable row level security;
alter table public.requests enable row level security;
alter table public.sms_messages enable row level security;
alter table public.sms_opt_outs enable row level security;   -- server only, no policies
alter table public.monthly_reports enable row level security;

create or replace function public.is_team_admin() returns boolean
  language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.users where id = auth.uid() and role = 'team_admin')
$$;
create or replace function public.my_business_id() returns uuid
  language sql stable security definer set search_path = public as $$
  select business_id from public.users where id = auth.uid()
$$;

create policy "own profile" on public.users for select using (id = auth.uid() or public.is_team_admin());
create policy "own business" on public.businesses for select using (id = public.my_business_id() or public.is_team_admin());
-- Repeat for each business-scoped table (select; plus update where owners may edit):
--   using (business_id = public.my_business_id() or public.is_team_admin())
-- Owners: select on calls, requests, sms_messages, monthly_reports, phone_numbers;
--         select+update on business_knowledge, catalog_items (+ insert/delete on catalog_items), requests.status.
-- Admins: all. Webhooks/tools/cron use the service-role key (bypasses RLS).
```

---

## 8. How to test locally without Supabase's CLI or Docker

This is how M1 was tested in a container with no Docker:
1. `apt-get install -y postgresql`, start it, and create a database `bololine`.
2. Create the Supabase-style roles: `anon`, `authenticated`, `service_role` (with `bypassrls`), and an `authenticator` login granted those roles. Grant usage on `public`, with default privileges on tables and sequences.
3. Apply the migrations with `psql -v ON_ERROR_STOP=1 -f <file>`. **Apply each one twice** to prove it's re-runnable (use `if not exists` / `create or replace`).
4. Download the **PostgREST** static binary (GitHub releases). Config: `db-uri` (authenticator), `db-schemas=public`, `db-anon-role=anon`, a `jwt-secret`, `server-port=3001`.
5. Run a tiny Node proxy that strips `/rest/v1` and forwards to `:3001`, because supabase-js calls `<url>/rest/v1/...`.
6. Mint a JWT `{ role: "service_role", exp }`, signed HS256 with the same secret. Put it in `.env.local` as `SUPABASE_SERVICE_ROLE_KEY`, with `SUPABASE_URL=http://127.0.0.1:54321`.
7. **For RLS tests:** connect as `authenticated` and run `select set_config('request.jwt.claims', '{"sub":"<uuid>","role":"authenticated"}', true);`. `auth.uid()` needs a stub: `create schema auth; create function auth.uid() returns uuid language sql stable as $$ select (current_setting('request.jwt.claims', true)::json->>'sub')::uuid $$;` plus an `auth.users(id uuid primary key)` table.
8. **For auth flows (M3):** use a real Supabase project, or the Supabase CLI if Docker is available. Don't fake magic links.
9. **Browser tests:** Playwright and Chromium are often preinstalled in agent sandboxes (`require('playwright')`). Test on iPhone SE, iPhone 13 and Pixel 7, at 320px and 1440px, with reduced motion and without JavaScript.
10. **Lighthouse:** `npx lighthouse@12 <url> --only-categories=performance,accessibility --chrome-flags="--headless=new --no-sandbox"`. Take the median of 3 on a quiet machine, against `next build && next start`, never `next dev`.

---

## 9. Environment variables (complete list)

| Variable | Milestone | Secret? | Purpose |
|---|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | 1 | no | Canonical URL (sitemap, auth redirects) |
| `TEAM_EMAIL` | 1 | no | Shared team inbox shown on the site |
| `DEMO_PHONE_NUMBER` | 1→2 | no | Demo line; empty shows the "opening soon" placeholder |
| `SUPABASE_URL` | 1 | no | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | 1 | **yes** | Server-only DB access |
| `IP_HASH_SALT` | 1 | yes | Waitlist rate-limit hashing |
| `CRON_SECRET` | 1 | yes | Vercel Cron auth |
| `RESEND_API_KEY`, `TEAM_NOTIFY_EMAIL`, `NOTIFY_FROM_EMAIL` | 1 (optional) | key: yes | Team alert emails |
| `ELEVENLABS_API_KEYS` (or `ELEVENLABS_API_KEY`), `ELEVENLABS_AGENT_KEY`, `ELEVENLABS_VOICE_IDS` | 2 | keys: **yes** | Voice platform API keys (`label:key` list), the key label that owns the agents, optional per-language voices |
| `ELEVENLABS_WEBHOOK_SECRET` | 2 | **yes** | Post-call webhook HMAC |
| `TOOL_WEBHOOK_SECRET` | 2 | **yes** | Server tool auth header |
| `TOOL_BASE_URL` | 2 | no | Public base URL for the server tools (default `https://bololine.vercel.app`) |
| Agent id | 2 | no | Saved on `phone_numbers.voice_agent_id` (with `voice_agent_key_label`) by `npm run sync:agent`; no env var needed |
| `VOICE_PLATFORM` | 2 | no | `elevenlabs` (default) / `retell` / `vapi` |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` | 2 | token: **yes** | Numbers, SMS, webhook validation |
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | 3 | no (RLS protects) | Browser auth client |
| `SMS_TEST_ALLOWLIST` | 3 | no | Comma-separated team phones allowed before approval |
| `SMS_LIVE` | 4 | no | `true` only after the human confirms texting approval |

---

## 10. Suggested swarm breakdown (if you parallelize)

What we learned from the website swarm:
- Give each agent its own git worktree and branch, with **explicit file ownership**.
- One orchestrator merges, runs lint, build and tests after each merge, and is the only one who pushes.
- **Usage limits hit four times with four agents running in parallel.** Keep waves at 2–3 agents, and make agents commit early so a cut-off loses nothing.
- Measure performance only when no other agent is building.

| Wave | Agents (parallel) | Owns |
|---|---|---|
| A (M2) | **Schema** (M2.1 + §7 + local test harness) · **Voice** (M2.2, M2.3, M2.5 + unit tests) | `supabase/**`, `scripts/db/**` · `src/lib/voice/**`, `src/lib/agent/**`, `scripts/sync-agent.ts` |
| B (M2) | **Webhooks** (M2.6, M2.7 + replay/signature tests) · **Seed+QA** (M2.4, M2.9 checklist, M2.0 write-up) | `src/app/api/webhooks/**`, `src/app/api/tools/**` · `supabase/seed/**`, `docs/M2_*.md` |
| C (M3) | **Auth+RLS** (M3.1, M3.2, `proxy.ts`, RLS tests) · **Dashboard UI** (M3.3) · **Admin UI** (M3.4) | `src/lib/supabase/**`, `proxy.ts`, `src/app/auth/**`, `src/app/(marketing)/login/**` · `src/app/(dashboard)/dashboard/**`, `src/components/dashboard/**` · `src/app/(dashboard)/admin/**`, `src/components/admin/**` |
| D (M4) | **SMS core** (M4.1, M4.3, M4.4) · **Templates** (M4.2 + native-review list) | `src/lib/sms/**`, `src/app/api/webhooks/twilio/**` · `src/lib/sms/templates.ts`, `docs/REVIEW_CHECKLIST.md` |
| E (M5) | **Reports** (stats + PDF + cron) · **Pitch admin** | `src/lib/reports/**`, `src/app/(dashboard)/dashboard/reports/**`, `src/app/api/cron/reports/**` · `src/app/(dashboard)/admin/pitch/**` |
| F (M6) | **QA** (read-only: acceptance criteria, Lighthouse, devices) · **Spec/copy check** (read-only) | none; reports only |

Shared files (`src/lib/site.ts`, `options.ts`, `industries.ts`, `package.json`, `vercel.json`, `.env.example`, the root layout and the design system) belong to the **orchestrator** only. Agents request changes in their reports.

---

## 11. Risks (from `BUILD_PLAN.md`, updated)

| Risk | Status | Mitigation |
|---|---|---|
| R1 Texting registration takes 1–2+ weeks; M4 depends on it | **Open, urgent** | Human submits this week (D2); build M4 behind the allowlist meanwhile |
| R2 Urdu quality/support on ElevenLabs | Open | M2.0 spike first; the adapter allows Retell or Vapi |
| R3 Free tiers (Supabase pause, Hobby non-commercial, daily-only crons) | Pause solved (keep-alive cron); the rest open | Pro plans when paying customers arrive (ask) |
| R4 Concurrency and minutes at the booth | Open | Check limits in M6; budget the February plan |
| R5 "Two rings" only counts once forwarded | Handled in copy | Set the shortest forwarding delay per carrier |
| R6 Texting rules (one per call, STOP, no marketing) | Designed into the §7 constraints and M4 | Adult reviews before going live |
| R7 Call transcripts and AI disclosure | Designed into the prompt | The privacy draft already mentions transcripts |
| R8 Usage limits during agent swarms | Seen 4× | Small waves, early commits, resume rather than restart |

---

## 12. Keep voice and phone costs near zero

The team has a tiny budget. Use **one** adult-owned ElevenLabs account; don't rotate multiple free accounts (§3). Spend live call minutes only where nothing else can test the behaviour:

- **Build without minutes:** prompt rules (snapshot tests), server tools, webhooks (replay saved sample payloads with valid and invalid HMAC signatures), SMS logic, dashboard and reports. Capture one or two real post-call payloads early, save them **with personal data removed** under `test/fixtures/`, and test against those.
- **Free tier (15 min):** only the M2.0 language spike, about 2 minutes per language in the browser test widget.
- **Starter ($6/mo, ask the human first):** only for the weeks of live call testing (around Dec 22 – Jan 10), then again for booth prep. Pausing or cancelling between those is allowed.
- **February:** budget Creator ($22) for booth month if the minute estimate in M6 needs it (ask first).
- **Free credits the legitimate way:** suggest the human apply for ElevenLabs' startup or grant programs (if currently offered). Vapi gives a one-time $10 starter credit on a single account if the language spike favours it.
- **Twilio:** one local number (about $1.15/mo) for the demo in M2. Buy more numbers only when a business signs.

---

## 13. Kickoff message for the next agent

Paste this as the first message to a new Claude Code session (or a swarm orchestrator) on this repo:

> You're taking over BoloLine, a student team's AI phone receptionist. Milestone 1 (the website at https://bololine.vercel.app, with the waitlist saving to Supabase) is done and verified. Read `CLAUDE.md`, then all of `docs/HANDOFF.md`, `AGENTS.md` and `docs/DESIGN_SYSTEM.md` before writing code. Follow the ground rules in HANDOFF §0 exactly. Above all: ask me before anything that costs money or contacts a real person, never commit secrets (the repo is public), and stop at the end of each milestone to show it working. Start with Milestone 2. First tell me which human decisions in HANDOFF §3 you need from me now, then do task M2.0 (the language spike) once I confirm the ElevenLabs account exists, and M2.1–M2.3 (core schema, voice adapter, prompt builder, all testable without any paid account). If you split work across agents, use HANDOFF §10 (waves of 2–3, file ownership, one orchestrator who merges and pushes).
