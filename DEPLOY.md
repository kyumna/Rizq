# Deploying Rizq for free (Supabase + Vercel + Netlify)

Rizq is two repos that talk to each other over HTTPS:

```
Browser  ->  Netlify (rizq repo, static site)
             |
             v
         Vercel (rizq-backend repo, the API as a serverless function)
             |                         ^
             v                         |
         Supabase (Postgres)      GitHub Actions timer (reminders, zakat checks, reports)
```

All of it is free, and none of it asks for a credit card: GitHub, Supabase, Vercel and Netlify all have card-free free plans. Allow about 30 minutes the first time.

Do the steps in order. Each step gives you a value (a URL or a key) that the next step needs, so keep a scratch note open.

> Want to run the API as a Docker container instead (Render, Azure)? See "Alternative: Docker hosting" at the bottom. The same code supports both.

---

## Step 1. Both repos are on GitHub

You have already done this: `kyumna/Rizq` (website) and `kyumna/rizq-backend` (API). Whenever you change code, `git push` and the hosts redeploy by themselves.

---

## Step 2. Create the database and its tables (Supabase)

1. Go to <https://supabase.com>, sign up, and click **New project**. Pick a region close to you and set a database password. Use letters and numbers only, so you do not have to escape it later. Save it.
2. Wait about two minutes for the project to finish setting up.
3. Click **Connect** at the top of the project page, open the **Connection string** tab (Type: URI) and choose **Transaction pooler** (port 6543). This is the right one for serverless hosting, because it handles many short connections.
4. Copy the string. It looks like
   `postgresql://postgres.abcdefgh:[YOUR-PASSWORD]@aws-0-ap-south-1.pooler.supabase.com:6543/postgres`

   Replace `[YOUR-PASSWORD]` with your password (remove the brackets). Save it as **DATABASE_URL**.
5. **Create the tables.** Vercel does not run migrations for you, so do this once from your computer. In Git Bash, in `rizq-backend`, with your `.env` containing `DATABASE_URL=...`:

   ```bash
   source .venv/Scripts/activate
   pip install -r requirements-dev.txt
   export PYTHONPATH=$(pwd)
   alembic upgrade head
   ```

   You should see three `Running upgrade` lines. In Supabase, open **Table Editor** to see the tables, including `kv_store`.

   **Whenever a future change adds or alters tables, run `alembic upgrade head` again** before or right after deploying that change.

---

## Step 3. Generate your secret keys (once)

In Git Bash, in `rizq-backend`, with the venv active:

```bash
# 1) SECRET_KEY: signs login tokens. Run it once.
python -c "import secrets; print(secrets.token_urlsafe(48))"

# 2) CRON_SECRET: lets the scheduler call the job endpoints. Run it once more for a different value.
python -c "import secrets; print(secrets.token_urlsafe(32))"

# 3) VAPID keys: identify your server to browser push services.
python scripts/generate_vapid.py
```

The last command prints `VAPID_PRIVATE_KEY=...` and `VAPID_PUBLIC_KEY=...`. Keep the private key secret. Generate these **once** and reuse them: if the VAPID keys change, every user has to turn notifications on again.

---

## Step 4. Deploy the API (Vercel)

1. Go to <https://vercel.com>, **Sign Up** with GitHub and choose the **Hobby** plan (free, no card).
2. **Add New > Project**, and import `kyumna/rizq-backend`. (If it is not listed, click **Adjust GitHub App Permissions** and allow that repo.)
3. Framework preset: **Other** (or **FastAPI** if Vercel detects it). Leave the build and output settings empty.
4. Open **Environment Variables** and add these:

| Variable | Value |
|---|---|
| `DATABASE_URL` | the Supabase string from step 2 |
| `SECRET_KEY` | from step 3 |
| `CRON_SECRET` | from step 3 |
| `VAPID_PRIVATE_KEY` | from step 3 |
| `VAPID_PUBLIC_KEY` | from step 3 |
| `VAPID_CLAIMS_EMAIL` | your real email |
| `ENVIRONMENT` | `production` |
| `DEMO_ENABLED` | `true` |
| `BACKEND_CORS_ORIGINS` | leave out for now, you add it in step 7 |

