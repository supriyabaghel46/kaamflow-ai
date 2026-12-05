#!/usr/bin/env bash
# Start the FastAPI backend and the Vite frontend together.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

if [ ! -x backend/venv/bin/python ]; then
  echo "Backend venv not found. Create it with:"
  echo "  cd backend && python3 -m venv venv && ./venv/bin/pip install -r requirements.txt"
  exit 1
fi

cleanup() {
  if [ -n "${API_PID:-}" ] && kill -0 "$API_PID" 2>/dev/null; then
    kill "$API_PID" 2>/dev/null || true
  fi
}
trap cleanup EXIT INT TERM

echo "Starting backend on http://127.0.0.1:8000 ..."
(
  cd backend
  ./venv/bin/python -m uvicorn main:app --reload --port 8000
) &
API_PID=$!

# Give uvicorn a moment to boot before Vite starts proxying.
for _ in $(seq 1 30); do
  if curl -s -o /dev/null http://127.0.0.1:8000/api/health; then break; fi
  sleep 0.3
done

echo "Starting frontend on http://localhost:5173 ..."
cd kaamflow-ai
npm run dev
