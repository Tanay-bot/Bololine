# Deploying the BoloLine website

This gets the website live on a free `*.vercel.app` address, with the waitlist saving to a real database. It takes about **30 minutes** and costs **$0**. Everything here is on free plans; a custom domain comes later and costs money, so ask the team first.

You'll create up to three accounts. **An adult on the team should own them**, because they'll later hold the phone and texting accounts too.

| Service | What it does | Plan |
|---|---|---|
| Supabase | Database that stores waitlist sign-ups and page counts | Free |
| Vercel | Hosts the website | Hobby (free) |
| Resend (optional) | Emails the team when someone signs up | Free (100 emails/day) |

> **Keep keys secret.** Never paste a key into a chat, a GitHub issue or any file in this repo. This repo is **public**: anyone can read it. Keys go only into the Vercel and Supabase dashboards.

---

## Step 1: Supabase, the database (about 10 minutes)

1. Go to **supabase.com** and sign in (GitHub sign-in is easiest).
2. Click **New project**:
   - **Name:** `bololine`
   - **Database password:** click *Generate*, then save it in a password manager. You won't need it for the website, but don't lose it.
   - **Region:** an **East US** region (closest to Texas)
   - Click **Create new project** and wait about a minute.
3. Create the tables:
   - In the left sidebar, open **SQL Editor** and click **New query**.
   - Open [`supabase/migrations/20261217000001_marketing.sql`](../supabase/migrations/20261217000001_marketing.sql) on GitHub, click **Copy raw file**, paste it into the editor, and click **Run**.
   - You should see *"Success. No rows returned."*
4. Check it worked: open **Table Editor**. You should see `waitlist_leads` and `analytics_events`, each marked **RLS enabled**.
5. Copy two values to paste into Vercel later (keep the tab open):
   - Click **Connect** at the top of the project (or open **Settings → Data API**) and copy the **Project URL**: looks like `https://abcd1234.supabase.co`. This becomes `SUPABASE_URL`.
   - Open **Settings → API Keys** → **Publishable and secret API keys** and copy a **secret key** (`sb_secret_…`): the server-only key. On older projects, the legacy `service_role` key under **Legacy API keys** also works. This becomes `SUPABASE_SERVICE_ROLE_KEY`.
   - **Not** the *publishable* (`sb_publishable_…`) or *anon* key.

## Step 2: Resend, sign-up alert emails (optional, about 5 minutes)

Skip this if you just want sign-ups in the database. You can add it any time later.

1. Go to **resend.com** and sign up with the **team email** address.
2. Open **API Keys**, click **Create API key**, and give it *Sending access*. Copy it: this becomes `RESEND_API_KEY`.
3. Set `TEAM_NOTIFY_EMAIL` to **the same email you signed up with**. Until the team verifies its own domain in Resend, Resend only delivers to that address.

## Step 3: Make two random secrets (1 minute)

You need two long random strings: `IP_HASH_SALT` (scrambles visitors' IP addresses for spam protection) and `CRON_SECRET` (protects the daily keep-alive job). Use a password manager's generator, or run this on a Mac or Linux terminal twice:

```bash
openssl rand -hex 32
```

## Step 4: Vercel, the website (about 10 minutes)

1. Go to **vercel.com** and **sign up with GitHub** (choose the *Hobby* plan).
2. Click **Add New… → Project**, find **Tanay-bot/Bololine** and click **Import**. If it isn't listed, click *Adjust GitHub App Permissions* and give Vercel access to that repository.
3. Leave the build settings as Vercel detects them (Framework: **Next.js**, Root directory: `./`).
4. Open **Environment Variables** and add these:

   | Name | Value |
   |---|---|
   | `SUPABASE_URL` | Project URL from Step 1 |
   | `SUPABASE_SERVICE_ROLE_KEY` | Secret key from Step 1 |
   | `IP_HASH_SALT` | Random string #1 from Step 3 |
   | `CRON_SECRET` | Random string #2 from Step 3 |
   | `TEAM_EMAIL` | The team's shared email (shown on the site; never a student's personal email) |
   | `RESEND_API_KEY` | From Step 2 (optional) |
   | `TEAM_NOTIFY_EMAIL` | From Step 2 (optional) |

   Leave `DEMO_PHONE_NUMBER` out for now, so every call button shows "Demo line opening soon" until the demo line exists (Milestone 2). Leave `NEXT_PUBLIC_SITE_URL` out until the next step.
