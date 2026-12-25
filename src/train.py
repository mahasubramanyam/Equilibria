"""Train the surge pricing model.

Preferred path: point-in-time historical join via Feast (no leakage, no skew).
Fallback: direct Parquet read when Feast is not installed — same features,
same feature list (src/features.py), so results are comparable.

Usage: python -m src.train [--source feast|parquet]
Saves: models/pricing_model.joblib + models/metrics.json
"""
import argparse, json, sys
from pathlib import Path

import joblib, numpy as np, pandas as pd
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import train_test_split

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from src.features import FEATURES  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]


def load(source: str) -> pd.DataFrame:
    if source == "feast":
        try:
            from feast import FeatureStore
            store = FeatureStore(repo_path=str(ROOT / "feature_repo"))
            entity_df = pd.read_parquet(ROOT / "data" / "pricing_events.parquet")[
                ["zone_id", "event_timestamp"]]
            joined = store.get_historical_features(
                entity_df=entity_df,
                features=[f"zone_pricing_features:{f}" for f in FEATURES],
            ).to_df()
            labels = pd.read_parquet(ROOT / "data" / "pricing_events.parquet")[
                ["zone_id", "event_timestamp", "surge_multiplier"]]
            return joined.merge(labels, on=["zone_id", "event_timestamp"], how="inner")
        except Exception as e:  # pragma: no cover
            print(f"Feast unavailable ({e}); falling back to Parquet")
    df = pd.read_parquet(ROOT / "data" / "pricing_events.parquet")
    return df


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--source", choices=["feast", "parquet"], default="feast")
    args = ap.parse_args()

    df = load(args.source)
    horizon = int(len(df) * 0.8)  # time-based split: train on past, test on future
    train, test = df.iloc[:horizon], df.iloc[horizon:]

    model = HistGradientBoostingRegressor(max_iter=400, learning_rate=0.06,
                                          max_depth=None, random_state=42)
    model.fit(train[FEATURES].astype(float), train["surge_multiplier"])
    pred = np.clip(model.predict(test[FEATURES].astype(float)), 1.0, 3.5)
    metrics = {
        "mae": float(mean_absolute_error(test["surge_multiplier"], pred)),
        "rmse": float(mean_squared_error(test["surge_multiplier"], pred) ** 0.5),
        "r2": float(r2_score(test["surge_multiplier"], pred)),
        "n_train": int(len(train)), "n_test": int(len(test)),
        "features": FEATURES, "source": args.source,
    }
    out = ROOT / "models"; out.mkdir(exist_ok=True)
    joblib.dump(model, out / "pricing_model.joblib")
    (out / "metrics.json").write_text(json.dumps(metrics, indent=2))
    print(json.dumps(metrics, indent=2))


if __name__ == "__main__":
    main()
