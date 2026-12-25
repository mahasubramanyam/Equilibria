import sys; sys.path.insert(0, ".")
def test_generate():
    from scripts.generate_data import generate
    df = generate(n=2000)
    assert len(df) == 2000
    assert df["surge_multiplier"].between(1.0, 3.5).all()
    assert (df["optimal_price"] > 0).all()
    assert set(df["zone_id"]) >= {"downtown"}
