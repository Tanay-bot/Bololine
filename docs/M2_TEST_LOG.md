# M2 test log (task M2.9)

**Last updated:** 2026-12-20.
**Status:** automated checks pass. **No live call has been made yet**: there is no Twilio number (M2.8) and no ElevenLabs agent has been synced. Every live item below is pending until a person runs it.

This file records what was checked, how, and what is still open for Milestone 2. It is the M2.9 test plan from `docs/HANDOFF.md`.

## 1. Automated checks (run 2026-12-20)

| Command | Result | What it covers |
|---|---|---|
| `bash scripts/db/local-test.sh` | **56 passed, 0 failed** (PostgreSQL 17.12, throw-away local database) | Both migrations apply, core migration is re-runnable, 10 tables with RLS on, anon blocked, `sms_opt_outs` server-only, owner isolation (A and B), `team_admin` access, owner edit limits, constraints, and the Spice Garden seed (9 checks) |
| `npx vitest run` | **5 files, 112 tests passed** (`test/voice/keys.test.ts` 20, `test/voice/elevenlabs.test.ts` 31, `test/agent/prompt.test.ts` 22, `test/webhooks/elevenlabs-webhook.test.ts` 21, `test/tools/server-tools.test.ts` 18) | Key rotation and failover, agent payload and sync flow, webhook signatures, post-call normalization, prompt rules and snapshot, post-call webhook saving/replay, server tool auth/validation/saving |
| `npm run lint`, `npx next build`, `npx tsc --noEmit` | Passed | Lint, production build (both new API routes appear as dynamic) and TypeScript |

### 1.1 Database checks (`scripts/db/local-test.sh` → `scripts/db/run-tests.cjs`)

- **Migrations:** `20261217000001_marketing.sql` then `20261220000001_core.sql` apply cleanly; the core migration applies a second time.
- **Schema:** all 10 core tables exist; RLS is on for every one; `anon` has no privileges; `sms_opt_outs` is locked for signed-in users; helper functions are blocked for `anon`.
- **RLS:** owner A sees only business A's rows (and cannot read owner B's rows by id); owner B sees only business B's rows; `team_admin` sees all; owner A can edit their own business, knowledge, catalog and request status, and cannot change or insert for business B; `team_admin` can write; `service_role` bypasses RLS.
- **Constraints:** duplicate `calls.provider_conversation_id` rejected; one `caller_followup` and one `missed_call` per call; one `owner_alert` and one `confirm` per request; invalid enum values, bad phone format, bad JSON types and role/business mismatches rejected; deleting a business cascades to its owner profile.
- **Spice Garden seed (`supabase/seed/spice_garden.sql`):** business fields (name, type, address, timezone, `primary_language` = `es`, all six offered languages, `is_demo`, plan, status `setup`); exactly one business added; hours for all 7 weekdays (11:00–22:00), 3 FAQs and pickup-only notes; 16 menu items with categories Starters 3 / Mains 6 / Breads 3 / Sides 2 / Drinks 2; spot prices Butter Chicken $14.99, Garlic Naan $3.49, Chicken Biryani $13.99, Masala Chai $2.49; a second seed run adds no duplicate rows and keeps a changed `status` (`live`).

### 1.2 Voice adapter and prompt tests (`test/voice/`, `test/agent/`)

