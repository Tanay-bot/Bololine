# Milestone 3 test log: auth, owner dashboard, admin, owner alerts

**Built:** Dec 21, 2026. **Status:** code, unit tests, production build and local database tests pass. Live sign-in, live admin/owner flows and real texts still need a human check.

## What is in the build

| Part | Where | Notes |
|---|---|---|
| Auth (M3.1) | `src/lib/supabase/`, `src/proxy.ts`, `src/lib/auth/`, `src/app/auth/callback/route.ts`, `src/app/(marketing)/login/` | Email magic link (no password). Only emails with a `public.users` row get in. `proxy.ts` refreshes the session for `/dashboard` and `/admin` only. |
| Roles and RLS (M3.2) | `supabase/migrations/20261220000001_core.sql` (already had the policies), `scripts/db/run-tests.cjs` | Owners see only their own business. Team admins see all. |
| Owner dashboard (M3.3) | `src/app/(dashboard)/dashboard/…`, `src/components/dashboard/`, `src/lib/dashboard/` | Calls list (25 per page) and call detail with transcript; inbox (Done / Confirm / Decline); business info editor (hours, address, notes, languages, FAQs, catalog) that rebuilds the voice agent on save; setup page with carrier forwarding steps and the Test forwarding button. |
| Admin (M3.4) | `src/app/(dashboard)/admin/…`, `src/components/admin/`, `src/lib/admin/` | Businesses list, Add business (type template, free phone or new phone, optional owner invite), business detail (phone/agent info, sync, owners with alert phone field and a **New sign-in link** button, same editor plus status and plan), leads list with status dropdown. |
| Owner alerts (M3.5) | `src/lib/sms/`, `src/lib/tools/handle.ts`, `src/app/api/tools/[tool]/route.ts` | Sent when a tool saves a request, scheduled with `after()` so the voice agent is not kept waiting. One alert per request (unique index). Blocked unless the number is in `SMS_TEST_ALLOWLIST` (or `SMS_LIVE=true`). The alert phone is `users.phone` (set with `bootstrap:user --phone`, or the Alert phone field on the admin business page), falling back to the owner's saved business number. |
| Bootstrap script | `scripts/bootstrap-user.ts` (`npm run bootstrap:user`) | Adds a Supabase auth user (if needed) and a `public.users` profile row. `--phone +1XXXXXXXXXX` sets the owner alert phone. Safe to run again. |

### Sign-in design notes