5. Click **Deploy**. The first build takes 1 to 3 minutes.
6. Open `https://<your-project>.vercel.app/health`. You should see `{"success":true,"message":"ok","data":null}`. Then open `https://<your-project>.vercel.app/health/deep`: it should show `"database":"ok"` and `"kv_store":"ok"`.
7. Your API base URL for the website is `https://<your-project>.vercel.app/api/v1`. Save it.

**Important on Vercel:** changing an environment variable does not affect the running deployment. After any change, go to **Deployments**, open the latest one, and choose **Redeploy**.

The serverless setup has no worker process, so the little shared state the API needs (revoked logins, login-attempt limits, the gold and silver price cache) lives in the `kv_store` table in Supabase instead of Redis.

---

## Step 5. Start the scheduler (GitHub Actions)

On a serverless host nothing runs in the background, so GitHub calls your API on a timer. The workflow is already in the repo (`.github/workflows/jobs.yml`).

1. On GitHub open `kyumna/rizq-backend` > **Settings > Secrets and variables > Actions > New repository secret**, and add two secrets:

   | Name | Value |
   |---|---|
   | `API_URL` | `https://<your-project>.vercel.app` (no trailing slash, no `/api/v1`) |
   | `CRON_SECRET` | the same value you gave Vercel in step 4 |

2. Open the **Actions** tab, choose **Scheduled jobs**, click **Run workflow**, pick `rates`, and run it. After about 20 seconds the run should be green. That loads live gold and silver prices.
3. Run it once more with `purge` to check the other job.

What runs on its own after that: daily reminders every 10 minutes (sent to each user within 90 minutes after their reminder time), a daily zakat check, daily price refresh, hourly demo-account cleanup, and monthly reports on the 2nd.

---

## Step 6. Deploy the website (Netlify)

1. Go to <https://netlify.com>, sign up, **Add new site > Import an existing project** and pick the `Rizq` repo.
2. The build settings are read from `netlify.toml` (build `npm run build`, publish `out`). Do not change them.
3. Before deploying, open **Site configuration > Environment variables** and add:

   | Variable | Value |
   |---|---|
   | `NEXT_PUBLIC_API_URL` | `https://<your-project>.vercel.app/api/v1` |

   This value is baked into the site at build time. If you ever change it, trigger a new deploy.
4. Deploy. When it finishes, note your site URL, for example `https://rizq-yumna.netlify.app`. (You can rename it under **Site configuration > Change site name**.)

---

## Step 7. Allow the website to call the API (CORS)

Browsers block a site from calling an API on another domain unless the API says it is allowed.

1. In Vercel open your project > **Settings > Environment Variables**.
2. Add `BACKEND_CORS_ORIGINS` with your Netlify URL **with no trailing slash**, for example `https://rizq-yumna.netlify.app`. (Several origins: separate with commas.)
3. Go to **Deployments**, open the latest one, and click **Redeploy**.

If you later add a custom domain, add it to this list too.

---

## Step 8. Check that everything works

Open your Netlify URL and go through this list:

- [ ] **Try the demo, no sign up** opens a dashboard full of sample data
- [ ] Log an expense with the **+** button and watch the total update
- [ ] **Reports > Download PDF** gives you a PDF
- [ ] Create a real account, finish setup, log something
- [ ] **Settings > Push notifications > Turn on**, then **Send a test notification**
  - **iPhone/iPad:** Safari only allows web push for sites added to the Home Screen. Share > **Add to Home Screen**, open Rizq from the new icon, then turn notifications on.
  - Android/desktop Chrome: works straight from the browser.

The first request after the API has been idle can take a second or two (a "cold start"). That is normal for serverless hosting.

---

## Step 9. Put Rizq in your portfolio

In `D:\Personal\repos\yumna-khan\app\page.tsx` the Voice Calling card has already been replaced with Rizq and points to `https://rizq.netlify.app`. Change the `href` of the Rizq entry in the `projects` list to **your real Netlify URL**, commit and push the portfolio. That is all.

---

## Free-tier limits worth knowing

