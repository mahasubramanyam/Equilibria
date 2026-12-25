"""Optional Locust load test — alternative to scripts/load_test.py.
pip install locust && locust -f scripts/locustfile.py --host http://localhost:8000
"""
from locust import HttpUser, task, between

class PricingUser(HttpUser):
    wait_time = between(0.05, 0.3)
    @task(weight=8)
    def predict(self):
        self.client.post("/predict", json={"zone_id":"downtown","demand_15m":120,"supply_drivers":40,"hour":18,"weather":"rain"})
    @task(weight=1)
    def health(self):
        self.client.get("/health")
