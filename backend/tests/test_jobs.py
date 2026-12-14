def test_create_job(client, auth_headers):
    payload = {
        "name": "Rohan Das",
        "phone": "9999999999",
        "device": "Pixel 8",
        "issue": "Screen broken",
        "fix": "Display replacement",
        "amount": 7000,
        "paid": 1000,
        "due": "20 Dec 2026",
    }
    response = client.post("/api/jobs", json=payload, headers=auth_headers)
    assert response.status_code == 201
    data = response.json()
    assert data["id"] == "KF006"
    assert data["name"] == "Rohan Das"
    assert data["status"] == "Pending"

    listing = client.get("/api/jobs", headers=auth_headers).json()
    assert len(listing) == 6


def test_update_status(client, auth_headers):
    response = client.patch(
        "/api/jobs/KF001/status", json={"status": "Ready"}, headers=auth_headers
    )
    assert response.status_code == 200
    assert response.json()["status"] == "Ready"


def test_record_payment(client, auth_headers):
    response = client.post(
        "/api/jobs/KF001/payments", json={"amount": 500}, headers=auth_headers
    )
    assert response.status_code == 200
    assert response.json()["paid"] == 2500


def test_payment_cannot_exceed_balance(client, auth_headers):
    response = client.post(
        "/api/jobs/KF001/payments", json={"amount": 999999}, headers=auth_headers
    )
    assert response.status_code == 400
