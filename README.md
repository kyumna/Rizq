# Rizq (frontend)

Mindful money: log income and expenses, watch your savings grow, and let Rizq work out your zakat (nisab, one lunar year, 2.5%) automatically.

Next.js 16 (static export), React 19, Redux Toolkit (UI state), TanStack Query (server data), Tailwind 4. It talks to the [rizq-backend](../rizq-backend) API.

## Features

- Email sign up and sign in, plus a one-click **demo account** with sample data
- Fast keypad entry for expenses and income, with category, note and date
- Dashboard with monthly totals, six-month trend and recent entries
- Savings view and monthly reports with category breakdown, entry list and **PDF download**
- **Zakat tracking**: live gold or silver nisab, zakat year progress, due alerts, mark as paid
- Daily reminder, monthly report and zakat **push notifications** (installable as an app)
- Responsive: phone layout with bottom navigation, desktop layout with sidebar

## Run it locally

You need Node 20+ and the backend running (see its README).

```bash
npm install
cp .env.example .env.local     # on Windows PowerShell: copy .env.example .env.local
npm run dev                    # http://localhost:3000
```

`.env.local` must contain `NEXT_PUBLIC_API_URL=http://localhost:8000/api/v1`.
In the backend `.env`, `BACKEND_CORS_ORIGINS` must include `http://localhost:3000`.

| Command | What it does |
|---|---|
| `npm run dev` | development server with hot reload |
| `npm run build` | builds the static site into `out/` |
| `npm run lint` | checks the code |

## Project layout

```
app/            one folder per screen (login, signup, setup, dashboard, entry, savings, zakat, reports, settings)
components/     AppFrame (route guard + layout), Sidebar, BottomNav, ActionSheet, forms, toast
lib/api.ts      typed API client (token handling, error envelope, PDF download)
lib/queries.ts  TanStack Query hooks (dashboard, month, zakat, ...)
lib/push.ts     push subscription helpers
store/          Redux slice for UI state (entry draft, sheet, toast)
public/sw.js    service worker that shows push notifications
```

## Deploying

See [DEPLOY.md](./DEPLOY.md) for the free setup (Supabase + Render + Netlify), including keys, environment variables and a checklist.
