def test_health_is_public(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json()["status"] == "ok"


def test_jobs_require_login(client):
    response = client.get("/api/jobs")
    assert response.status_code == 401


def test_login_rejects_wrong_password(client):
    response = client.post(
        "/api/auth/login", json={"username": "shivam", "password": "wrong"}
    )
    assert response.status_code == 401


def test_login_and_list_jobs(client, auth_headers):
    response = client.get("/api/jobs", headers=auth_headers)
    assert response.status_code == 200
    jobs = response.json()
    assert len(jobs) == 5
    assert jobs[0]["id"].startswith("KF")
