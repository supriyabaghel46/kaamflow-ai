# Deploying KaamFlow AI for free

This project deploys well as two free services:

| Part | Host | Free tier |
| --- | --- | --- |
| Backend (FastAPI) | [Render](https://render.com) | Free web service |
| Frontend (React/Vite) | [Vercel](https://vercel.com) | Free hobby project |

Both free tiers are enough for a portfolio demo. Two things to know:

- The Render free instance **sleeps after ~15 minutes of inactivity**. The first
  request after that takes ~30–60 seconds to wake up.
- Render's free filesystem is **ephemeral**: the SQLite file resets on redeploy or
  restart. The app reseeds the demo jobs on startup, so the dashboard is never
  empty. Don't use this setup for real customer data.

---

## 1. Push the repository

Make sure the latest code is on GitHub:

```bash
git push origin main
```

## 2. Deploy the backend on Render

1. Create a free account at <https://render.com> and connect your GitHub.
2. Click **New → Blueprint** and pick this repository. Render reads
   `render.yaml` automatically.
3. When asked, fill in:
   - `KAAMFLOW_USERNAME` — e.g. `shivam`
   - `KAAMFLOW_PASSWORD` — pick a real password (don't keep `kaamflow123`)
   - `KAAMFLOW_CORS_ORIGINS` — leave blank for now, fill it after step 3
4. Click **Apply**. Wait for the build to finish.
5. Copy the service URL, e.g. `https://kaamflow-api.onrender.com`.
6. Check it works:

```bash
curl https://kaamflow-api.onrender.com/api/health
```

You should get `{"status":"ok", ...}`.

If you prefer not to use the blueprint: create a **Web Service**, set the root
directory to `backend`, build command `pip install -r requirements.txt`, and
start command `uvicorn main:app --host 0.0.0.0 --port $PORT`.

## 3. Deploy the frontend on Vercel

1. Create a free account at <https://vercel.com> and import the same repository.
2. Set **Root Directory** to `kaamflow-ai`. Vercel detects Vite.
3. Add an environment variable:
   - `VITE_API_URL` = your Render URL, e.g. `https://kaamflow-api.onrender.com`
4. Click **Deploy**. Copy the production URL, e.g.
   `https://kaamflow-ai.vercel.app`.

## 4. Allow the frontend origin in the backend

Go back to Render → your service → **Environment** and set:

```
KAAMFLOW_CORS_ORIGINS = https://kaamflow-ai.vercel.app
```

You can list several origins separated by commas. Save — Render redeploys
automatically.

Then open the Vercel URL and log in with the username/password you set in
step 2.

---

## Updating the deployment

- Push to `main` → Render redeploys the backend and Vercel redeploys the
  frontend automatically.
- If you change the Render URL, update `VITE_API_URL` in Vercel and redeploy.
- If you change the Vercel URL, update `KAAMFLOW_CORS_ORIGINS` in Render.

## Troubleshooting

**Login says “Network error / could not reach the API”**

- Open `https://your-api.onrender.com/api/health` directly. If it takes ~1 minute,
  the free instance was asleep — that's normal.
- Check `VITE_API_URL` in Vercel (no trailing slash) and redeploy.

**CORS error in the browser console**

- `KAAMFLOW_CORS_ORIGINS` must exactly match the frontend origin, including
  `https://` and without a trailing slash.

**Jobs reset after a while**

- Expected on the free Render tier (ephemeral SQLite). For persistence, attach a
  paid Render disk and set `KAAMFLOW_DB=/var/data/kaamflow.db`, or move to a
  managed database.

## Alternative frontend hosts

Netlify or Cloudflare Pages work too. Use root directory `kaamflow-ai`,
build command `npm run build`, output directory `dist`, and the same
`VITE_API_URL` environment variable.
