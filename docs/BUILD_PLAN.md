# BoloLine build plan

Written Dec 17, 2026, from the BoloLine build spec. This covers how we'll build it, what in the spec is risky or unclear, and what the team has to decide. Dates are the spec's milestone dates.

## 1. Where things stand

| Milestone | Target | Status |
|---|---|---|
| 1. Website live | Dec 20 | **Deployed Dec 19** at bololine-b4vt.vercel.app: all pages live, mobile Lighthouse 93–97, accessibility 100. **Still needed:** Supabase plus `SUPABASE_*`, `IP_HASH_SALT`, `CRON_SECRET` and `NEXT_PUBLIC_SITE_URL` in Vercel (`docs/DEPLOY.md`). Until then the live waitlist refuses sign-ups. |
| 2. Demo agent on a real number | Dec 27 | Not started. Needs a paid Twilio number and an ElevenLabs account, so we ask first. |
| 3. Multi-tenant + dashboard | Jan 3 | Not started |
| 4. Caller texts | Jan 17 | Blocked on A2P 10DLC registration, **which has to start this week** (see risk R1) |
| 5. Reports + pitch numbers | Jan 31 | Not started |
| 6. Booth-ready, code freeze | Feb 15 | Not started |

## 2. Architecture (one app)

```
Caller ──► Owner's line ──(no answer/busy forward)──► Twilio number
                                                         │ (imported into ElevenLabs)
                                                         ▼
                                     ElevenLabs Agent (one per business)
                                     • prompt built from DB business info
                                     • language detection: en/hi/ur/es/vi/zh
                                     • server tools ──► /api/tools/{take_message,request_booking,request_order}
                                     • post-call webhook ──► /api/webhooks/elevenlabs (HMAC-verified)
                                                         │
Next.js on Vercel (site + dashboard + webhooks) ◄────────┘
   │  Supabase Postgres (RLS per business_id)  •  Supabase Auth (email magic link)
   │  Twilio Messaging (texts, STOP handling)  •  Vercel Cron (monthly reports)
```

Code layout:

- `src/app/(marketing)`: public site (Milestone 1, done)
- `src/app/(dashboard)`: owner and admin dashboard (Milestone 3)
- `src/app/api/webhooks/*` and `src/app/api/tools/*`: ElevenLabs and Twilio endpoints (Milestone 2–4)
- `src/lib/voice/`: **the voice-platform adapter**. It is the only place that talks to ElevenLabs, with an interface like `syncAgent(business)`, `verifyWebhook(req)` and `parsePostCall(body)`, so Retell or Vapi can replace it.
- `src/lib/sms/`: Twilio texts, behind one `sendSms()` that enforces opt-outs and "one follow-up per call"
- `supabase/migrations/`: SQL, one file per milestone

## 3. Milestone breakdown

### M1: Website (done locally)
- All pages from the spec: `/`, `/how-it-works`, `/pricing`, `/restaurants`, `/salons`, `/auto-shops`, `/tutoring`, `/faq`, `/about`, `/get-started`, `/privacy`, `/terms`, `/login`
- Waitlist form saves to `waitlist_leads`, emails the team and shows a thank-you. Spam checks: a hidden honeypot field, a minimum time to fill, and a rate limit per hashed IP.
- The demo number comes from the `DEMO_PHONE_NUMBER` env var. Until it's set, a placeholder button leads to the waitlist.
- Tracking: page views, demo-number taps and sign-ups go to `analytics_events`, with no cookies. The `marketing_stats_total` view gives the pitch numbers.
- Measured on mobile Lighthouse: performance 97–99, accessibility 100.
- **Human to-dos:** create the Supabase project and run the migration, deploy to Vercel, set the team email, have native speakers check the 5 non-English taglines (`src/lib/options.ts`) and the sample-call lines (`src/lib/industries.ts`), and fill in the About page team list.

### M2: Demo agent "Spice Garden" (by Dec 27)
1. **Day 1 spike, before any building:** on the ElevenLabs free plan, test all six languages with the language-detection tool. Urdu is the one to check first (risk R2).
2. Ask the human, then buy one Twilio local number (Sugar Land 281/832 or Houston 713/346). Import it into ElevenLabs.
3. Migration 002: the full data model (`businesses`, `phone_numbers`, `business_knowledge`, `catalog_items`, `calls`, `requests`, plus the SMS tables).
4. Seed Spice Garden's menu, hours and FAQs. Build the prompt from them, including the AI disclosure, the "BoloLine demo" line, "never invent prices" and "keep it short".
5. `/api/webhooks/elevenlabs`: verify the HMAC, upsert on `provider_conversation_id` (so retries are idempotent) and save transcript, summary, language and outcome.
6. Test calls in each language, with timing. Cut audio clips for the "Hear it" section.

### M3: Multi-tenant and dashboard (by Jan 3)
- Supabase Auth with email magic link. Phone-code sign-in is deferred, because it needs Twilio SMS and A2P registration.
- RLS: owners see only their own `business_id`. `team_admin` sees everything. Tests check that owner A can't read owner B's rows.
- Admin: add a business, assign a number, create an agent from a type template, and edit knowledge.
- Owner: a calls list with transcripts, an inbox (mark done, confirm, decline) and a business-info editor. Saving calls `syncAgent()`.
- Server tools `take_message`, `request_booking` and `request_order` write `requests` rows. Owner alerts go **only to team phones** until A2P is approved.
- Carrier forwarding how-to (AT&T, Verizon, T-Mobile and landlines) and a "test forwarding" button that places a test call.

