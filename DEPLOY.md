# Deploying Rizq for free

Rizq is two repos that talk to each other over HTTPS:

```
Browser  ->  Netlify (this repo, static site)
             |
             v
         Render (rizq-backend: API + background worker + Redis in one container)
             |
             v
         Supabase (Postgres database)
```

Everything below uses free plans. You need free accounts on GitHub, Supabase, Render and Netlify. Allow about 30 minutes the first time.

Do the steps in this order. Each step gives you a value (a URL or a key) that the next step needs, so keep a scratch note open.

---

## Step 1. Push both repos to GitHub

Render and Netlify deploy straight from GitHub.

```bash
# in D:\Personal\repos\rizq-backend
git init
git add .
git commit -m "Rizq backend"
git branch -M main
git remote add origin https://github.com/<you>/rizq-backend.git
git push -u origin main

# in D:\Personal\repos\rizq
git add .
git commit -m "Rizq frontend"
git remote add origin https://github.com/<you>/rizq.git
git push -u origin main
```

(Create the two empty repos on github.com first. Keep them **private** if you like, both services can still read them.)

`.env` files are git-ignored, so no secrets are pushed.

---

## Step 2. Create the database (Supabase)

1. Go to <https://supabase.com>, sign up, and click **New project**. Pick the region closest to your Render region and set a database password. Use letters and numbers only, so you do not have to escape it later. Save it.
2. Wait about two minutes for the project to finish setting up.
3. Click **Connect** at the top of the project page, open the **Connection string** tab (Type: URI) and choose **Transaction pooler**. Do not use "Direct connection": it only works over IPv6 and Render's free plan cannot reach it.
4. Copy the string. It looks like
   `postgresql://postgres.abcdefgh:[YOUR-PASSWORD]@aws-0-us-east-1.pooler.supabase.com:6543/postgres`

   Replace `[YOUR-PASSWORD]` with your password (remove the brackets) and save it as **DATABASE_URL**. The backend converts it for you (async driver, SSL and the pooler setting), so paste it as is.

You never need to create tables by hand. The backend runs its migrations on every start.

---

## Step 3. Generate your secret keys (once)

Run these on your computer inside `rizq-backend` (after `pip install -r requirements.txt`, see the backend README).

```bash
# 1) SECRET_KEY: signs login tokens. Any long random string.
python -c "import secrets; print(secrets.token_urlsafe(48))"

# 2) VAPID keys: identify your server to the browser push services.
python scripts/generate_vapid.py
```

The second command prints `VAPID_PRIVATE_KEY=...` and `VAPID_PUBLIC_KEY=...`. Keep the private key secret. Generate these **once** and reuse them, because if the keys change, every user has to turn notifications on again.

(Render can also generate SECRET_KEY for you automatically, step 4 explains.)

---

## Step 4. Deploy the API (Render)

1. Go to <https://render.com>, sign up and click **New > Blueprint**.
2. Pick the `rizq-backend` repo. Render reads `render.yaml` and proposes one web service called `rizq-api` on the **Free** plan. (If you prefer the manual way: **New > Web Service**, runtime **Docker**, plan **Free**, health check path `/health`.)
3. Fill in the environment variables it asks for:

| Variable | Value |
|---|---|
| `DATABASE_URL` | the Supabase string from step 2 |
| `VAPID_PRIVATE_KEY` | from step 3 |
| `VAPID_PUBLIC_KEY` | from step 3 |
| `VAPID_CLAIMS_EMAIL` | your real email (push services use it to contact you if something is wrong) |
| `BACKEND_CORS_ORIGINS` | leave empty for now, you set it in step 6 |
| `SECRET_KEY` | generated automatically by the Blueprint (or paste your own) |
| `ENVIRONMENT` | `production` (already set) |

4. Click **Apply / Create**. The first build takes about 5 to 8 minutes.
5. When it says **Live**, open `https://<your-service>.onrender.com/health`. You should see `{"success":true,"message":"ok","data":null}`.
6. Your API base URL for the frontend is `https://<your-service>.onrender.com/api/v1`. Save it.

What happens on every deploy: the container starts, waits for the database, runs `alembic upgrade head` (creates or updates the tables), then starts the API, the background worker (daily reminders, zakat checks, monthly reports) and its Redis, all in one container.

---

## Step 5. Deploy the website (Netlify)

1. Go to <https://netlify.com>, sign up, **Add new site > Import an existing project** and pick the `rizq` repo.
2. The build settings are read from `netlify.toml` (build `npm run build`, publish `out`). Do not change them.
3. Before deploying, open **Site configuration > Environment variables** and add:

   | Variable | Value |
   |---|---|
   | `NEXT_PUBLIC_API_URL` | `https://<your-service>.onrender.com/api/v1` |

   This value is baked into the site at build time. If you ever change it, trigger a new deploy.
