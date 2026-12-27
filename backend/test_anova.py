import pytest
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

def test_anova_options():
    res = client.get("/api/anova/options")
    assert res.status_code == 200, f"Failed: {res.text}"
    data = res.json()
    assert "datasets" in data
    dataset_ids = [d["id"] for d in data["datasets"]]
    assert "rossmann" in dataset_ids
    assert "educational" in dataset_ids

def test_anova_educational_dataset():
    payload = {
        "dataset": "educational",
        "response_column": "WeeklySales",
        "group_column": "Campaign",
        "alpha": 0.05,
        "open_only": False
    }
    res = client.post("/api/anova", json=payload)
    assert res.status_code == 200, f"Failed: {res.text}"
    data = res.json()

    assert data["is_educational"] is True
    assert data["dataset_name"] == "Educational Benchmark: Retail Merchandising Campaign Lift"
    assert data["cleaning_summary"]["analyzed_rows"] == 90

    # 3 groups of 30
    assert len(data["group_stats"]) == 3
    for g in data["group_stats"]:
        assert g["n"] == 30
        assert g["ci_lower"] < g["mean"] < g["ci_upper"]

    # Table arithmetic consistency
    table = {row["source"]: row for row in data["anova_table"]}
    ssb = table["Between Groups (Factor)"]["ss"]
    ssw = table["Within Groups (Residual / Error)"]["ss"]
    sst = table["Total"]["ss"]
    assert abs((ssb + ssw) - sst) < 0.01

    df_b = table["Between Groups (Factor)"]["df"]
    df_w = table["Within Groups (Residual / Error)"]["df"]
    df_tot = table["Total"]["df"]
    assert df_b == 2
    assert df_w == 87
    assert df_tot == 89

    msb = table["Between Groups (Factor)"]["ms"]
    msw = table["Within Groups (Residual / Error)"]["ms"]
    assert abs(msb - (ssb / df_b)) < 0.01
    assert abs(msw - (ssw / df_w)) < 0.01

    f_stat = data["f_statistic"]
    assert abs(f_stat - (msb / msw)) < 0.01
    assert data["p_value"] < 0.05
    assert data["decision"] == "Reject H0"

    # Tukey HSD pairwise
    assert len(data["post_hoc_tukey"]) == 3
    for comp in data["post_hoc_tukey"]:
        assert comp["ci_lower"] < comp["mean_diff"] < comp["ci_upper"]

    # Diagnostics
    diag = data["diagnostics"]
    assert diag["levene_stat"] is not None
    assert diag["normality_stat"] is not None
    assert diag["repeated_measures_warning"] is None

def test_anova_rossmann_store_type():
    payload = {
        "dataset": "rossmann",
        "response_column": "Sales",
        "group_column": "StoreType",
        "alpha": 0.05,
        "open_only": True
    }
    res = client.post("/api/anova", json=payload)
    assert res.status_code == 200, f"Failed: {res.text}"
    data = res.json()

    assert data["is_educational"] is False
    assert data["cleaning_summary"]["analyzed_rows"] == 844392
    assert data["cleaning_summary"]["excluded_closed_stores"] > 100000
    assert len(data["group_stats"]) == 4

    # Warnings for real observational data
    assert data["diagnostics"]["repeated_measures_warning"] is not None
    assert "CRITICAL INDEPENDENCE WARNING" in data["diagnostics"]["repeated_measures_warning"]
    assert data["diagnostics"]["sample_size_warning"] is not None
    assert data["decision"] == "Reject H0"

    # 4 groups -> 6 pairwise Tukey comparisons
    assert len(data["post_hoc_tukey"]) == 6

def test_anova_rossmann_promo():
    payload = {
        "dataset": "rossmann",
        "response_column": "Sales",
        "group_column": "Promo",
        "alpha": 0.01,
        "open_only": True
    }
    res = client.post("/api/anova", json=payload)
    assert res.status_code == 200, f"Failed: {res.text}"
    data = res.json()

    assert len(data["group_stats"]) == 2
    # For k = 2, post-hoc pairwise Tukey is omitted since 2-group ANOVA F-test is equivalent to two-sample t-test
    assert len(data["post_hoc_tukey"]) == 0
    assert data["alpha"] == 0.01

def test_anova_invalid_inputs():
    # Unknown dataset
    res = client.post("/api/anova", json={"dataset": "unknown", "response_column": "Sales", "group_column": "StoreType"})
    assert res.status_code == 400

    # Nonexistent response column
    res = client.post("/api/anova", json={"dataset": "educational", "response_column": "NonExistent", "group_column": "Campaign"})
    assert res.status_code == 400

    # Nonexistent grouping column
    res = client.post("/api/anova", json={"dataset": "educational", "response_column": "WeeklySales", "group_column": "NonExistent"})
    assert res.status_code == 400

if __name__ == "__main__":
    print("Running ANOVA test suite...")
    test_anova_options()
    print("test_anova_options passed!")
    test_anova_educational_dataset()
    print("test_anova_educational_dataset passed!")
    test_anova_rossmann_store_type()
    print("test_anova_rossmann_store_type passed!")
    test_anova_rossmann_promo()
    print("test_anova_rossmann_promo passed!")
    test_anova_invalid_inputs()
    print("test_anova_invalid_inputs passed!")
    print("ALL TESTS PASSED SUCCESSFULLY!")
