# KaamFlow AI

A repair-shop dashboard for small mobile/electronics shops. It keeps track of
repair jobs, customers and payments, and lets the owner add a job by speaking
(in Hindi, Hinglish or English).

This is a learning/portfolio project. The frontend is React + Vite and the
backend is FastAPI with a small SQLite database.

## Features

- Owner login (token-based auth)
- Dashboard with total jobs, work in progress, ready-for-pickup and pending payments
- Add, edit and delete repair jobs
- Update job status (Pending → In Progress → Ready → Delivered)
- Record advance and later payments
- Customers and payments summaries generated from jobs
- Reports by status
- Voice entry: record a note, extract the job details and pre-fill the form
- Demo data reset from the Settings page

## Tech stack

| Part | Technology |
| --- | --- |
| Frontend | React 19, Vite, lucide-react icons |
| Backend | FastAPI, Pydantic |
| Database | SQLite (Python standard library) |
| Auth | HMAC-signed bearer tokens |

## Project layout

```
.
├── kaamflow-ai/        React + Vite frontend
│   └── src/
│       ├── api.js      Fetch wrapper and API calls
│       └── components/ Dashboard, jobs, customers, payments, login, voice...
├── backend/            FastAPI service
│   ├── main.py         Routes, auth, database and voice parsing
│   └── requirements.txt
├── dev.sh              Starts the API and frontend together
└── README.md
```

## Run locally

Requirements: Python 3.10+ and Node.js 20.19+ (or 22.12+).

```bash
# 1. Backend setup (first time only)
cd backend
python3 -m venv venv
./venv/bin/pip install -r requirements.txt
cd ..

# 2. Frontend setup (first time only)
cd kaamflow-ai
npm install
cd ..

# 3. Start both servers
./dev.sh
```

Open <http://localhost:5173>. The API runs at <http://127.0.0.1:8000>, with
interactive docs at <http://127.0.0.1:8000/docs>.

Default demo login:

```
username: shivam
password: kaamflow123
```

The frontend calls the API through Vite's `/api` proxy, so no extra
configuration is needed for local development.

### Run the servers separately

```bash
# terminal 1 — backend
cd backend
source venv/bin/activate
uvicorn main:app --reload

# terminal 2 — frontend
cd kaamflow-ai
npm run dev
```

To deploy the frontend separately from the API, set `VITE_API_URL` to the full
API URL (see `kaamflow-ai/.env.example`) and rebuild.

## Configuration

Backend settings are environment variables. Copy `backend/.env.example` to
`backend/.env` (loaded automatically) or export them:

| Variable | Default | Purpose |
| --- | --- | --- |
| `KAAMFLOW_USERNAME` | `shivam` | Login username |
| `KAAMFLOW_PASSWORD` | `kaamflow123` | Login password |
| `KAAMFLOW_SECRET` | dev value | Token signing secret — **change this** |
| `KAAMFLOW_TOKEN_TTL` | `43200` | Token lifetime in seconds |
| `KAAMFLOW_DB` | `backend/kaamflow.db` | SQLite file path |
| `KAAMFLOW_CORS_ORIGINS` | empty | Extra allowed frontend origins (comma-separated) |
| `OPENAI_API_KEY` | empty | Optional, improves voice parsing |
| `OPENAI_MODEL` | `gpt-4o-mini` | Model used when the key is set |

Without `OPENAI_API_KEY`, voice notes are parsed by a built-in rule-based
parser, so the feature works offline.

## API overview

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | Health check (public) |
| POST | `/api/auth/login` | Sign in and get a token (public) |
| GET | `/api/jobs` | List jobs |
| POST | `/api/jobs` | Create a job |
| PUT | `/api/jobs/{id}` | Update a job |
| PATCH | `/api/jobs/{id}/status` | Change status |
| POST | `/api/jobs/{id}/payments` | Record a payment |
| DELETE | `/api/jobs/{id}` | Delete a job |
| GET | `/api/stats` | Dashboard totals |
| POST | `/api/parse-job` | Extract job fields from voice text |
| POST | `/api/reset-demo` | Restore demo jobs |

All `/api/*` routes except `/api/health` and `/api/auth/login` need an
`Authorization: Bearer <token>` header.

## Notes

- The SQLite database is created automatically on first start and is ignored by git.
- The default credentials and secret are for local development only.
- Voice input uses the browser's Speech Recognition API, so it works best in Chrome.

## Deployment

See [`DEPLOY.md`](DEPLOY.md) for a free deployment on Render (backend) and
Vercel (frontend), including the environment variables to set.