4. Deploy. When it finishes, note your site URL, for example `https://rizq-yumna.netlify.app`. (You can rename it under **Site configuration > Change site name**.)

---

## Step 6. Allow the website to call the API (CORS)

Browsers block a site from calling an API on another domain unless the API says it is allowed.

1. In Render open `rizq-api` > **Environment**.
2. Set `BACKEND_CORS_ORIGINS` to your Netlify URL **with no trailing slash**, for example `https://rizq-yumna.netlify.app`.
   (Several origins: separate with commas.)
3. Save. Render redeploys automatically.

If you later add a custom domain, add it to this list too.

---

## Step 7. Keep the free API awake (UptimeRobot)

Render's free service goes to sleep after 15 minutes without traffic, and waking up takes 30 to 60 seconds. It also cannot run scheduled jobs while asleep, so reminders would not fire.

1. Sign up at <https://uptimerobot.com> (free).
2. **Add New Monitor**: type **HTTP(s)**, URL `https://<your-service>.onrender.com/health`, interval **5 minutes**.

That ping keeps the container awake. One always-on free service uses about 744 of Render's 750 free hours per month, so this works as long as it is your only free web service on that Render account.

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

If the very first request after a long idle period shows "server is waking up", wait up to a minute. That is the free tier, not a bug.

---

## Step 9. Put Rizq in your portfolio

In `D:\Personal\repos\yumna-khan\app\page.tsx` the Voice Calling card has already been replaced with Rizq and points to `https://rizq.netlify.app`. Change the `href` of the Rizq entry in the `projects` list to **your real Netlify URL**, commit and push the portfolio. That is all.

---

## Free-tier limits worth knowing

| Service | Limit | What it means for you |
|---|---|---|
| Render free | 512 MB RAM, sleeps after 15 min idle, 750 hours/month | Rizq uses roughly 400 MB, so it fits but with little room. The keep-alive ping avoids sleep. |
| Supabase free | 500 MB database, project pauses after 7 days with no activity | Your daily UptimeRobot ping keeps the API busy, which also keeps the database active. If it ever pauses, click Restore in the Supabase dashboard. |
| Netlify free | 100 GB bandwidth/month | A static site, you will not get close. |
| Demo accounts | deleted after 24 hours | Cleaned up hourly by the worker. |

Redis lives inside the container, so a restart clears its cache and queue. Nothing important is stored there (all your data is in Supabase), and the scheduled jobs are safe to run twice.

---

## Troubleshooting

| What you see | Likely cause and fix |
|---|---|
| Login page says **Cannot reach the server** | API asleep or URL wrong. Open `<api>/health` in a browser. If it works, check `NEXT_PUBLIC_API_URL` in Netlify has `/api/v1` at the end and redeploy the site. |
| Browser console shows a **CORS error** | `BACKEND_CORS_ORIGINS` in Render does not exactly match your Netlify URL (watch for `http` vs `https` and a trailing `/`). |
| Render deploy fails with `SECRET_KEY must be set` | Add a `SECRET_KEY` variable (see step 3). |
| Render deploy loops on "Waiting for the database" | `DATABASE_URL` is wrong. Copy it again from Supabase (Transaction pooler, port 6543) and check the password has no brackets. |
| Notifications button says **not set up on the server** | `VAPID_PUBLIC_KEY` or `VAPID_PRIVATE_KEY` is missing in Render. |
| Notification test works but reminders never arrive | The API was asleep at the reminder time. Check the UptimeRobot monitor is running. |
| Nisab shows "estimated rate" | The gold/silver price feeds could not be reached, so fallback prices are used until the next daily refresh (05:05 UTC). Restarting the service refreshes them immediately. |
| Out-of-memory restarts on Render | Rare, but if it happens set `WEB_CONCURRENCY=1` (already the default) or move the worker to a second free service. |

---

## What was tested before you got this

Tested here: all 34 backend tests (real Postgres and Redis), a full browser run of the app against the real API (demo login, logging entries, reports and PDF download, settings, signup and setup, mobile layout), the production startup sequence (migrations from an empty database, gunicorn, Redis and the Celery worker and scheduler under supervisor), and a clean install of `requirements.txt` in a fresh environment.

**Not** tested here, because the build environment blocks them: building the Docker image itself, the live gold/silver price feeds, and real push delivery to a phone. These use standard components, but verify them with the checklist in step 8 after your first deploy.
