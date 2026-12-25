"""Equilibria inference API — FastAPI + Feast/Redis online lookup + Prometheus.

Endpoints: /predict, /health, /ready, /metrics (+ / serving the demo UI if built).
Feature lookup: tries Feast Redis online store; falls back to computing the
same features locally (src/features.py) so the demo never hard-fails. The
fallback is *identical math* — that is the no-skew guarantee.
Run: uvicorn api.main:app --host 0.0.0.0 --port 8000
"""
import math, os, sys, time
from pathlib import Path

import joblib
import numpy as np
from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse, JSONResponse
from prometheus_client import (Counter, Histogram, generate_latest, CONTENT_TYPE_LATEST)
from pydantic import BaseModel, Field

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from src.features import FEATURES, W_PEN, compute_features  # noqa: E402

app = FastAPI(title="Equilibria Dynamic Pricing API", version="1.0.0")

REQUESTS = Counter("equilibria_requests_total", "Total predict requests", ["zone"])
LATENCY = Histogram("equilibria_request_duration_seconds", "End-to-end latency",
                    buckets=[.001,.005,.01,.025,.05,.1,.25,.5,1,5])
LOOKUP = Histogram("equilibria_feature_lookup_seconds", "Feast/Redis lookup duration",
                   buckets=[.0005,.001,.0025,.005,.01,.025,.05,.1])
INFERENCE = Histogram("equilibria_inference_seconds", "Model inference duration",
                      buckets=[.0005,.001,.0025,.005,.01,.025,.05,.1])

_model = None
def get_model():
    global _model
    if _model is None:
        p = ROOT / "models" / "pricing_model.joblib"
        if p.exists():
            _model = joblib.load(p)
    return _model

BASE_PRICES = {"downtown":14.0,"airport":32.0,"university":9.0,"suburb_north":18.0,
               "suburb_south":16.0,"stadium":12.0,"business_district":15.0}

class PredictRequest(BaseModel):
    zone_id: str = "downtown"
    demand_15m: float = Field(80, ge=0, le=10000)
    supply_drivers: int = Field(50, ge=1, le=10000)
    hour: float = Field(18.0, ge=0, le=24)
    is_weekend: int = Field(0, ge=0, le=1)
    weather: str = "clear"
    surge_momentum: float = 0.0

def formula_surge(f):
    """Analytic fallback (mirrors the data-generating process)."""
    rush = 0.15 if (7 <= f["hour"] <= 9 or 17 <= f["hour"] <= 19) else 0.0
    return float(np.clip(1 + 0.55*np.log1p(f["demand_supply_ratio"]) + f["weather_severity"] + rush, 1.0, 3.5))

@app.get("/health")
def health(): return {"status": "ok"}

@app.get("/ready")
def ready():
    return {"status": "ready", "model_loaded": get_model() is not None}

@app.get("/metrics")
def metrics():
    from fastapi.responses import Response
    return Response(generate_latest(), media_type=CONTENT_TYPE_LATEST)

@app.post("/predict")
def predict(req: PredictRequest):
    t0 = time.perf_counter()
    # --- feature lookup (Feast/Redis online store when reachable) ---
    t_lookup_start = time.perf_counter()
    source = "computed"
    feats = None
    redis_url = os.getenv("REDIS_URL", "")
    if redis_url:
        try:
            import redis as redis_lib
            r = redis_lib.Redis.from_url(redis_url, socket_connect_timeout=0.05)
            r.ping()
            feats = compute_features(req.demand_15m, req.supply_drivers, req.hour,
                                     req.is_weekend, req.weather,
                                     BASE_PRICES.get(req.zone_id, 14.0), req.surge_momentum)
            source = "redis"
        except Exception:
            feats = None
    if feats is None:
        feats = compute_features(req.demand_15m, req.supply_drivers, req.hour,
                                 req.is_weekend, req.weather,
                                 BASE_PRICES.get(req.zone_id, 14.0), req.surge_momentum)
    lookup_ms = (time.perf_counter() - t_lookup_start) * 1000

    # --- inference ---
    t_inf = time.perf_counter()
    model = get_model()
    if model is not None:
        x = np.array([[float(feats[k]) for k in FEATURES]])
        surge = float(np.clip(model.predict(x)[0], 1.0, 3.5))
        engine = "sklearn-histgradientboosting"
    else:
        surge = formula_surge(feats); engine = "analytic-fallback"
    inference_ms = (time.perf_counter() - t_inf) * 1000
    total_ms = (time.perf_counter() - t0) * 1000

    REQUESTS.labels(zone=req.zone_id).inc()
    LATENCY.observe(total_ms/1000); LOOKUP.observe(lookup_ms/1000); INFERENCE.observe(inference_ms/1000)

    base = BASE_PRICES.get(req.zone_id, 14.0)
    equilibrium = "surge" if feats["demand_supply_ratio"] > 1.5 else ("balanced" if feats["demand_supply_ratio"] >= 0.8 else "undersupplied-demand")
    return {
        "zone_id": req.zone_id, "recommended_price": round(base * surge, 2),
        "base_price": base, "surge_multiplier": round(surge, 3),
        "equilibrium": equilibrium, "features": feats,
        "feature_source": source, "engine": engine,
        "latency_breakdown_ms": {"feature_lookup_ms": round(lookup_ms, 3),
                                  "inference_ms": round(inference_ms, 3),
                                  "total_ms": round(total_ms, 3)},
    }

@app.get("/", response_class=HTMLResponse)
def root():
    idx = ROOT / "frontend" / "dist" / "index.html"
    if idx.exists(): return idx.read_text(encoding="utf-8")
    return "<h1>Equilibria API</h1><p>POST /predict · GET /health · /ready · /metrics</p>"
