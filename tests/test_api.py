import sys; sys.path.insert(0, ".")
from fastapi.testclient import TestClient
from api.main import app
client = TestClient(app)

def test_predict():
    r = client.post("/predict", json={"zone_id": "downtown", "demand_15m": 120, "supply_drivers": 40, "hour": 18, "weather": "rain"})
    assert r.status_code == 200
    b = r.json()
    assert b["surge_multiplier"] >= 1.0 and b["recommended_price"] > b["base_price"]
    assert "total_ms" in b["latency_breakdown_ms"]

def test_health_ready_metrics():
    assert client.get("/health").json()["status"] == "ok"
    assert client.get("/ready").status_code == 200
    m = client.get("/metrics").text
    assert "equilibria_requests_total" in m
