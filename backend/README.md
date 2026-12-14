# KaamFlow AI — backend

FastAPI + SQLite API for the KaamFlow AI repair-shop dashboard.

## Setup

The virtual environment is already at `backend/venv`. To recreate it:

```bash
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
```

## Run

```bash
source venv/bin/activate
uvicorn main:app --reload
```

- API: http://127.0.0.1:8000
- Interactive docs: http://127.0.0.1:8000/docs

The SQLite file `kaamflow.db` is created automatically on first start.

## Auth

Every `/api/*` route except `/api/health` and `/api/auth/login` requires a
bearer token. Default demo credentials:

```
username: shivam
password: kaamflow123
```

Override them (and the signing secret) with environment variables — copy
`.env.example` to `.env` (it is loaded automatically) or export them. Change
`KAAMFLOW_SECRET` and the password before deploying.

```bash
curl -X POST http://127.0.0.1:8000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username":"shivam","password":"kaamflow123"}'
```


## Endpoints

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | Health check (public) |
| POST | `/api/auth/login` | Sign in, returns a bearer token (public) |
| GET | `/api/auth/me` | Current user |
| POST | `/api/parse-job` | Extract job fields from voice text |
| GET | `/api/jobs` | List jobs (`?status=`, `?search=`) |
| GET | `/api/jobs/{id}` | Get one job |
| POST | `/api/jobs` | Create a job |
| PUT | `/api/jobs/{id}` | Update a job |
| PATCH | `/api/jobs/{id}/status` | Change status |
| POST | `/api/jobs/{id}/payments` | Record a payment |
| DELETE | `/api/jobs/{id}` | Delete a job |
| GET | `/api/stats` | Dashboard totals |
| POST | `/api/reset-demo` | Replace all jobs with demo data |

## Tests

```bash
cd backend
./venv/bin/python -m pytest -q
```

CORS is enabled for any localhost/127.0.0.1 port. In local development the
frontend calls the API through Vite's `/api` proxy, so CORS is not needed.
