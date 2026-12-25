"""Generate realistic ride-hailing dynamic-pricing dataset.

Formula (ground truth the model learns):
 demand_ratio = demand_15m / max(supply,1)
 surge = clip(1 + 0.45*log1p(demand_ratio) + weather_penalty + rush_penalty, 1.0, 3.5)
 price = round(base_price * surge, 2)
Writes data/pricing_events.parquet + .csv sample.
"""
import numpy as np, pandas as pd
from pathlib import Path

REGIONS = {"downtown": 14.0, "airport": 32.0, "university": 9.0, "suburb_north": 18.0, "suburb_south": 16.0, "stadium": 12.0, "business_district": 15.0}
WEATHERS = ["clear", "rain", "storm", "snow"]
W_PEN = {"clear": 0.0, "rain": 0.12, "storm": 0.35, "snow": 0.25}

def generate(n=50000, seed=42):
    rng = np.random.default_rng(seed)
    zones = list(REGIONS)
    zone = rng.choice(zones, n, p=[.22,.12,.14,.14,.14,.08,.16])
    ts = pd.date_range("2024-01-01", periods=n, freq="3min") + pd.to_timedelta(rng.integers(0,180,n), unit="s")
    hour = ts.hour + ts.minute/60.0
    # rush-hour demand waves + zone popularity + noise
    rush = 1 + 0.9*np.exp(-((hour-8)**2)/2) + 1.2*np.exp(-((hour-18)**2)/4.5) + 0.6*np.exp(-((hour-22)**2)/2)
    base_rate = np.array([REGIONS[z] for z in zone])
    demand_15m = np.maximum(5, (base_rate * rush * rng.lognormal(0,0.35,n))).round(1)
    weather_idx = rng.choice(len(WEATHERS), n, p=[.6,.25,.07,.08])
    weather = np.array(WEATHERS)[weather_idx]
    supply = np.maximum(2, np.round(demand_15m * rng.uniform(0.35,1.6,n) * (1 - np.array([W_PEN[w] for w in weather])*0.4))).astype(int)
    demand_ratio = demand_15m / supply
    w_pen = np.array([W_PEN[w] for w in weather])
    rush_pen = np.where(((hour>=7)&(hour<=9))|((hour>=17)&(hour<=19)), 0.15, 0.0)
    surge = np.clip(1 + 0.55*np.log1p(demand_ratio) + w_pen + rush_pen, 1.0, 3.5).round(3)
    df = pd.DataFrame({
        "event_timestamp": ts, "zone_id": zone, "hour": hour.round(2),
        "is_weekend": (ts.dayofweek>=5).astype(int),
        "demand_15m": demand_15m, "supply_drivers": supply,
        "demand_supply_ratio": demand_ratio.round(3),
        "supply_ratio": (supply/np.maximum(demand_15m,1)).round(3),
        "weather": weather, "weather_severity": w_pen,
        "avg_wait_min": np.round(2 + demand_ratio*1.8 + w_pen*4, 2),
        "base_price": base_rate, "surge_multiplier": surge,
        "optimal_price": np.round(base_rate*surge, 2),
        "completed_rides": np.maximum(0, np.round(demand_15m*rng.uniform(.6,.95,n))).astype(int),
    })
    df["surge_momentum"] = df.groupby("zone_id")["demand_supply_ratio"].diff().fillna(0).round(3)
    return df.sort_values("event_timestamp").reset_index(drop=True)

if __name__ == "__main__":
    out = Path(__file__).resolve().parents[1] / "data"; out.mkdir(exist_ok=True)
    df = generate()
    df.to_parquet(out/"pricing_events.parquet", index=False)
    df.head(2000).to_csv(out/"pricing_events_sample.csv", index=False)
    print(df.describe(include="all").to_string()); print(f"Wrote {len(df)} rows -> data/pricing_events.parquet")