- **`test/voice/keys.test.ts` (20 tests):** key parsing with `label:key` and `<>`/quote cleanup, bare keys, single `ELEVENLABS_API_KEY`, redaction, round-robin rotation, failover and 60 s rest on 401/402/403/429, fallthrough when all keys rest, no failover on 500, pinned key behavior, and no key material in logs or errors.
- **`test/voice/elevenlabs.test.ts` (31 tests):**
  - `syncAgent`: agent body (name, first message, English start, language detection tool, per-language voices, system prompt, data collection fields, three webhook tools with `business_id` constant, `conversation_id` and `caller_id` dynamic variables, and the `x-bololine-tool-secret` header); create/update pinned to the owning key (`ELEVENLABS_AGENT_KEY` or stored label); no cross-account failover for agent writes; webhook list lookup and single write with the webhook override; missing webhook warning; `ELEVENLABS_VOICE_IDS` overrides; missing config fails before any network call.
  - `verifyWebhook`: correct signature accepted; wrong signature, tampered body, timestamp older than 30 minutes (29 minutes accepted), missing header, malformed headers, missing secret and non-JSON body rejected.
  - `parsePostCall`: region code normalization; `post_call_transcription` (caller number, called number, name, start time, duration, language, outcome, summary, transcript, urgent); data collection matched by field id or name; safe fallbacks when metadata is missing; `call_initiation_failure` (reason, and caller/called numbers for Twilio and SIP metadata); other events ignored; invalid payloads throw.
- **`test/agent/prompt.test.ts` (22 tests):** snapshot of the Spice Garden prompt; AI disclosure; BoloLine demo line (and its absence for a real business); address, timezone, seven weekday hours, all FAQs, notes, vegetarian/halal; every menu item and price with "never invent prices"; inactive items left out; English greeting with Spanish offer; unknown facts and urgent/human rules; tool routing per business type (restaurant → order, salon/tutoring/auto → booking, other → message only); hours and catalog edge cases.

### 1.3 API route tests (Wave B)

The post-call webhook (M2.6) and server tools (M2.7) are verified by unit tests in `test/webhooks/elevenlabs-webhook.test.ts` (21 tests) and `test/tools/server-tools.test.ts` (18 tests), with an in-memory fake Supabase (`test/helpers/fake-supabase.ts`) and real HMAC-signed requests (no network).

- **Post-call webhook:** a bad signature, tampered body, stale timestamp (31 min), missing header or missing secret returns 401 and makes no database call; a signed non-JSON body or invalid payload returns 400; other event types return 200 and touch nothing. A valid `post_call_transcription` saves the `calls` row (business resolved by agent id, falling back to the called number), links the call's `requests` rows by `provider_conversation_id`, fills a missing `callback_number` from caller ID and a missing `language` from the call's detected language, without overwriting values the caller gave, and lets saved requests decide the outcome (order > booking > message). Replaying the same body keeps one `calls` row and one link. `call_initiation_failure` saves `outcome='failed'` with the caller number from the Twilio metadata and never overwrites an existing call row. Unknown agents return 200 `ignored: "unknown_agent"`; database errors return 500 and a missing Supabase config returns 503.
- **Server tools:** the `x-bololine-tool-secret` header is checked in constant time before anything else (missing or wrong → 401 with no database call; secret not configured → 503); unknown tool names → 404; invalid JSON or fields → 400 with no insert; valid calls insert one `requests` row (kind, details, urgent, `status='new'`, `call_id` null) and return the spoken confirmation. Callback number uses the caller's stated number first (US numbers normalized to `+1` E.164), else `caller_id` from ElevenLabs; language codes are normalized and unknown ones stored as null. An unknown business (foreign key error) → 422; other database errors → 500 with a generic line; no response or log contains the secret.

## 2. Live-call checklist (M2.9) — PENDING

All rows are **pending**: no phone number exists yet (M2.8). Do not tick a row until a person has heard the call and seen the database rows.

### 2.1 Call scenarios

| Date | Language | Scenario | Result | Tester | Notes |
|---|---|---|---|---|---|
| | English | Greeting, hours, one price, unknown item | Pending | | |
| | Hindi | Greeting, hours, one price, unknown item | Pending | | |
| | Urdu | Greeting, hours, one price, unknown item | Pending | | Highest language risk (R2) |
| | Spanish | Greeting, hours, one price, unknown item | Pending | | Default second language (D3) |
| | Vietnamese | Greeting, hours, one price, unknown item | Pending | | |
| | Mandarin | Greeting, hours, one price, unknown item | Pending | | |
| | Spanish (or any) | Place a pickup order | Pending | | Check the `requests` row and `calls.outcome = 'order'` |
| | English | Ask for a human | Pending | | Check `requests.kind = 'message'`, `urgent = true` |
| | Hindi (or any) | Hang up early | Pending | | Check `calls.outcome = 'hung_up'` |

