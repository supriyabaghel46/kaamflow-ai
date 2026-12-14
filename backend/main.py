"""KaamFlow AI backend.

A small FastAPI service for the repair-shop dashboard: jobs, payments and
dashboard stats stored in a local SQLite database.

Run locally:
    uvicorn main:app --reload
"""

from __future__ import annotations

import base64
import hashlib
import hmac
import json
import os
import re
import sqlite3
import time
from contextlib import asynccontextmanager, contextmanager
from datetime import datetime, timedelta, timezone
from typing import Iterator, Optional

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

load_dotenv(os.path.join(os.path.dirname(__file__), ".env"))

DB_PATH = os.getenv("KAAMFLOW_DB", os.path.join(os.path.dirname(__file__), "kaamflow.db"))

STATUSES = ("Pending", "In Progress", "Ready", "Delivered")

# --- Auth configuration -----------------------------------------------------
# Override these with environment variables in production.
AUTH_USERNAME = os.getenv("KAAMFLOW_USERNAME", "shivam")
AUTH_PASSWORD = os.getenv("KAAMFLOW_PASSWORD", "kaamflow123")
AUTH_SECRET = os.getenv("KAAMFLOW_SECRET", "dev-secret-change-me")
TOKEN_TTL_SECONDS = int(os.getenv("KAAMFLOW_TOKEN_TTL", str(12 * 60 * 60)))


