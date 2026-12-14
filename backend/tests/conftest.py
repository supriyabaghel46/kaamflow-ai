from __future__ import annotations

import os
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

# Point the app at a fresh temp DB before importing main.
_tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
_tmp.close()
os.environ["KAAMFLOW_DB"] = _tmp.name
os.environ["KAAMFLOW_USERNAME"] = "shivam"
os.environ["KAAMFLOW_PASSWORD"] = "kaamflow123"
os.environ["KAAMFLOW_SECRET"] = "test-secret"

import main  # noqa: E402

main.DB_PATH = _tmp.name


@pytest.fixture(autouse=True)
def fresh_db():
    # Each test starts with a clean database and the demo jobs.
    if Path(main.DB_PATH).exists():
        Path(main.DB_PATH).unlink()
    main.init_db()
    with main.get_db() as conn:
        main.seed_demo(conn)
    yield


@pytest.fixture()
def client():
    with TestClient(main.app) as client:
        yield client


@pytest.fixture()
def auth_headers(client):
    response = client.post(
        "/api/auth/login", json={"username": "shivam", "password": "kaamflow123"}
    )
    assert response.status_code == 200
    token = response.json()["access_token"]
    return {"Authorization": f"Bearer {token}"}
