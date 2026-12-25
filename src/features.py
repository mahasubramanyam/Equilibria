"""Shared feature logic — single source of truth for training AND serving.

Both src/train.py and api/main.py import compute_features() so the model
never sees a different definition at serving time (no training-serving skew).
"""
import math
W_PEN = {"clear": 0.0, "rain": 0.12, "storm": 0.35, "snow": 0.25}
FEATURES = ["demand_15m","supply_drivers","demand_supply_ratio","supply_ratio",
            "hour","is_weekend","weather_severity","avg_wait_min","surge_momentum","base_price"]

def compute_features(demand_15m, supply_drivers, hour=12.0, is_weekend=0, weather="clear", base_price=14.0, surge_momentum=0.0):
    demand_15m = float(max(demand_15m, 0)); supply_drivers = float(max(supply_drivers, 1))
    ratio = demand_15m / supply_drivers
    w = W_PEN.get(weather, 0.0)
    return {
        "demand_15m": demand_15m, "supply_drivers": supply_drivers,
        "demand_supply_ratio": round(ratio, 4),
        "supply_ratio": round(supply_drivers / max(demand_15m, 1), 4),
        "hour": float(hour), "is_weekend": int(is_weekend),
        "weather_severity": w,
        "avg_wait_min": round(2 + ratio*1.8 + w*4, 2),
        "surge_momentum": float(surge_momentum), "base_price": float(base_price),
    }
