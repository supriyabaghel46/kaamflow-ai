def test_parse_job_with_rules(client, auth_headers):
    response = client.post(
        "/api/parse-job",
        json={"text": "Bhaiya iPhone 13 ka screen toot gaya, advance 2000 liya hai"},
        headers=auth_headers,
    )
    assert response.status_code == 200
    data = response.json()
    assert data["source"] == "rules"
    assert data["fields"]["device"] == "iPhone 13"
    assert data["fields"]["issue"] == "Screen broken"
    assert data["fields"]["paid"] == 2000.0