- **Invites** use `auth.admin.generateLink` (type `invite`, fallback `magiclink`), then our own `/auth/callback?token_hash=…&type=…` link, verified on the server with `verifyOtp`. (`inviteUserByEmail` cannot use PKCE: it returns tokens in the URL hash, which a server callback never sees.)
- **Magic link sign-in** uses a Server Action (`signInWithOtp`, `shouldCreateUser: false`) with PKCE, so the link must be opened in the same browser that asked for it.
- **Admin actions** use the service-role client after checking `team_admin` (`waitlist_leads` has no RLS policies; `phone_numbers` is read-only for owners, so the owner's forwarding number and the test call are saved with the service client after the owner check).

## Checks run (Dec 21, 2026)

| Check | Result |
|---|---|
| `npx next typegen && npx tsc --noEmit` | Pass (0 errors) |
| `npm run lint` | Pass (0 errors, 0 warnings) |
| `npx next build` | Pass. `/login` and the dashboard/admin pages build under `cacheComponents`. |
| `npx vitest run` | Pass: 13 files, 184 tests. New M3 tests: `test/sms/sms.test.ts` (17), `test/auth/redirect.test.ts` (8), `test/auth/login-errors.test.ts` (7), `test/dashboard/dashboard.test.ts` (10), `test/dashboard/business-schema.test.ts` (17), `test/dashboard/forwarding.test.ts` (7), `test/agent/templates.test.ts` (3), `test/tools/owner-alert.test.ts` (3) |
| `bash scripts/db/local-test.sh` | Pass: 56 checks (migrations, RLS for owner A / owner B / team admin, constraints, seed; includes "owner cannot insert users") |
| Live Supabase bootstrap | `tanaychatwani@gmail.com` → `team_admin`; `motivationaldailybest@gmail.com` → owner of Spice Garden (`00000000-0000-4000-8000-000000000001`). Both auth users and `public.users` rows created. |

## Not yet checked live (needs a human or Twilio)

- [ ] **Sign in with email** on the live site (admin and owner) after the Supabase Redirect URL and Vercel env steps below.
- [ ] **Owner isolation live:** sign in as the owner and confirm only Spice Garden calls/requests show. For a full two-owner check, invite a second owner on a second business and confirm they see nothing of Spice Garden's.
- [ ] **Admin flow live:** Add business, invite an owner, edit a business, change a lead status.
- [ ] **Owner alerts and Test forwarding:** need a Twilio number, `TWILIO_ACCOUNT_SID`/`TWILIO_AUTH_TOKEN`, and the owner's phone in `SMS_TEST_ALLOWLIST`. Leave `SMS_LIVE` unset.
- [ ] **Carrier forwarding codes:** check the code on the real owner phone (T-Mobile, Verizon, AT&T, landline/VoIP guides are in the app, checked Dec 2026).

## What the human must do for Milestone 3 to work on the live site

1. **Supabase → Authentication → URL Configuration**
   - **Site URL:** `https://bololine.vercel.app` (already set).
   - **Redirect URLs** (add both, one per line):
     - `https://bololine.vercel.app/**`
     - `http://localhost:3000/**`
   - Save.
2. **Vercel → Settings → Environment Variables** (Production, Preview, Development), then **Redeploy**:
   - `NEXT_PUBLIC_SUPABASE_URL` = the Supabase Project URL (same as `SUPABASE_URL`, e.g. `https://eehxtuficohgbreisban.supabase.co`).
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = the **publishable** key (`sb_publishable_…` from Settings → API Keys, or the legacy anon key). Safe in the browser; never use the secret key here. Both values must come from the **same** project. Delete any old `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` entry so only this pair is used.
   - `SMS_TEST_ALLOWLIST` = the team phone numbers, comma-separated, in `+1XXXXXXXXXX` form (for example `+12815550100` or the owner's phone). Leave `SMS_LIVE` unset.
   - Twilio (later tonight): `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`.
3. **Sign in** at https://bololine.vercel.app/login with `tanaychatwani@gmail.com` (team admin → `/admin`) and with `motivationaldailybest@gmail.com` (owner → `/dashboard`). Enter the email, open the link in the same browser. To give an owner an alert-text phone now, run `npm run bootstrap:user -- --email <owner email> --role owner --business "Spice Garden" --phone +1XXXXXXXXXX`, or set it later in **Admin → business → Owners → Alert phone**.
4. **Twilio test (after the number is set up):** put the owner's phone in `SMS_TEST_ALLOWLIST`, redeploy, sign in as the owner, open **Setup**, save the business number, and press **Test forwarding**. Let the call ring; when forwarding works, the assistant answers and the page marks the test done.

## If sign-in fails (what each message means)

| Message on the login page | Cause | Fix |
|---|---|---|
| "Sign-in is not set up yet. Please try again soon." | `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are missing, or do not match the Supabase project (wrong project, old or rotated key, typo). **Opening a link also lands here when the key is wrong.** | In Vercel → Settings → Environment Variables, replace both values with the ones from this project: Project URL (same as `SUPABASE_URL`) and the **publishable** key (`sb_publishable_…`) from Settings → API Keys. Remove any `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` duplicate. Set them for Production (and Preview/Development), then **Redeploy**. |
| "That email is not on the BoloLine list yet." | The email has no `public.users` row (or no Auth account in this project). | Run `npm run bootstrap:user` for that email, or invite the owner from the admin business page. |
| "This email cannot get a sign-in link yet." | Supabase's built-in email service only sends to addresses that are members of the Supabase organization team. | Press **New sign-in link** in **Admin → business → Owners** (copies a one-time link you can send; works without Supabase email), add the address in Supabase → Organization → Team, or set up custom SMTP (Authentication → SMTP Settings). |
| "Too many attempts right now. Wait a minute and try again. If it still fails, wait an hour." | Supabase limits each address to one email per 60 seconds, and the built-in mailer to 2 emails per hour for the whole project. | Wait. With custom SMTP this limit can be raised in Authentication → Rate Limits. |
| "We could not send a link to that email. Try again in a minute…" | Any other Supabase error (for example a 5xx outage). | Wait and try again. If it keeps happening, check Vercel → Logs for the line `[auth] sign-in link failed: name=… code=… status=…`. |

If the email link opens `/login?error=link`, the link expired, was already used, or was opened in a different browser than the one that asked for it. Request a new link in the same browser. `/login?error=config` means the link was good but the server's Supabase key is wrong (see the first row above).

## Notes for the team

- **Supabase built-in email has two limits:** it sends only to addresses on the Supabase organization team, and only 2 emails per hour across the project. That is fine for testing with the two team addresses. Before real owners sign in, either set up custom SMTP (Supabase → Authentication → SMTP Settings) or use the links from **Admin → business → Owners**: **Invite owner** works for a new owner, and **New sign-in link** makes a fresh one-time link for an owner who already has an account. Both use the admin API, so they work without Supabase email; Resend sends them if configured, otherwise the admin copies the link. Raising the email rate limit needs custom SMTP (Authentication → Rate Limits).
- Owners cannot self-register. An email without a `public.users` row gets a friendly "not on the list" message after opening a link.
- Confirming or declining a request only changes its status in M3. The caller text is queued in Milestone 4.
- The SMS templates for caller texts (M4.2) still need native-speaker review; the owner alert template is English only.
