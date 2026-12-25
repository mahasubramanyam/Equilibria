"""Feast definitions — ONE definition serves training (offline) and serving (Redis online).

Install: pip install feast
Apply:   cd feature_repo && feast apply
"""
from datetime import timedelta
from feast import Entity, FeatureService, FeatureView, Field, FileSource, PushSource
from feast.types import Float32, Int64, String

zone = Entity(name="zone", join_keys=["zone_id"], description="Ride-hailing pricing zone")

pricing_source = FileSource(
    name="pricing_features_source",
    path="data/pricing_features.parquet",
    timestamp_field="event_timestamp",
    created_timestamp_column="created_timestamp",
)

pricing_view = FeatureView(
    name="zone_pricing_features",
    entities=[zone],
    ttl=timedelta(days=7),
    schema=[
        Field(name="demand_15m", dtype=Float32),
        Field(name="supply_drivers", dtype=Int64),
        Field(name="demand_supply_ratio", dtype=Float32),
        Field(name="supply_ratio", dtype=Float32),
        Field(name="hour", dtype=Float32),
        Field(name="is_weekend", dtype=Int64),
        Field(name="weather", dtype=String),
        Field(name="weather_severity", dtype=Float32),
        Field(name="avg_wait_min", dtype=Float32),
        Field(name="surge_momentum", dtype=Float32),
        Field(name="base_price", dtype=Float32),
    ],
    mode="pst",
    source=pricing_source,
)

pricing_service = FeatureService(
    name="zone_pricing_service",
    features=[pricing_view],
)