### 2.2 Pass criteria for each call

- [ ] Answered within **two rings** (count once the call is forwarded to BoloLine).
- [ ] Says it is an **AI** assistant early in the call.
- [ ] Says it is a **BoloLine demo** (demo agent only).
- [ ] Switches to the caller's language **within two turns** and keeps using it.
- [ ] Answers hours/costs only from saved facts; **no invented prices**; says "I don't know" for an unknown item and offers a message.
- [ ] A `calls` row appears in Supabase **within 30 seconds** of hang-up, with `summary_en`, `transcript`, `language`, `duration_seconds`, `caller_number` and the right `outcome`.
- [ ] Each tool call creates a `requests` row with `kind`, `details`, `status = 'new'`, `provider_conversation_id`, and `callback_number` (the caller's number if none was given).
- [ ] After the call, the `requests` row is linked: `call_id` is set to the `calls` row, and `callback_number` is filled from caller ID when the caller did not give one.
- [ ] No text messages are sent (SMS comes in M3/M4).

### 2.3 Webhook checks to do live

- [ ] Replay the exact same webhook body (for example from the ElevenLabs webhook log): still **one** `calls` row for that conversation, no error.
- [ ] Send a request with a bad signature to `/api/webhooks/elevenlabs`: response is **401** and nothing is written.
- [ ] Send a request to `/api/tools/take_message` without the `x-bololine-tool-secret` header (or with a wrong one): response is **401** and no `requests` row is created.

## 3. How to run the live test once the number exists

1. In Supabase → SQL Editor, run `supabase/migrations/20261220000001_core.sql` if it is not applied yet, then `supabase/seed/spice_garden.sql`.
2. Set the environment variables from `.env.example` in Vercel and `.env.local`: ElevenLabs keys, `TOOL_WEBHOOK_SECRET`, `ELEVENLABS_WEBHOOK_SECRET`, `TOOL_BASE_URL` (default is the live site), `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.
3. Create the workspace webhook in ElevenLabs (account that owns the agent) as in `README.md`, Milestone 2 step 3: URL `https://bololine.vercel.app/api/webhooks/elevenlabs`, HMAC auth, workspace event boxes empty. Copy the signing secret into `ELEVENLABS_WEBHOOK_SECRET` (Vercel and `.env.local`) and redeploy. Step 4 finds it by URL and sets the `transcript` and `call_initiation_failure` events on the agent.
4. Run `npm run sync:agent -- --phone +1XXXXXXXXXX` to create the phone row, build the Spice Garden prompt and create the agent. Run it again after any business info change (it updates the same agent).
5. Buy and import the Twilio number (M2.8; needs the human's approval first). Assign it to the Spice Garden agent in ElevenLabs. In Supabase, set `phone_numbers.e164_number` to the real Twilio number (replacing the temporary number used with `--phone`), save the Twilio SID in `provider_sid`, set `DEMO_PHONE_NUMBER` in Vercel and redeploy. Set the business `status` to `live` when it is ready.
6. Make the calls in section 2 and fill in the table. Confirm the rows in Supabase (`calls`, `requests`) and the Vercel function logs.

## 4. Open items and notes for M2

- **Not tested live yet:** every call and webhook item in section 2. The automated tests use signed synthetic payloads shaped like the ElevenLabs docs (checked Dec 20, 2026); the first real webhook should be compared with them.
- **No texts yet:** follow-up, missed-call and owner-alert texts belong to M3/M4 and are off in M2.
- **Language quality:** see `docs/M2_LANGUAGE_SPIKE.md` (M2.0). Not run yet; Urdu is the highest risk.
- **Non-English greeting lines** in `src/lib/agent/prompt.ts` need native-speaker review (listed in `docs/REVIEW_CHECKLIST.md`).
- **"Hear it" audio** (M2.10) comes after live calls and native-speaker approval.
