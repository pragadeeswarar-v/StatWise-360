import sys
import time
from fastapi.testclient import TestClient
from app.main import app

client = TestClient(app)

endpoints = [
    ("/api/health", {}),
    ("/api/dashboard", {}),
    ("/api/dashboard?store_type=b&promo=1", {}),
    ("/api/sales-trend", {}),
    ("/api/sales-trend?store_type=a&promo=0", {}),
    ("/api/store-performance", {}),
    ("/api/store-performance?promo=1", {}),
    ("/api/top-stores?limit=5", {}),
    ("/api/top-stores?limit=5&store_type=b", {}),
    ("/api/dataset/inspect?limit=10", {}),
    ("/api/dataset/inspect?limit=5&store=1", {}),
    ("/api/promotion-analysis", {}),
    ("/api/promotion-analysis?store_type=c", {}),
    ("/api/forecast?method=moving_average&horizon=7&window=7", {}),
    ("/api/what-if?demand_change=10&price_change=0&promotion_adjustment=10", {}),
    ("/api/export/sales", {}),
    ("/api/export/sales?store_type=b&promo=1", {}),
]

start_total = time.time()
for url, _ in endpoints:
    t0 = time.time()
    res = client.get(url)
    dt = time.time() - t0
    print(f"{url} -> status {res.status_code} ({dt:.3f}s)")
    if res.status_code != 200:
        print(f"Error for {url}: {res.text}")
        sys.exit(1)

total_dt = time.time() - start_total
print(f"All {len(endpoints)} endpoints passed successfully in {total_dt:.2f}s!")

# Test some response properties
top_stores = client.get("/api/top-stores?limit=3").json()
print("Top 3 stores:", top_stores)

inspect = client.get("/api/dataset/inspect?limit=3").json()
print("Inspect total rows:", inspect["total_rows"])
print("Inspect columns count:", len(inspect["columns"]))
print("Inspect preview rows count:", len(inspect["preview_rows"]))