### M4: Caller texts (by Jan 17)
- Post-call decision: a follow-up text if a request was taken, or a missed-call text if the caller hung up early or the call failed. Language comes from the detected language, with English as the fallback.
- Message templates in six languages, checked by native speakers.
- Twilio inbound webhook handles STOP, START and HELP and writes `sms_opt_outs`.
- Guarantees: a unique constraint on `(call_id, purpose)` for caller texts means at most one follow-up per call, even when a webhook is retried.
- Texts go to real callers only after A2P approval. Until then, a code allowlist (`SMS_TEST_ALLOWLIST`) holds team phones only.

### M5: Reports (by Jan 31)
- Monthly stats query: calls answered, after-hours calls (per the business's hours), missed calls texted back, requests and top questions.
- Report page plus a PDF (HTML to PDF on the server; check the Vercel function size limit, or use `@react-pdf/renderer` as a fallback).
- Vercel Cron on the 1st of each month. Admin totals across all businesses for the pitch.

### M6: Booth-ready (by Feb 15)
- Load test: 4–5 calls at once (check plan concurrency limits, R4).
- A recorded backup demo video and audio for when there's no signal.
- Freeze the code, then only fix bugs.

## 4. Risks and gaps found in the spec

| # | Risk | Why it matters | Plan |
|---|---|---|---|
| **R1** | **A2P 10DLC registration time** | Brand and campaign review can take 1–2+ weeks, and rejections restart the clock. M4 (Jan 17) depends on it, and owner alerts to non-team phones in M3 do too. | **Decide this week** between sole proprietor, standard brand or toll-free verification, and which adult registers. Submit by ~Dec 23. Use email for team alerts in the meantime (the website already does this). |
| **R2** | **Urdu (and voice quality) on ElevenLabs** | Urdu may not be supported, or not with a natural voice, in ElevenLabs Agents' real-time models. Always check the current language list before relying on it. | Test on day 1 of M2. Fallbacks: Retell or Vapi through the adapter, or (team's call) answer Urdu speakers in Hindi-style Hindustani, since spoken Hindi and Urdu are close. |
| R3 | Free tiers pause or limit things | Supabase free projects **pause after ~7 days without activity**, which could happen right before the booth. Vercel Hobby crons run **once a day at most**. Vercel Hobby is for **non-commercial use**, and we'll be charging $99/month. | Add a daily keep-alive cron. Move to Vercel Pro ($20/month) once the first business pays. Use daily retries for failed texts instead of minute-by-minute. Ask the human first. |
| R4 | Concurrency and minutes at the booth | Judges calling at the same time can hit the plan's concurrent-call limit, and the Starter plan's 75 minutes run out fast in testing. | Check the plan's concurrency limit before Feb. Budget for Creator ($22/month) from mid-January. Ask the human first. |
| R5 | "Answers within two rings" with call forwarding | Conditional forwarding on the owner's line usually rings 4–6 times before it forwards. The two-ring promise holds only from when the call reaches BoloLine. | Set the forwarding delay as short as the carrier allows. Word the site and pitch carefully (it already says "within two rings" for BoloLine itself). |
| R6 | Texting people who called | Texts to callers are business texts. Rules: one text per call, STOP honored, no marketing. | Already in the plan. Have the adult account owner review it. |
| R7 | Call recording and AI disclosure | The agent stores transcripts. Texas allows one-party consent, but callers can be anywhere. | In M2 the agent will say early that it’s an AI and that the call is transcribed. The privacy draft already says transcripts are kept. |
| R8 | Spec gaps | Founding rate vs. standard price after the first five; the waitlist "text or email the team" (texts blocked by R1); `users` table vs. Supabase `auth.users`. | Email for now. `users` becomes a `profiles` table keyed to `auth.users`. Pricing question below. |
| R9 | Timeline | M1 is due 3 days after the spec. M2 is over Christmas week and depends on accounts that need an adult. | Get accounts ready by Dec 21. |

## 5. Decisions needed from the team

1. **Which adult owns** the Twilio, ElevenLabs, Supabase, Vercel and texting-registration accounts? (from the spec)
2. **Hindi or Spanish** as the demo agent's first non-English language at the booth? (from the spec)
3. **Domain name** for the site? (from the spec)
4. **Texting registration type:** sole proprietor, standard brand (needs an EIN) or toll-free number? This is time-critical (R1).
5. **Pricing:** is $199 + $99/month itself the founding rate, and if so, what's the standard price after the first five? The site currently shows $199 + $99/month as the founding rate, month-to-month.
6. **Team email address** for the site and for waitlist alerts.
7. **About page:** which names and photos go up.
8. **Native speakers** for Hindi, Urdu, Spanish, Vietnamese and Mandarin to check the site's lines now, and the agent later.

## 6. Spend to approve (nothing bought yet)

| Item | Cost | When |
|---|---|---|
| Twilio local number | ~$1.15/month plus usage | M2 |
| ElevenLabs Starter, then Creator | $6, then $22/month | M2, then mid-Jan |
| A2P 10DLC brand and campaign fees | a few dollars once plus ~$2–10/month (check Twilio's current fees) | This week |
| Vercel Pro | $20/month | When the first business pays |
| Domain | ~$10–20/year | When picked |

Prices change; check the provider pages before buying.
