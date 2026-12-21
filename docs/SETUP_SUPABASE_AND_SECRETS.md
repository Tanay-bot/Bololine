# Setup: Supabase and secrets for the live site

**Goal:** make the waitlist on the live site save sign-ups, and point the sitemap at the real address.
**Time:** about 25 minutes. **Cost:** $0.
**Who:** the adult who will own the team's accounts, with a laptop (not a phone).
**Live site:** https://bololine.vercel.app (already deployed on Vercel).

You'll do six parts in order:

1. Create the Supabase project
2. Create the database tables
3. Copy two Supabase values
4. Make two random secrets
5. Add everything to Vercel and redeploy
6. Test it

Keep a notes app open as a **private scratch pad** while you work. You'll paste values into it and then into Vercel. Delete the note at the end.

> ⚠️ **Never paste a key or secret into a chat (including with an AI), an email, a GitHub issue or any file in the repo.** The GitHub repo is public. Keys belong only in the Supabase and Vercel dashboards and in a password manager.

> Dashboards change their wording now and then. If a button below has a slightly different name, look for the closest match. The "If you don't see it" notes cover the usual differences.

---

## Part 1: Create the Supabase project (5 min)

1. Open **https://supabase.com** and click **Start your project** (or **Sign in**).
2. Choose **Continue with GitHub** and sign in with the GitHub account that can see `Tanay-bot/Bololine`. Approve the permission screen.
3. If Supabase asks you to create an **organization**:
   - **Name:** `BoloLine`
   - **Type:** *Personal* (or *Educational* if it's offered)
   - **Plan:** **Free – $0/month**
   - Click **Create organization**.
4. Click **New project** and fill in:

   | Field | What to enter |
   |---|---|
   | Organization | `BoloLine` |
   | Project name | `bololine` |
   | Database password | Click **Generate a password**, then **Copy**, and save it in a password manager now as "BoloLine Supabase DB password". The website doesn't use it, but you can't see it again later. |
   | Region | An **East US** region, e.g. **East US (North Virginia)**. It's the closest to Texas. Don't pick Europe or Asia. |
   | Plan / instance size | **Free** (Nano) |

   If there are extra options such as *Enable Data API*, *Use Postgres*, *Enable automatic RLS* or *Security*, leave them on their defaults. The Data API must stay **on**.
5. Click **Create new project**. A spinner shows "Setting up project…". Wait until the project's home page appears (1–2 minutes).

✅ **Check:** the top-left shows `bololine` and the left sidebar has icons such as *Table Editor* and *SQL Editor*.

---

## Part 2: Create the database tables (5 min)

1. In a **new browser tab**, open the SQL file:
   https://raw.githubusercontent.com/Tanay-bot/Bololine/claude/friendly-carson-35fovw/supabase/migrations/20261217000001_marketing.sql
   You'll see plain text starting with `-- Milestone 1: marketing site tables.`
2. Click anywhere in that text, press **Cmd+A** (Mac) or **Ctrl+A** (Windows), then **Cmd+C** / **Ctrl+C**.
3. Go back to the Supabase tab and click **SQL Editor** in the left sidebar (the icon looks like `>_`).
4. Click **+ New query** (or **New SQL snippet**).
5. Click in the big empty editor and paste with **Cmd+V** / **Ctrl+V**. The file is about 70 lines and ends with a line starting `revoke all on public.marketing_stats_daily`.
6. Click **Run** (bottom right), or press **Cmd+Enter** / **Ctrl+Enter**.
7. If a box warns *"Potential issue detected… destructive operation"* or similar, click **Run this query**. The file only creates things; it doesn't delete anything.

✅ **Check 1:** the results panel says **"Success. No rows returned."**
❌ If it shows a red error, copy just the error text (it contains no secrets) and ask for help. Don't keep re-running random fixes.

✅ **Check 2:** click **Table Editor** in the left sidebar. Under schema `public` you should see exactly:
- `analytics_events`
- `waitlist_leads`

Click `waitlist_leads`. It shows column headers (`id`, `business_name`, `business_type`…) and no rows. Near the top there is a label like **"RLS enabled"** or a shield icon. That's correct: it means the public can't read the table.

> Supabase may show a yellow **"RLS enabled, no policies"** warning. That's intended. Only the website's server, using the secret key, can read or write these tables.

---

## Part 3: Copy two values from Supabase (3 min)

You need the **Project URL** and the **secret (server) key**.

1. Click the **gear icon ⚙️ Project Settings** at the bottom of the left sidebar.
2. **Project URL:**
   - Quick way: click **Connect** at the top of the project. The dialog shows the **Project URL**.
   - Or click **Data API** in the settings menu (in older dashboards: **API**).
   - It looks like `https://abcdefghijklmnop.supabase.co`.
   - Click **Copy** and paste it into your scratch pad as `SUPABASE_URL = https://….supabase.co`. No slash at the end.
3. **Secret key:**
   - Click **API Keys** in the settings menu. If the keys are on the same *API* page, stay there.
   - You'll see one of two layouts. Either works.

   | Layout | Copy this one | Don't copy these |
   |---|---|---|
   | **New:** "Publishable key" and "Secret keys" | Under **Secret keys**, the key starting **`sb_secret_`**. Click the eye or **Reveal**, then **Copy**. If no secret key exists yet (you see **Create new API keys** or **+ New secret key**), create one named `vercel`, then copy it. | `sb_publishable_…` |
   | **Legacy:** "anon public" and "service_role secret" (sometimes under a **Legacy API Keys** tab) | **`service_role`** (it says *secret*). Click **Reveal**, then **Copy**. It's a long string starting `eyJ…`. | `anon` / `public` |

   Paste it into the scratch pad as `SUPABASE_SERVICE_ROLE_KEY = …`.

> 🔒 This key can read and change everything in the database. It only ever goes into Vercel. **Never** put it in a variable whose name starts with `NEXT_PUBLIC_`, because those are shown to every visitor's browser.

> If the website ever shows "Something went wrong saving your details" while a `sb_secret_` key is in use, try the **legacy `service_role`** key instead (same Settings → API Keys page). Both work with the code.

---

## Part 4: Make two random secrets (2 min)

You need two different long random strings:
- **`IP_HASH_SALT`** scrambles visitors' IP addresses for the waitlist spam check.
- **`CRON_SECRET`** stops strangers from triggering the daily "keep the database awake" job.

**On a Mac:**
1. Press **Cmd+Space**, type `Terminal`, and press **Enter**.
2. Paste this line and press **Enter**:
   ```bash
   openssl rand -hex 32
   ```
3. It prints 64 letters and numbers, like `9f2c…e41a`. Copy the whole line into the scratch pad as `IP_HASH_SALT = …`.
4. Press **↑** then **Enter** to run it again. Copy the new line as `CRON_SECRET = …`. **It must be different from the first.**

**On Windows:** open **PowerShell** and run this twice:
```powershell
-join ((48..57) + (97..102) | Get-Random -Count 64 | % {[char]$_})
```

**No terminal?** Use a password manager's generator: 64 characters, letters and numbers only, no symbols.

---

## Part 5: Add everything to Vercel and redeploy (7 min)

1. Open **https://vercel.com/dashboard** and click the **bololine** project (the one serving `bololine.vercel.app`).
2. Click the **Settings** tab at the top, then **Environment Variables** in the left menu.
3. Add each row below, **one at a time**:
   - Type the **Key** exactly as written: capital letters, underscores, no spaces.
   - Paste the **Value**, with no spaces or quote marks around it.
   - **Environments:** tick **Production**, **Preview** and **Development**. If Vercel only offers "All Environments", choose that.
   - For rows marked 🔒, set the type to **Secret** (or turn on **Sensitive**). Rows without 🔒 are type **Config**. Vercel won't allow `NEXT_PUBLIC_` names as Secret.
   - Click **Save**.

   | Key | Value | 🔒 |
   |---|---|---|
   | `SUPABASE_URL` | Project URL from Part 3 | |
   | `SUPABASE_SERVICE_ROLE_KEY` | Secret or service_role key from Part 3 | 🔒 |
   | `IP_HASH_SALT` | First random string from Part 4 | 🔒 |
   | `CRON_SECRET` | Second random string from Part 4 | 🔒 |
   | `NEXT_PUBLIC_SITE_URL` | `https://bololine.vercel.app` (exactly; no slash at the end). **Set its type to Config (not Secret), or leave Sensitive off, and keep the `NEXT_PUBLIC_` prefix.** If Vercel suggests removing the prefix "to keep this value private", ignore it: the site's address is public anyway, and the code reads it under exactly this name. | |
   | `TEAM_EMAIL` | The team's **shared** email address (shown in the site footer). **Never** a student's personal email. Skip this row if the team doesn't have one yet. | |

   **Don't add `DEMO_PHONE_NUMBER` yet.** It comes in Milestone 2, when the demo line exists. Resend (`RESEND_API_KEY`, `TEAM_NOTIFY_EMAIL`) is optional and can wait; see `docs/DEPLOY.md` Step 2.

4. **Double-check** the list now shows each key spelled correctly. A typo such as `SUPABASE_URl` silently breaks things.
5. **Redeploy.** New variables only take effect in a fresh build:
   1. Click the **Deployments** tab.
   2. On the **top** deployment (labelled *Production* and *Current*), click the **⋯** menu on the right.
   3. Click **Redeploy**, and in the dialog click **Redeploy** again. Leave other options as they are.
   4. Wait until the status turns **Ready** (green), about 1–2 minutes.

✅ **Check:** open https://bololine.vercel.app/sitemap.xml. Every `<loc>` now starts with `https://bololine.vercel.app`, not `http://localhost:3000`.

---

## Part 6: Test it (5 min)

**A. A sign-up saves**
1. On your phone, open https://bololine.vercel.app/get-started.
2. Fill in the form:
   - Business name: `TEST – delete me`
   - Any business type
   - Your name
   - **Your own** phone number
   - Tick a couple of languages
   - Wait at least 3 seconds before pressing send (the spam check rejects instant submissions).
3. Press **Join the waitlist** (or **Request my demo**). ✅ You see the "Ringing… Call answered / Thank you" screen.
   - "Sign-ups are not open yet": go to **Troubleshooting** below.
4. In Supabase, open **Table Editor → `waitlist_leads`** and click refresh. ✅ Your row is there, and your phone number is stored as `+1XXXXXXXXXX`.

**B. Page counts work**
1. In Supabase, open **SQL Editor → + New query** and run:
   ```sql
   select * from marketing_stats_total;
   ```
2. ✅ You see `page_views` above 0 and `waitlist_signups` = 1. These are the numbers for the pitch slides. For a per-day breakdown, run:
   ```sql
   select * from marketing_stats_daily order by day desc;
   ```

**C. The daily keep-alive job works**
1. In Vercel, open **Settings → Cron Jobs**.
2. ✅ `/api/cron/keepalive` is listed with schedule `17 14 * * *` (once a day).
3. Click **Run** next to it, then open **Logs** (or the **Logs** tab). ✅ The request shows status **200**.
   - 401 means `CRON_SECRET` is missing, misspelled, or you didn't redeploy after adding it.

**D. Clean up**
1. In Supabase **Table Editor → `waitlist_leads`**, tick your `TEST – delete me` row and delete it.
2. Delete the scratch-pad note with the keys.
3. Make sure the **database password**, `CRON_SECRET` and `IP_HASH_SALT` are saved in the team's password manager.

🎉 Milestone 1 is now fully done.

---

## After Milestone 3: turn on dashboard sign-in

The owner dashboard and admin area use Supabase Auth email links. Do these once:

1. In Supabase, open **Authentication → URL Configuration**.
   - **Site URL:** `https://bololine.vercel.app` (you already set this).
   - **Redirect URLs:** click **Add URL** and add both:
     - `https://bololine.vercel.app/**`
     - `http://localhost:3000/**`
   - Click **Save**. (The Site URL alone is not enough; links to `/auth/callback` are checked against the Redirect URLs list.)
2. In Supabase, open **Settings → API Keys** and copy the **publishable** key (`sb_publishable_…`; on older projects, the legacy `anon` key).
3. In Vercel → **Settings → Environment Variables**, add (type **Config**, not Secret):
   - `NEXT_PUBLIC_SUPABASE_URL` = your Project URL (exactly the same as `SUPABASE_URL`)
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = the publishable key from the **same** project
   If these two already exist from an earlier project, **replace** both values. Delete any `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` entry. Then **Redeploy** Production. If they do not match, the login page says "Sign-in is not set up yet." and email links land on an error.

   Note on email: Supabase's built-in email service only sends to addresses on your Supabase organization team (Organization → Team) and only 2 emails per hour. That is enough to test with your own addresses. For real owners, set up custom SMTP (Authentication → SMTP Settings) or use the links on the admin business page (**Owners → Invite owner** for a new owner, **Owners → New sign-in link** for an owner who already has an account). Those links are made with the admin API and work without Supabase email; the team copies and sends them.
4. Add people from the project folder (`npm run bootstrap:user -- --email <email> --role team_admin`, or `--role owner --business "Spice Garden"`).
5. Open `https://bololine.vercel.app/login` and sign in with the email.

---

## Troubleshooting

| What you see | Most likely cause | Fix |
|---|---|---|
| The form says **"Sign-ups are not open yet"** | Vercel doesn't have `SUPABASE_URL` or `SUPABASE_SERVICE_ROLE_KEY`, or you didn't redeploy | Check the spelling in Vercel → Settings → Environment Variables, then Redeploy (Part 5, step 5) |
| Vercel **Logs** show `insert failed Invalid path specified in request URL` | `SUPABASE_URL` has extra text after `.supabase.co`, like `/rest/v1/` or `/` | Set it to exactly `https://<ref>.supabase.co`, then Redeploy. (The code now strips the common extras, but keep the value clean.) |
| The form says **"Something went wrong saving your details"** | The key is wrong (e.g. the publishable/anon key), or the SQL from Part 2 wasn't run in **this** project | Recopy the **secret/service_role** key; confirm the tables exist in Table Editor; try the legacy `service_role` key; Redeploy |
| **"We already have a few sign-ups from you"** | The spam limit: more than 10 sign-ups from one internet connection in an hour | Wait an hour, or test from mobile data instead of Wi-Fi |
| **"That was quick!"** | You submitted less than 2.5 seconds after the page loaded | Wait a few seconds and send again |
| The sitemap still shows `localhost` | `NEXT_PUBLIC_SITE_URL` was added without a redeploy, or has a typo | Fix it, then Redeploy |
| The cron job returns **401** | `CRON_SECRET` is missing or wasn't redeployed | Add it, then Redeploy |
| The Supabase project shows **"Paused"** | No activity for about a week, before the cron job was set up | Click **Restore project** in Supabase; the daily cron job prevents it from happening again |
| Sign-in email does not arrive | Built-in email only sends to Supabase organization team members, and only 2 per hour | Add the address in Organization → Team, wait for the hour limit, set up custom SMTP, or use **Owners → New sign-in link** on the admin business page |
| Login page says "Sign-in is not set up yet" (or a sign-in link lands on `/login?error=config`) | `NEXT_PUBLIC_SUPABASE_URL` or `NEXT_PUBLIC_SUPABASE_ANON_KEY` is missing, or from a different/old project | Put in both values from this project (Project URL + publishable key), remove duplicates, then Redeploy Production |
| Opening the sign-in link shows "not on the BoloLine list yet" | That email has no `public.users` row | Run `npm run bootstrap:user` for that email, or invite the owner from the admin business page |
| Login page says "This email cannot get a sign-in link yet" | Supabase's built-in mailer only sends to Supabase organization team members | Use **Owners → New sign-in link** on the admin business page, add the address in Organization → Team, or set up custom SMTP |
| Login page says "Too many attempts right now" | Built-in mailer allows 2 emails per hour per project (and 1 per minute per address) | Wait, or set up custom SMTP |

If you're stuck, send the developer (or an AI helper) the **error text and a screenshot with the keys blurred**, never the keys themselves.
