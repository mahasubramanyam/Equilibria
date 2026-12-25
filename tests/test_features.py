import sys; sys.path.insert(0, ".")
from src.features import compute_features, FEATURES
def test_ratio():
    f = compute_features(100, 50)
    assert f["demand_supply_ratio"] == 2.0 and f["supply_ratio"] == 0.5
def test_all_features():
    f = compute_features(50, 80, weather="rain")
    assert set(FEATURES) <= set(f) and f["weather_severity"] == 0.12