def _b64encode(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


def _b64decode(value: str) -> bytes:
    padding = "=" * (-len(value) % 4)
    return base64.urlsafe_b64decode(value + padding)


def create_token(username: str) -> str:
    payload = _b64encode(
        json.dumps({"sub": username, "exp": int(time.time()) + TOKEN_TTL_SECONDS}).encode()
    )
    signature = hmac.new(AUTH_SECRET.encode(), payload.encode(), hashlib.sha256).hexdigest()
    return f"{payload}.{signature}"


def verify_token(token: str) -> Optional[str]:
    try:
        payload, signature = token.split(".")
        expected = hmac.new(AUTH_SECRET.encode(), payload.encode(), hashlib.sha256).hexdigest()
        if not hmac.compare_digest(signature, expected):
            return None
        data = json.loads(_b64decode(payload))
        if int(data.get("exp", 0)) < time.time():
            return None
        return data.get("sub")
    except (ValueError, KeyError, json.JSONDecodeError):
        return None



@contextmanager
def get_db() -> Iterator[sqlite3.Connection]:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def init_db() -> None:
    with get_db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS jobs (
                id      TEXT PRIMARY KEY,
                name    TEXT NOT NULL,
                phone   TEXT NOT NULL,
                device  TEXT NOT NULL,
                issue   TEXT NOT NULL,
                fix     TEXT NOT NULL DEFAULT '',
                status  TEXT NOT NULL DEFAULT 'Pending',
                amount  REAL NOT NULL,
                paid    REAL NOT NULL DEFAULT 0,
                due     TEXT NOT NULL,
                created_at TEXT NOT NULL
            )
            """
        )


DEMO_JOBS = [
    ("KF001", "Rahul Sharma", "9876543210", "iPhone 13", "Screen broken", "Display replacement", "In Progress", 8500, 2000, "28 Aug 2024"),
    ("KF002", "Priya Verma", "9123456780", "Samsung S21", "Battery issue", "Battery replacement", "Ready", 3500, 3500, "26 Aug 2024"),
    ("KF003", "Amit Gupta", "9988776655", "OnePlus 9", "Charging problem", "Port replacement", "In Progress", 2800, 1000, "30 Aug 2024"),
    ("KF004", "Neha Singh", "8765432190", "Xiaomi Note 11", "Water damage", "Motherboard repair", "Pending", 6500, 0, "02 Sep 2024"),
    ("KF005", "Vikram Mehta", "9654321789", "iPhone 12", "Camera not working", "Camera replacement", "Ready", 5500, 5500, "25 Aug 2024"),
]


def seed_demo(conn: sqlite3.Connection, force: bool = False) -> None:
    count = conn.execute("SELECT COUNT(*) AS n FROM jobs").fetchone()["n"]
    if count and not force:
        return

    conn.execute("DELETE FROM jobs")
    for job in DEMO_JOBS:
        conn.execute(
            """
            INSERT INTO jobs (id, name, phone, device, issue, fix, status, amount, paid, due, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (*job, utc_now_iso()),
        )


def next_job_id(conn: sqlite3.Connection) -> str:
    rows = conn.execute("SELECT id FROM jobs").fetchall()
    highest = 0
    for row in rows:
        suffix = row["id"].replace("KF", "")
        if suffix.isdigit():
            highest = max(highest, int(suffix))
    return f"KF{highest + 1:03d}"


def row_to_job(row: sqlite3.Row) -> dict:
    return dict(row)


def utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# --- Voice parsing ----------------------------------------------------------
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

DEVICE_BRANDS = [
    "iphone", "samsung", "oneplus", "one plus", "xiaomi", "redmi", "realme",
    "oppo", "vivo", "pixel", "nothing phone", "nothing", "motorola", "moto",
    "infinix", "poco", "honor", "asus", "lenovo", "huawei", "nokia", "iqoo",
    "tecno", "lava", "micromax",
]

BRAND_DISPLAY = {
    "iphone": "iPhone", "samsung": "Samsung", "oneplus": "OnePlus",
    "one plus": "OnePlus", "xiaomi": "Xiaomi", "redmi": "Redmi",
    "realme": "Realme", "oppo": "OPPO", "vivo": "Vivo", "pixel": "Pixel",
    "nothing phone": "Nothing Phone", "nothing": "Nothing",
    "motorola": "Motorola", "moto": "Moto", "infinix": "Infinix",
    "poco": "POCO", "honor": "Honor", "asus": "ASUS", "lenovo": "Lenovo",
    "huawei": "Huawei", "nokia": "Nokia", "iqoo": "iQOO", "tecno": "Tecno",
    "lava": "Lava", "micromax": "Micromax",
}

DEVICE_STOPWORDS = {
    "hai", "he", "is", "ka", "ki", "ko", "me", "mein", "nahi", "screen",
    "display", "battery", "charging", "charge", "camera", "water", "pani",
    "motherboard", "speaker", "mic", "software", "toot", "gaya", "problem",
    "issue", "repair", "change", "karna", "karni", "advance", "total",
    "amount", "rs", "rupees", "rupaye", "and", "with", "of", "for",
}

ISSUE_RULES = [
    (("screen", "display", "toot", "tut"), "Screen broken", "Display replacement"),
    (("battery", "batteri"), "Battery issue", "Battery replacement"),
    (("charging", "charge", "charger"), "Charging problem", "Charging port replacement"),
    (("camera",), "Camera not working", "Camera replacement"),
    (("water", "pani", "geela"), "Water damage", "Motherboard repair"),
    (("motherboard", "board"), "Motherboard issue", "Motherboard repair"),
    (("speaker", "awaaz"), "Speaker issue", "Speaker replacement"),
    (("mic", "microphone"), "Microphone issue", "Microphone replacement"),
    (("software", "hang", "update"), "Software issue", "Software reset"),
    (("button", "power"), "Button issue", "Button replacement"),
]

NAME_STOPWORDS = {
    "hai", "he", "is", "ka", "ki", "ko", "phone", "mobile", "number",
    "customer", "mera", "naam", "name", "advance", "total",
}


def extract_phone(text: str) -> Optional[str]:
    compact = re.sub(r"[\s\-()]", "", text)
    match = re.search(r"(?:\+?91)?(\d{10})(?!\d)", compact)
    if not match:
        return None
    digits = match.group(1)
    return digits if len(digits) == 10 else None


def extract_device(text: str) -> Optional[str]:
    lowered = text.lower()
    for brand in sorted(DEVICE_BRANDS, key=len, reverse=True):
        index = lowered.find(brand)
        if index == -1:
            continue

        raw_brand = text[index : index + len(brand)]
        base = BRAND_DISPLAY.get(brand, raw_brand.title())
        after = text[index + len(brand) :]
        model_tokens = []
        for token in re.split(r"\s+", after.strip())[:5]:
            clean = re.sub(r"[^A-Za-z0-9+]", "", token)
            if not clean:
                break
            if clean.lower() in DEVICE_STOPWORDS:
                break
            if re.fullmatch(r"\d{4,}", clean):
                break
            model_tokens.append(clean)
            if len(model_tokens) == 3:
                break

        return f"{base} {' '.join(model_tokens)}".strip()
    return None


def extract_money(
    text: str, ignore_numbers: Optional[set[int]] = None
) -> tuple[Optional[float], Optional[float]]:
    ignore_numbers = ignore_numbers or set()
    amount: Optional[float] = None
    paid: Optional[float] = None

    for match in re.finditer(
        r"(advance|paid|diya|diye|deposit)\D{0,12}(\d{2,6})", text, re.I
    ):
        paid = float(match.group(2))
    for match in re.finditer(
        r"(\d{2,6})\s*(?:rupaye?|rupees?|rs\.?)?\s*(advance|paid|diya|diye|deposit)",
        text,
        re.I,
    ):
        paid = float(match.group(1))
    for match in re.finditer(
        r"(total|amount|bill|charge|cost|price)\D{0,12}(\d{2,6})", text, re.I
    ):
        amount = float(match.group(2))

    numbers: list[float] = []
    for raw in re.findall(r"(?<!\d)(\d{2,6})(?!\d)", text):
        value = float(raw)
        if value > 200000 or 1990 <= value <= 2100:
            continue
        if int(value) in ignore_numbers:
            continue
        if value not in numbers:
            numbers.append(value)

    used = {value for value in (amount, paid) if value is not None}
    candidates = [value for value in numbers if value not in used]

    if amount is None and paid is None:
        if len(candidates) >= 2:
            first, second = candidates[0], candidates[1]
            amount, paid = max(first, second), min(first, second)
        elif candidates:
            amount = candidates[0]
    elif amount is None and candidates:
        bigger = [value for value in candidates if paid is None or value > paid]
        if bigger:
            amount = max(bigger)
    elif paid is None and candidates:
        paid = min(candidates)

    if amount is not None and paid is not None and paid > amount:
        amount, paid = paid, amount
    return amount, paid


def extract_issue(text: str) -> tuple[Optional[str], Optional[str]]:
    lowered = text.lower()
    for keywords, issue, fix in ISSUE_RULES:
        if any(keyword in lowered for keyword in keywords):
            return issue, fix
    return None, None


def extract_name(text: str) -> Optional[str]:
    match = re.search(
        r"(?:name is|naam|naam hai|customer(?: name)?|mera naam)\s+"
        r"([A-Za-z][a-z]+(?:\s+[A-Za-z][a-z]+){0,2})",
        text,
        re.I,
    )
    if not match:
        # "Rahul Sharma ka Samsung..." — a leading name before ka/ki/ke.
        match = re.search(
            r"^([A-Z][a-z]+(?:\s+[A-Z][a-z]+){0,1})\s+(?:ka|ki|ke)\b", text
        )
    if not match:
        return None
    words = [word for word in match.group(1).split() if word.lower() not in NAME_STOPWORDS]
    if not words:
        return None
    return " ".join(word.capitalize() for word in words[:3])


def extract_due(text: str) -> Optional[str]:
    lowered = text.lower()
    today = datetime.now()

    if "parso" in lowered:
        return (today + timedelta(days=2)).strftime("%d %b %Y")
    if "kal" in lowered:
        return (today + timedelta(days=1)).strftime("%d %b %Y")
    if "aaj" in lowered or "today" in lowered:
        return today.strftime("%d %b %Y")

    match = re.search(
        r"(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*",
        lowered,
    )
    if match:
        try:
            parsed = datetime.strptime(
                f"{match.group(1)} {match.group(2)} {today.year}", "%d %b %Y"
            )
            return parsed.strftime("%d %b %Y")
        except ValueError:
            return None
    return None


def normalize_fields(raw: dict) -> dict:
    fields: dict = {}
    for key in ("name", "phone", "device", "issue", "fix"):
        value = raw.get(key)
        if isinstance(value, str) and value.strip() and value.strip().lower() not in {"null", "none", "unknown"}:
            fields[key] = value.strip()
    for key in ("amount", "paid"):
        value = raw.get(key)
        try:
            if value is not None:
                fields[key] = float(value)
        except (TypeError, ValueError):
            pass
    due = raw.get("due")
    if isinstance(due, str) and due.strip():
        fields["due"] = due.strip()
    return fields


def parse_with_rules(text: str) -> dict:
    phone = extract_phone(text)
    text_without_phone = text.replace(phone, " ") if phone else text
    device = extract_device(text)
    model_numbers = {int(value) for value in re.findall(r"\d+", device or "")}
    amount, paid = extract_money(text_without_phone, model_numbers)
    issue, fix = extract_issue(text)

    fields = {
        "name": extract_name(text),
        "phone": phone,
        "device": device,
        "issue": issue,
        "fix": fix,
        "amount": amount,
        "paid": paid,
        "due": extract_due(text),
    }
    return normalize_fields(fields)


def parse_with_openai(text: str) -> dict:
    import urllib.request

    prompt = (
        "Extract repair-shop job details from this customer note, which may be in "
        "Hindi, Hinglish or English. Return ONLY a JSON object with keys: "
        'name (string), phone (10 digits), device (e.g. "iPhone 13"), '
        "issue, fix, amount (number, total price), paid (number, advance paid), "
        'due (date as "DD Mon YYYY"). Use null for anything unknown.\n\n'
        f"Note: {text}"
    )
    payload = {
        "model": OPENAI_MODEL,
        "temperature": 0,
        "response_format": {"type": "json_object"},
        "messages": [
            {"role": "system", "content": "You extract structured data. Reply with JSON only."},
            {"role": "user", "content": prompt},
        ],
    }
    request = urllib.request.Request(
        "https://api.openai.com/v1/chat/completions",
        data=json.dumps(payload).encode(),
        headers={
            "Authorization": f"Bearer {OPENAI_API_KEY}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=20) as response:
        data = json.loads(response.read())
    content = data["choices"][0]["message"]["content"]
    return normalize_fields(json.loads(content))


class ParseJobRequest(BaseModel):
    text: str = Field(min_length=1, max_length=2000)



class LoginRequest(BaseModel):
    username: str = Field(min_length=1)
    password: str = Field(min_length=1)


class JobCreate(BaseModel):
    name: str = Field(min_length=1)
    phone: str = Field(pattern=r"^\d{10}$")
    device: str = Field(min_length=1)
    issue: str = Field(min_length=1)
    fix: str = ""
    status: str = "Pending"
    amount: float = Field(gt=0)
    paid: float = Field(default=0, ge=0)
    due: str = Field(min_length=1)


class JobUpdate(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1)
    phone: Optional[str] = Field(default=None, pattern=r"^\d{10}$")
    device: Optional[str] = Field(default=None, min_length=1)
    issue: Optional[str] = Field(default=None, min_length=1)
    fix: Optional[str] = None
    status: Optional[str] = None
    amount: Optional[float] = Field(default=None, gt=0)
    paid: Optional[float] = Field(default=None, ge=0)
    due: Optional[str] = Field(default=None, min_length=1)


class StatusUpdate(BaseModel):
    status: str


class PaymentCreate(BaseModel):
    amount: float = Field(gt=0)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()
    with get_db() as conn:
        seed_demo(conn)
    yield


app = FastAPI(title="KaamFlow AI API", version="0.1.0", lifespan=lifespan)

@app.middleware("http")
async def require_auth(request: Request, call_next):
    path = request.url.path
    public_paths = ("/api/health", "/api/auth/login")
    is_protected = path.startswith("/api") and path not in public_paths

    if is_protected and request.method != "OPTIONS":
        header = request.headers.get("authorization", "")
        token = header[7:] if header.startswith("Bearer ") else ""
        if not token or verify_token(token) is None:
            return JSONResponse(status_code=401, content={"detail": "Not authenticated"})

    return await call_next(request)


# Added after the auth middleware so CORS headers are applied to 401 responses too.
LOCAL_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:4173",
]
EXTRA_ORIGINS = [
    origin.strip()
    for origin in os.getenv("KAAMFLOW_CORS_ORIGINS", "").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=[*LOCAL_ORIGINS, *EXTRA_ORIGINS],
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1):\d+",
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
def health() -> dict:
    return {"status": "ok", "time": utc_now_iso()}


@app.post("/api/auth/login")
def login(body: LoginRequest) -> dict:
    username_ok = hmac.compare_digest(body.username, AUTH_USERNAME)
    password_ok = hmac.compare_digest(body.password, AUTH_PASSWORD)
    if not (username_ok and password_ok):
        raise HTTPException(status_code=401, detail="Invalid username or password")
    return {
        "access_token": create_token(body.username),
        "token_type": "bearer",
        "username": body.username,
    }


@app.get("/api/auth/me")
def current_user(request: Request) -> dict:
    header = request.headers.get("authorization", "")
    token = header[7:] if header.startswith("Bearer ") else ""
    return {"username": verify_token(token)}


@app.post("/api/parse-job")
def parse_job(body: ParseJobRequest) -> dict:
    text = body.text.strip()
    if OPENAI_API_KEY:
        try:
            fields = parse_with_openai(text)
            if fields:
                return {"source": "ai", "fields": fields}
        except Exception:
            # Fall back to local rules if the AI call fails for any reason.
            pass
    return {"source": "rules", "fields": parse_with_rules(text)}


@app.get("/api/jobs")
def list_jobs(
    status: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
) -> list[dict]:
    query = "SELECT * FROM jobs"
    clauses = []
    params: list[str] = []

    if status and status != "All":
        if status not in STATUSES:
            raise HTTPException(status_code=400, detail=f"Unknown status: {status}")
        clauses.append("status = ?")
        params.append(status)

    if search:
        like = f"%{search}%"
        clauses.append("(name LIKE ? OR phone LIKE ? OR device LIKE ? OR issue LIKE ?)")
        params.extend([like, like, like, like])

    if clauses:
        query += " WHERE " + " AND ".join(clauses)
    query += " ORDER BY created_at DESC"

    with get_db() as conn:
        rows = conn.execute(query, params).fetchall()
    return [row_to_job(row) for row in rows]


@app.get("/api/jobs/{job_id}")
def get_job(job_id: str) -> dict:
    with get_db() as conn:
        row = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
    if row is None:
        raise HTTPException(status_code=404, detail="Job not found")
    return row_to_job(row)


@app.post("/api/jobs", status_code=201)
def create_job(job: JobCreate) -> dict:
    if job.status not in STATUSES:
        raise HTTPException(status_code=400, detail=f"Unknown status: {job.status}")
    if job.paid > job.amount:
        raise HTTPException(status_code=400, detail="Advance cannot be more than the total amount")

    with get_db() as conn:
        job_id = next_job_id(conn)
        conn.execute(
            """
            INSERT INTO jobs (id, name, phone, device, issue, fix, status, amount, paid, due, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                job_id,
                job.name,
                job.phone,
                job.device,
                job.issue,
                job.fix,
                job.status,
                job.amount,
                job.paid,
                job.due,
                utc_now_iso(),
            ),
        )
        row = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
    return row_to_job(row)


@app.put("/api/jobs/{job_id}")
def update_job(job_id: str, job: JobUpdate) -> dict:
    updates = job.model_dump(exclude_unset=True)
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")
    if "status" in updates and updates["status"] not in STATUSES:
        raise HTTPException(status_code=400, detail=f"Unknown status: {updates['status']}")

    with get_db() as conn:
        row = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Job not found")

        amount = updates.get("amount", row["amount"])
        paid = updates.get("paid", row["paid"])
        if paid > amount:
            raise HTTPException(status_code=400, detail="Paid cannot be more than the total amount")

        assignments = ", ".join(f"{field} = ?" for field in updates)
        conn.execute(
            f"UPDATE jobs SET {assignments} WHERE id = ?",
            (*updates.values(), job_id),
        )
        row = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
    return row_to_job(row)


@app.patch("/api/jobs/{job_id}/status")
def update_status(job_id: str, body: StatusUpdate) -> dict:
    if body.status not in STATUSES:
        raise HTTPException(status_code=400, detail=f"Unknown status: {body.status}")

    with get_db() as conn:
        cursor = conn.execute("UPDATE jobs SET status = ? WHERE id = ?", (body.status, job_id))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Job not found")
        row = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
    return row_to_job(row)


@app.post("/api/jobs/{job_id}/payments")
def add_payment(job_id: str, body: PaymentCreate) -> dict:
    with get_db() as conn:
        row = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
        if row is None:
            raise HTTPException(status_code=404, detail="Job not found")

        balance = row["amount"] - row["paid"]
        if body.amount > balance:
            raise HTTPException(
                status_code=400,
                detail=f"Payment exceeds balance of {balance:.2f}",
            )

        conn.execute("UPDATE jobs SET paid = paid + ? WHERE id = ?", (body.amount, job_id))
        row = conn.execute("SELECT * FROM jobs WHERE id = ?", (job_id,)).fetchone()
    return row_to_job(row)


@app.delete("/api/jobs/{job_id}", status_code=204)
def delete_job(job_id: str) -> None:
    with get_db() as conn:
        cursor = conn.execute("DELETE FROM jobs WHERE id = ?", (job_id,))
        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Job not found")


@app.post("/api/reset-demo")
def reset_demo() -> list[dict]:
    with get_db() as conn:
        seed_demo(conn, force=True)
        rows = conn.execute("SELECT * FROM jobs ORDER BY id").fetchall()
    return [row_to_job(row) for row in rows]


@app.get("/api/stats")
def stats() -> dict:
    with get_db() as conn:
        jobs = conn.execute("SELECT * FROM jobs").fetchall()

    total_jobs = len(jobs)
    active_jobs = sum(1 for job in jobs if job["status"] != "Delivered")
    collected = sum(job["paid"] for job in jobs)
    pending = sum(job["amount"] - job["paid"] for job in jobs)

    return {
        "totalJobs": total_jobs,
        "activeJobs": active_jobs,
        "inProgress": sum(1 for job in jobs if job["status"] == "In Progress"),
        "ready": sum(1 for job in jobs if job["status"] == "Ready"),
        "collected": collected,
        "pending": pending,
        "unpaidJobs": sum(1 for job in jobs if job["paid"] < job["amount"]),
    }