| Service | Limit | What it means for you |
|---|---|---|
| Vercel Hobby | Free, no card, and you cannot be billed on it. If a usage limit is reached the project pauses until the next month. Intended for personal, non-commercial projects. | Rizq is tiny, you will not get near the limits. |
| Supabase free | 500 MB database, project pauses after 7 days with no activity | The scheduler calls the API every 10 minutes, which keeps the project active. If it ever pauses, click Restore in the Supabase dashboard. |
| GitHub Actions | Free and unlimited for public repos. Scheduled runs can start a few minutes late. | A reminder may arrive a few minutes after the set time. |
| Netlify free | 100 GB bandwidth/month | A static site, you will not get close. |
| Demo accounts | deleted after 24 hours | Cleaned up hourly by the scheduler. |

**GitHub switches scheduled workflows off in public repos after 60 days with no activity in the repository.** If reminders stop, open the **Actions** tab and re-enable the workflow, or push any small commit. You will get an email from GitHub before it happens.

---

## Troubleshooting

| What you see | Likely cause and fix |
|---|---|
| Login page says **Cannot reach the server** | Open `<api>/health` in a browser. If it works, check `NEXT_PUBLIC_API_URL` in Netlify ends with `/api/v1` and redeploy the site. |
| Browser console shows a **CORS error** | `BACKEND_CORS_ORIGINS` does not exactly match your Netlify URL (watch `http` vs `https` and a trailing `/`), or you changed it but did not **Redeploy** on Vercel. |
| Vercel build or `/health` fails with `SECRET_KEY must be set` | Add `SECRET_KEY` in Vercel and Redeploy. |
| `/health/deep` says `"database":"error..."` | `DATABASE_URL` is wrong. Copy it again from Supabase (Transaction pooler, port 6543), check the password has no brackets, then Redeploy. |
| API errors mention a missing table such as `kv_store` | You have not run `alembic upgrade head` against Supabase (step 2). |
| Notifications button says **not set up on the server** | `VAPID_PUBLIC_KEY` or `VAPID_PRIVATE_KEY` is missing in Vercel. |
| The GitHub **Scheduled jobs** run fails with `401` | `CRON_SECRET` in GitHub and in Vercel are not identical (or Vercel was not redeployed after adding it). |
| It fails with `404` | `CRON_SECRET` is not set on Vercel, or `API_URL` in GitHub is wrong. |
| Reminders never arrive | Check the **Actions** tab: is the **Scheduled jobs** workflow running? (See the 60 day note above.) |
| Nisab shows "estimated rate" | The price feeds have not been fetched yet. Run the `rates` job from the Actions tab. |

---

## Alternative: Docker hosting (Render, Azure Container Apps)

The repo still contains the Docker setup: `Dockerfile`, `render.yaml`, `supervisord.conf`, `requirements-docker.txt`. In that mode one container runs the API, a Celery worker with its scheduler, and Redis, and it applies the migrations on start.

- **Render:** needs a card for verification, even on the free plan. **New > Blueprint**, pick `rizq-backend`, set `DATABASE_URL`, `VAPID_*` and `VAPID_CLAIMS_EMAIL`. It sleeps after 15 minutes idle, so use an UptimeRobot ping on `/health`.
- **Azure Container Apps:** run the `Build and publish image` workflow once (Actions tab) to publish `ghcr.io/kyumna/rizq-backend`, make the package public, and create the Container App with target port `10000` and the same environment variables. Do not set `CRON_SECRET`, the Celery scheduler does the jobs there.

The Docker image sets `REDIS_URL` itself, which is what switches the code from the Postgres table to Redis. If you use Docker, do not also run the GitHub scheduler.

---

## What was tested before you got this

Tested here:
- All 40 backend tests, run twice: once in serverless mode (no Redis installed, a minimal environment like Vercel's) and once in Docker mode (real Postgres and Redis).
- The real Vercel entry file (`api/index.py`) started with production settings against a freshly migrated database: health checks, demo login, logging an expense, the dashboard, logging out (the old token is rejected), login lockout after 10 failed attempts, and the scheduler endpoints with and without the secret.
- Earlier: a full browser run of the website against the API, and the Docker startup sequence.

**Not** tested here, because the build environment has no Vercel, GitHub Actions or card-free outside access: the actual Vercel build and its URL routing, a real GitHub Actions run, the live gold and silver price feeds, and real push delivery to a phone. Verify these with step 8 after your first deploy, and tell me what you see if anything fails.