5. Click **Deploy** and wait about 2 minutes. You'll get a link like `https://bololine.vercel.app` (or `bololine-something.vercel.app` if that name is taken).
6. Tell the site its own address:
   - Open **Settings → Environment Variables** and add `NEXT_PUBLIC_SITE_URL` = your address (with `https://`, no slash at the end).
   - Go to **Deployments**, click **⋯** on the latest one, then **Redeploy**.

   You need this step so the sitemap and search engines get the right address.

> **When to redeploy:** `NEXT_PUBLIC_SITE_URL`, `DEMO_PHONE_NUMBER` and `TEAM_EMAIL` are baked into the pages when the site is built. After changing any of them, redeploy as in step 6.

> **Production branch:** Vercel publishes the repo's default branch, which is currently `claude/friendly-carson-35fovw`. Every push to it updates the live site, and pushes to any other branch get their own preview link. Renaming the default branch to `main` later is fine: change it in GitHub, then in Vercel under **Settings → Git**.

## Step 5: Check it works (about 5 minutes, on your phone)

1. Open your Vercel link on your phone and tap through every page in the menu.
2. On **Get started**, sign up with your own details.
   - You should see the "Call answered" thank-you.
   - In Supabase **Table Editor → waitlist_leads**, your row should appear.
   - If you set up Resend, an alert email arrives.
3. In the Supabase **SQL Editor**, run:
   ```sql
   select * from marketing_stats_total;
   ```
   You should see page views and 1 sign-up. These are the pitch numbers.
4. In Vercel, open **Settings → Cron Jobs**. `/api/cron/keepalive` should be listed. Click **Run**: the log should show status 200.
5. Optional: test speed at **pagespeed.web.dev** with your link. Mobile performance should be about 90 or higher.
6. Delete your test row in Supabase (or set its `status` to `lost`) so it doesn't count as a real lead.

## Step 6: Owner dashboard sign-in (Milestone 3)

Do this once, after the site is live.

1. In Supabase, open **Authentication → URL Configuration**:
   - **Site URL:** `https://bololine.vercel.app`
   - **Redirect URLs:** add `https://bololine.vercel.app/**` and `http://localhost:3000/**`, then **Save**.
2. In Vercel → **Settings → Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL` = the Supabase Project URL (same as `SUPABASE_URL`).
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = the **publishable** key (`sb_publishable_…` from Supabase **Settings → API Keys**, or the legacy `anon` key). Never the secret key.
   - `SMS_TEST_ALLOWLIST` = team phone numbers in `+1XXXXXXXXXX` form, separated by commas. Leave `SMS_LIVE` unset for now.
   - Then **Redeploy** (Deployments → ⋯ → Redeploy).
3. Add the first people from the project folder (needs `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local`):
   ```bash
   npm run bootstrap:user -- --email tanaychatwani@gmail.com --role team_admin
   npm run bootstrap:user -- --email motivationaldailybest@gmail.com --role owner --business "Spice Garden"
   ```
4. Open `https://bololine.vercel.app/login`, enter the email, and open the link in the same browser.

To set an owner's alert text phone at the same time, add `--phone +1XXXXXXXXXX` to the owner command. The team admin can also change it later under **Admin → business → Owners**.

## If something goes wrong

| What you see | Fix |
|---|---|
| The form says "Sign-ups are not open yet" | `SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY` is missing or wrong. Fix it in Vercel, then redeploy. |
| The form says "Something went wrong saving your details" | The SQL from Step 1 wasn't run, or it was run in a different project. Run it again. |
| The cron job shows 401 | `CRON_SECRET` isn't set in Vercel. Add it and redeploy. |
| No alert emails | Check the Resend dashboard's logs. `TEAM_NOTIFY_EMAIL` must be the address you signed up to Resend with. |
| The build fails | Open the failed deployment's **Build Logs**, copy the red error lines (never any keys), and send them to the developer. |
| Sign-in email does not arrive | Supabase built-in email is rate-limited. Wait a minute and try again; check Supabase → Authentication → Logs. |
| "That email is not on the BoloLine list yet" | Run `npm run bootstrap:user` for that email, or open the invite link the team sent. |
| The sign-in link says it is expired or already used | Request a new link from `/login` and open it in the same browser that asked for it. |

## Good to know

- **The free plan is for non-commercial use.** Vercel's Hobby plan terms cover personal projects. Once the first business pays, the team should move to Vercel Pro (about $20/month). That costs money, so decide as a team.
- **Supabase free projects pause after about a week with no activity.** The daily keep-alive job (`vercel.json` runs `/api/cron/keepalive`) prevents that. If the project ever pauses anyway, open the Supabase dashboard and click **Restore**.
- **A custom domain** (like `bololine.com`) costs money and is a team decision. When you have one, add it in Vercel under **Settings → Domains**, then update `NEXT_PUBLIC_SITE_URL` and redeploy.
