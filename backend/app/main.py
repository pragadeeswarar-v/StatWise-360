
from pathlib import Path
from io import StringIO
from typing import Optional, List, Dict, Any, Union
import numpy as np
import pandas as pd
from scipy import stats
from scipy.stats import studentized_range
from pydantic import BaseModel, Field
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse

app = FastAPI(
    title="StatWise 360 API",
    description="Sales analytics, forecasting, and hypothesis testing backend",
    version="1.1.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

BASE_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = BASE_DIR / "data" / "raw"


_cached_sales = None
_cached_raw_train = None
_cached_dataset_meta = None


def load_sales_data():
    global _cached_sales
    if _cached_sales is not None:
        return _cached_sales

    train_path = DATA_DIR / "train.csv"
    store_path = DATA_DIR / "store.csv"

    if not train_path.exists() or not store_path.exists():
        raise HTTPException(
            status_code=500,
            detail="Dataset files not found in backend/data/raw/",
        )

    sales = pd.read_csv(train_path, dtype={"StateHoliday": str})
    stores = pd.read_csv(store_path)

    required_sales = {"Store", "Date", "Sales", "Open", "Promo"}
    required_stores = {"Store", "StoreType"}

    if not required_sales.issubset(sales.columns):
        raise HTTPException(
            status_code=500,
            detail="train.csv is missing required columns.",
        )

    if not required_stores.issubset(stores.columns):
        raise HTTPException(
            status_code=500,
            detail="store.csv is missing required columns.",
        )

    sales["Date"] = pd.to_datetime(sales["Date"], errors="coerce")
    sales["Sales"] = pd.to_numeric(sales["Sales"], errors="coerce")
    sales["Store"] = pd.to_numeric(sales["Store"], errors="coerce")
    if "Customers" in sales.columns:
        sales["Customers"] = pd.to_numeric(sales["Customers"], errors="coerce")
    sales = sales.dropna(subset=["Date", "Sales", "Store"])

    sales["Store"] = sales["Store"].astype(int)
    store_cols = ["Store", "StoreType"]
    if "Assortment" in stores.columns:
        store_cols.append("Assortment")
    sales = sales.merge(
        stores[store_cols].drop_duplicates("Store"),
        on="Store",
        how="left",
        validate="many_to_one",
    )

    _cached_sales = sales
    return _cached_sales


def filter_sales_dataset(
    sales: pd.DataFrame,
    store_type: str | None = None,
    promo: int | None = None,
) -> pd.DataFrame:
    df = sales
    if store_type is not None:
        st = store_type.strip().lower()
        if st and st != "all":
            df = df[df["StoreType"].astype(str).str.lower() == st]
    if promo is not None:
        df = df[df["Promo"] == promo]
    return df


def load_raw_train():
    global _cached_raw_train
    if _cached_raw_train is not None:
        return _cached_raw_train

    train_path = DATA_DIR / "train.csv"
    if not train_path.exists():
        raise HTTPException(
            status_code=500,
            detail="train.csv not found in backend/data/raw/",
        )
    df = pd.read_csv(train_path, dtype={"StateHoliday": str})
    _cached_raw_train = df
    return _cached_raw_train


def get_dataset_metadata():
    global _cached_dataset_meta
    if _cached_dataset_meta is not None:
        return _cached_dataset_meta

    train_path = DATA_DIR / "train.csv"
    df = load_raw_train()
    file_size_mb = round(train_path.stat().st_size / (1024 * 1024), 2)
    total_rows = int(len(df))
    total_columns = int(df.shape[1])
    duplicate_rows = int(df.duplicated().sum())

    date_series = pd.to_datetime(df["Date"], errors="coerce")
    date_range = {
        "min": str(date_series.min().date()) if not date_series.dropna().empty else None,
        "max": str(date_series.max().date()) if not date_series.dropna().empty else None,
    }

    columns_info = []
    for col in df.columns:
        null_count = int(df[col].isnull().sum())
        columns_info.append({
            "name": col,
            "dtype": str(df[col].dtype),
            "null_count": null_count,
            "null_percentage": round((null_count / total_rows) * 100, 2) if total_rows > 0 else 0.0,
            "unique_count": int(df[col].nunique()),
        })

    numeric_cols = ["Sales", "Customers", "Open", "Promo", "DayOfWeek", "SchoolHoliday"]
    summary_stats = []
    for col in numeric_cols:
        if col in df.columns:
            s = pd.to_numeric(df[col], errors="coerce").dropna()
            if not s.empty:
                summary_stats.append({
                    "column": col,
                    "count": int(s.count()),
                    "mean": round(float(s.mean()), 2),
                    "std": round(float(s.std()), 2),
                    "min": float(s.min()),
                    "p25": float(s.quantile(0.25)),
                    "median": float(s.median()),
                    "p75": float(s.quantile(0.75)),
                    "max": float(s.max()),
                })

    _cached_dataset_meta = {
        "file_name": "train.csv",
        "file_size_mb": file_size_mb,
        "total_rows": total_rows,
        "total_columns": total_columns,
        "duplicate_rows": duplicate_rows,
        "date_range": date_range,
        "columns": columns_info,
        "summary_statistics": summary_stats,
    }
    return _cached_dataset_meta


@app.get("/api/health")
def health():
    return {"status": "ok", "application": "StatWise 360"}


@app.get("/api/top-stores")
def top_stores(
    limit: int = 10,
    store_type: str | None = None,
    promo: int | None = None,
):
    if not 1 <= limit <= 50:
        raise HTTPException(
            status_code=400,
            detail="Limit must be between 1 and 50.",
        )

    sales = load_sales_data()
    sales = filter_sales_dataset(sales, store_type=store_type, promo=promo)
    open_sales = sales[sales["Open"] == 1]
    grouped = (
        open_sales.groupby(["Store", "StoreType"], dropna=False)
        .agg(
            total_sales=("Sales", "sum"),
            average_sales=("Sales", "mean"),
            record_count=("Sales", "count"),
        )
        .reset_index()
        .sort_values("total_sales", ascending=False)
        .head(limit)
    )

    return [
        {
            "store": int(row.Store),
            "store_type": str(row.StoreType) if pd.notna(row.StoreType) else "Unknown",
            "total_sales": float(row.total_sales),
            "average_sales": float(row.average_sales),
            "record_count": int(row.record_count),
        }
        for row in grouped.itertuples(index=False)
    ]


@app.get("/api/dataset/inspect")
def inspect_dataset(limit: int = 50, store: int | None = None):
    if not 1 <= limit <= 200:
        raise HTTPException(
            status_code=400,
            detail="Row preview limit must be between 1 and 200.",
        )
    meta = get_dataset_metadata()
    df = load_raw_train()

    if store is not None:
        filtered = df[df["Store"] == store]
        preview_rows = filtered.head(limit).to_dict(orient="records")
        preview_count = len(preview_rows)
        filtered_total = int(len(filtered))
    else:
        preview_rows = df.head(limit).to_dict(orient="records")
        preview_count = len(preview_rows)
        filtered_total = meta["total_rows"]

    cleaned_rows = []
    for row in preview_rows:
        cleaned_row = {}
        for k, v in row.items():
            if pd.isna(v):
                cleaned_row[k] = None
            elif isinstance(v, (np.integer, int)):
                cleaned_row[k] = int(v)
            elif isinstance(v, (np.floating, float)):
                cleaned_row[k] = float(v)
            else:
                cleaned_row[k] = str(v)
        cleaned_rows.append(cleaned_row)

    return {
        **meta,
        "preview_rows": cleaned_rows,
        "preview_count": preview_count,
        "filtered_total": filtered_total,
        "store_filter": store,
    }


@app.get("/api/dashboard")
def dashboard(store_type: str | None = None, promo: int | None = None):
    sales = load_sales_data()
    sales = filter_sales_dataset(sales, store_type=store_type, promo=promo)

    open_sales = sales[sales["Open"] == 1]
    daily = open_sales.groupby("Date")["Sales"].sum()

    return {
        "total_sales": float(sales["Sales"].sum()) if not sales.empty else 0.0,
        "average_daily_sales": float(daily.mean()) if not daily.empty else 0.0,
        "store_count": int(sales["Store"].nunique()) if not sales.empty else 0,
        "promotion_days": int(sales.loc[sales["Promo"] == 1, "Date"].nunique()) if not sales.empty else 0,
        "records": int(len(sales)),
        "date_from": str(sales["Date"].min().date()) if not sales.empty else "",
        "date_to": str(sales["Date"].max().date()) if not sales.empty else "",
        "zero_sales_records": int((sales["Sales"] == 0).sum()) if not sales.empty else 0,
    }


@app.get("/api/sales-trend")
def sales_trend(store_type: str | None = None, promo: int | None = None):
    sales = load_sales_data()
    sales = filter_sales_dataset(sales, store_type=store_type, promo=promo)
    daily = (
        sales[sales["Open"] == 1]
        .groupby("Date", as_index=False)["Sales"]
        .sum()
        .sort_values("Date")
    )

    return [
        {"date": row.Date.strftime("%Y-%m-%d"), "sales": float(row.Sales)}
        for row in daily.itertuples(index=False)
    ]


@app.get("/api/store-performance")
def store_performance(promo: int | None = None):
    sales = load_sales_data()
    if promo is not None:
        sales = sales[sales["Promo"] == promo]
    result = (
        sales[sales["Open"] == 1]
        .groupby("StoreType", dropna=False)["Sales"]
        .agg(total_sales="sum", average_record_sales="mean")
        .reset_index()
        .sort_values("total_sales", ascending=False)
    )

    return result.fillna({"StoreType": "Unknown"}).to_dict(orient="records")


@app.get("/api/promotion-analysis")
def promotion_analysis(store_type: str | None = None):
    sales = load_sales_data()
    if store_type is not None:
        st = store_type.strip().lower()
        if st and st != "all":
            sales = sales[sales["StoreType"].astype(str).str.lower() == st]
    open_sales = sales[sales["Open"] == 1].copy()

    result = (
        open_sales.groupby("Promo")["Sales"]
        .agg(
            record_count="count",
            total_sales="sum",
            average_sales="mean",
            median_sales="median",
        )
        .reset_index()
    )

    output = []
    for row in result.itertuples(index=False):
        output.append({
            "promotion": "Promotion" if row.Promo == 1 else "No Promotion",
            "record_count": int(row.record_count),
            "total_sales": float(row.total_sales),
            "average_sales": float(row.average_sales),
            "median_sales": float(row.median_sales),
        })

    return output

@app.get("/api/forecast")
def sales_forecast(
    method: str = "moving_average",
    horizon: int = 30,
    window: int = 7,
    alpha: float = 0.3,
):
    if method not in {"moving_average", "exponential_smoothing"}:
        raise HTTPException(
            status_code=400,
            detail="Choose moving_average or exponential_smoothing.",
        )

    if not 1 <= horizon <= 90:
        raise HTTPException(
            status_code=400,
            detail="Horizon must be between 1 and 90 days.",
        )

    if not 2 <= window <= 90:
        raise HTTPException(
            status_code=400,
            detail="Window must be between 2 and 90.",
        )

    if not 0 < alpha <= 1:
        raise HTTPException(
            status_code=400,
            detail="Alpha must be greater than 0 and at most 1.",
        )

    sales = load_sales_data()
    daily = (
        sales[sales["Open"] == 1]
        .groupby("Date")["Sales"]
        .sum()
        .sort_index()
        .asfreq("D")
        .fillna(0)
    )

    if len(daily) < max(window + 2, 10):
        raise HTTPException(
            status_code=400,
            detail="Not enough daily history for forecasting.",
        )

    # Keep the final 30 days for chronological validation.
    validation_size = min(30, max(1, len(daily) // 5))
    train = daily.iloc[:-validation_size]
    actual = daily.iloc[-validation_size:]

    if method == "moving_average":
        validation_predictions = [
            float(train.iloc[max(0, len(train) - window):].mean())
        ] * len(actual)

        future_value = float(daily.iloc[-window:].mean())
    else:
        from statsmodels.tsa.holtwinters import SimpleExpSmoothing

        model = SimpleExpSmoothing(
            train,
            initialization_method="estimated",
        ).fit(smoothing_level=alpha, optimized=False)

        validation_predictions = [
            float(value)
            for value in model.forecast(len(actual))
        ]

        full_model = SimpleExpSmoothing(
            daily,
            initialization_method="estimated",
        ).fit(smoothing_level=alpha, optimized=False)

        future_value = float(full_model.forecast(horizon).iloc[-1])

    errors = actual.to_numpy() - np.asarray(validation_predictions)
    nonzero = actual.to_numpy() != 0

    mae = float(np.mean(np.abs(errors)))
    rmse = float(np.sqrt(np.mean(errors ** 2)))
    mape = (
        float(np.mean(
            np.abs(errors[nonzero] / actual.to_numpy()[nonzero])
        ) * 100)
        if nonzero.any()
        else None
    )

    future_dates = pd.date_range(
        daily.index[-1] + pd.Timedelta(days=1),
        periods=horizon,
        freq="D",
    )

    return {
        "method": method,
        "horizon": horizon,
        "window": window,
        "alpha": alpha if method == "exponential_smoothing" else None,
        "validation_days": len(actual),
        "metrics": {
            "MAE": mae,
            "RMSE": rmse,
            "MAPE_percent": mape,
        },
        "validation": [
            {
                "date": date.strftime("%Y-%m-%d"),
                "actual": float(a),
                "forecast": float(p),
            }
            for date, a, p in zip(
                actual.index,
                actual.to_numpy(),
                validation_predictions,
            )
        ],
        "future_forecast": [
            {
                "date": date.strftime("%Y-%m-%d"),
                "forecast": future_value,
            }
            for date in future_dates
        ],
        "note": (
            "Forecasts are estimates based on historical daily totals. "
            "The moving-average method uses a fixed recent-window mean."
        ),
    }

@app.get("/api/what-if")
def what_if(
    demand_change: float = 0,
    price_change: float = 0,
    promotion_adjustment: float = 0,
):
    if not -50 <= demand_change <= 100:
        raise HTTPException(
            status_code=400,
            detail="Demand change must be between -50% and 100%.",
        )

    if not -50 <= price_change <= 50:
        raise HTTPException(
            status_code=400,
            detail="Price change must be between -50% and 50%.",
        )

    if not -100 <= promotion_adjustment <= 100:
        raise HTTPException(
            status_code=400,
            detail="Promotion adjustment must be between -100 and 100 percentage points.",
        )

    sales = load_sales_data()
    open_sales = sales[sales["Open"] == 1]

    daily = open_sales.groupby("Date")["Sales"].sum().sort_index()

    if daily.empty:
        raise HTTPException(
            status_code=400,
            detail="No open-store sales records available.",
        )

    # Use the last 30 calendar days as the baseline period.
    baseline_period = daily.tail(30)
    baseline_sales = float(baseline_period.mean())

    # These are user-specified scenario assumptions, not learned causal effects.
    adjusted_demand = 1 + demand_change / 100
    adjusted_price = 1 + price_change / 100

    projected_sales = baseline_sales * adjusted_demand
    projected_revenue = projected_sales * adjusted_price

    return {
        "baseline": {
            "average_daily_sales": baseline_sales,
        },
        "scenario": {
            "demand_change_percent": demand_change,
            "price_change_percent": price_change,
            "promotion_adjustment_percentage_points": promotion_adjustment,
            "projected_daily_sales": projected_sales,
            "estimated_revenue_index": projected_revenue,
            "sales_change_percent": demand_change,
            "revenue_change_percent": (
                (adjusted_demand * adjusted_price - 1) * 100
            ),
        },
        "assumptions": [
            "Demand change is supplied by the user.",
            "Price change is supplied by the user.",
            "Promotion adjustment is recorded but does not independently change the estimate because causal promotion effects have not been estimated.",
            "The estimate uses the last 30 available daily sales observations as a baseline.",
            "Sales and revenue are not interchangeable; the revenue index is a scenario calculation, not verified accounting revenue.",
        ],
    }

@app.get("/api/export/sales")
def export_sales(store_type: str | None = None, promo: int | None = None):
    sales = load_sales_data()
    sales = filter_sales_dataset(sales, store_type=store_type, promo=promo)

    daily = (
        sales[sales["Open"] == 1]
        .groupby("Date", as_index=False)
        .agg(
            total_sales=("Sales", "sum"),
            store_count=("Store", "nunique"),
            promotion_records=("Promo", "sum"),
        )
        .sort_values("Date")
    )

    output = StringIO()
    daily.to_csv(output, index=False)
    output.seek(0)

    filename_suffix = ""
    if store_type and store_type.lower() != "all":
        filename_suffix += f"_type_{store_type.lower()}"
    if promo is not None:
        filename_suffix += f"_promo_{promo}"

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={
            "Content-Disposition":
                f'attachment; filename="statwise360_daily_sales{filename_suffix}.csv"'
        },
    )


# ---------------------------------------------------------------------------
# ANOVA & HYPOTHESIS TESTING
# ---------------------------------------------------------------------------

class AnovaRequest(BaseModel):
    dataset: str = Field(default="rossmann", description="Dataset identifier: 'rossmann' or 'educational'")
    response_column: str = Field(default="Sales", description="Numeric continuous response variable")
    group_column: str = Field(default="StoreType", description="Categorical factor variable")
    alpha: float = Field(default=0.05, ge=0.001, le=0.20, description="Significance level alpha")
    open_only: bool = Field(default=True, description="Filter for Open == 1 for Rossmann sales/customer comparisons")


class AnovaGroupStat(BaseModel):
    group: str
    n: int
    mean: float
    std: float
    se: float
    ci_lower: float
    ci_upper: float


class AnovaTableRow(BaseModel):
    source: str
    ss: float
    df: int
    ms: Optional[float] = None
    f_stat: Optional[float] = None
    p_value: Optional[float] = None


class TukeyComparison(BaseModel):
    group1: str
    group2: str
    mean_diff: float
    se: float
    q_stat: float
    p_value: float
    ci_lower: float
    ci_upper: float
    reject_h0: bool


class AssumptionDiagnostics(BaseModel):
    levene_stat: Optional[float] = None
    levene_p_value: Optional[float] = None
    levene_equal_variance_assumed: Optional[bool] = None
    normality_test_name: str
    normality_stat: Optional[float] = None
    normality_p_value: Optional[float] = None
    skewness: float
    kurtosis: float
    sample_size_warning: Optional[str] = None
    repeated_measures_warning: Optional[str] = None
    limitations: List[str]


class AnovaResponse(BaseModel):
    dataset_name: str
    dataset_type: str
    is_educational: bool
    response_column: str
    group_column: str
    alpha: float
    filter_description: str
    cleaning_summary: Dict[str, Any]
    h0_statement: str
    h1_statement: str
    decision: str
    f_statistic: float
    f_critical: float
    p_value: float
    grand_mean: float
    eta_squared: float
    omega_squared: float
    practical_significance_note: str
    plain_english_interpretation: str
    anova_table: List[AnovaTableRow]
    group_stats: List[AnovaGroupStat]
    post_hoc_tukey: List[TukeyComparison]
    diagnostics: AssumptionDiagnostics


def get_educational_dataset() -> pd.DataFrame:
    """
    Returns a deterministic educational textbook dataset:
    Retail Campaign Lift across 3 distinct merchandising treatments.
    Balanced randomized trial of n=30 independent physical stores per arm (N=90 total).
    Guarantees independent, textbook observations for learning classical ANOVA.
    """
    rng = np.random.default_rng(seed=42)
    control_sales = np.round(rng.normal(loc=102.5, scale=11.2, size=30), 2)
    endcap_sales = np.round(rng.normal(loc=115.8, scale=12.0, size=30), 2)
    kiosk_sales = np.round(rng.normal(loc=128.4, scale=10.8, size=30), 2)

    campaigns = (
        ["Control (Standard Display)"] * 30
        + ["Promotion A (Endcap Feature)"] * 30
        + ["Promotion B (Interactive Kiosk)"] * 30
    )
    weekly_sales = np.concatenate([control_sales, endcap_sales, kiosk_sales])
    units_sold = np.round(
        weekly_sales * 3.2 + rng.normal(loc=0, scale=8.0, size=90)
    ).astype(int)

    return pd.DataFrame({
        "Campaign": campaigns,
        "WeeklySales": weekly_sales,
        "UnitsSold": units_sold,
    })


@app.get("/api/anova/options")
def get_anova_options():
    return {
        "datasets": [
            {
                "id": "rossmann",
                "name": "Rossmann Store Sales (Real Observational Data)",
                "description": (
                    "Historical sales records from 1,115 drug stores across Germany. "
                    "Note: contains longitudinal time dependence across repeated daily observations."
                ),
                "response_columns": [
                    {
                        "id": "Sales",
                        "label": "Daily Sales (€)",
                        "description": "Recorded sales turnover for the day",
                    },
                    {
                        "id": "Customers",
                        "label": "Customer Count",
                        "description": "Number of customers recorded on the day",
                    },
                ],
                "group_columns": [
                    {
                        "id": "StoreType",
                        "label": "Store Type (a, b, c, d)",
                        "description": "Four retail model concepts (a = standard, b = extra/high traffic, c = medium, d = extended)",
                    },
                    {
                        "id": "Promo",
                        "label": "Promotion Active (0 = No Promo, 1 = Promo Active)",
                        "description": "Store discount promotion indicator",
                    },
                    {
                        "id": "DayOfWeek",
                        "label": "Day of Week (1 = Mon ... 7 = Sun)",
                        "description": "Calendar day of week",
                    },
                    {
                        "id": "Assortment",
                        "label": "Assortment Level (a = Basic, b = Extra, c = Extended)",
                        "description": "Product assortment range depth",
                    },
                    {
                        "id": "SchoolHoliday",
                        "label": "School Holiday (0 = No, 1 = Yes)",
                        "description": "Public school holiday closure indicator",
                    },
                ],
                "supports_open_filter": True,
                "default_open_only": True,
            },
            {
                "id": "educational",
                "name": "Educational Benchmark: Retail Merchandising Campaign Lift",
                "description": (
                    "Controlled balanced randomized trial across 90 independent retail locations "
                    "evaluating 3 merchandising display strategies."
                ),
                "response_columns": [
                    {
                        "id": "WeeklySales",
                        "label": "Weekly Sales (€k)",
                        "description": "Weekly store sales turnover in thousands",
                    },
                    {
                        "id": "UnitsSold",
                        "label": "Units Sold",
                        "description": "Total merchandise volume",
                    },
                ],
                "group_columns": [
                    {
                        "id": "Campaign",
                        "label": "Merchandising Strategy (Control, Endcap, Kiosk)",
                        "description": "Randomized 3-arm merchandising display condition",
                    }
                ],
                "supports_open_filter": False,
                "default_open_only": False,
            },
        ]
    }


@app.post("/api/anova", response_model=AnovaResponse)
def calculate_anova(request: AnovaRequest):
    # 1. Dataset selection
    if request.dataset == "rossmann":
        raw_df = load_sales_data()
        dataset_name = "Rossmann Store Sales"
        dataset_type = "observational_real"
        is_educational = False
        initial_rows = len(raw_df)

        excluded_closed = 0
        df = raw_df
        if request.open_only and "Open" in raw_df.columns:
            open_mask = raw_df["Open"] == 1
            excluded_closed = int((~open_mask).sum())
            df = raw_df[open_mask].copy()
            filter_description = "Filtered for open store records only (Open == 1). Excluded closed-store records."
        else:
            filter_description = "All store records included (open and closed)."

    elif request.dataset == "educational":
        df = get_educational_dataset()
        dataset_name = "Educational Benchmark: Retail Merchandising Campaign Lift"
        dataset_type = "educational_synthetic"
        is_educational = True
        initial_rows = len(df)
        excluded_closed = 0
        filter_description = (
            "Simulated balanced randomized controlled trial across independent stores "
            "(no open/closed filter required)."
        )
    else:
        raise HTTPException(
            status_code=400,
            detail=f"Unknown dataset '{request.dataset}'. Supported options: 'rossmann', 'educational'.",
        )

    # 2. Validate columns
    if request.response_column not in df.columns:
        raise HTTPException(
            status_code=400,
            detail=f"Response column '{request.response_column}' not found in dataset '{request.dataset}'. Available columns: {list(df.columns)}",
        )
    if request.group_column not in df.columns:
        raise HTTPException(
            status_code=400,
            detail=f"Grouping column '{request.group_column}' not found in dataset '{request.dataset}'. Available columns: {list(df.columns)}",
        )

    # 3. Clean and prepare data (never silently replace missing with zero)
    resp_series = pd.to_numeric(df[request.response_column], errors="coerce")
    group_series = df[request.group_column].astype(str)

    valid_mask = (
        resp_series.notna()
        & group_series.notna()
        & (group_series != "nan")
        & (group_series != "")
    )
    excluded_missing = int((~valid_mask).sum())

    clean_df = pd.DataFrame({
        "group": group_series[valid_mask],
        "response": resp_series[valid_mask].astype(float),
    })

    analyzed_rows = len(clean_df)
    if analyzed_rows == 0:
        raise HTTPException(
            status_code=400,
            detail=f"No valid observations remain for response '{request.response_column}' and grouping '{request.group_column}' after cleaning.",
        )

    # 4. Group verification
    grouped = clean_df.groupby("group")["response"]
    group_names = sorted(list(grouped.groups.keys()))
    k = len(group_names)

    if k < 2:
        raise HTTPException(
            status_code=400,
            detail=f"One-Way ANOVA requires at least 2 distinct groups. Found only {k} group(s): {group_names}.",
        )

    group_arrays = {}
    for name in group_names:
        arr = grouped.get_group(name).to_numpy()
        if len(arr) < 2:
            raise HTTPException(
                status_code=400,
                detail=f"Each group must have at least 2 observations. Group '{name}' has only {len(arr)} observation(s).",
            )
        group_arrays[name] = arr

    # 5. Core ANOVA computations
    N = analyzed_rows
    df_between = k - 1
    df_within = N - k
    if df_within <= 0:
        raise HTTPException(
            status_code=400,
            detail=f"Degrees of freedom within groups must be positive. df_within = {df_within} (N = {N}, k = {k}).",
        )

    grand_mean = float(clean_df["response"].mean())

    group_stats: List[AnovaGroupStat] = []
    ss_between = 0.0
    ss_within = 0.0

    for name in group_names:
        arr = group_arrays[name]
        n_i = len(arr)
        mean_i = float(np.mean(arr))
        var_i = float(np.var(arr, ddof=1)) if n_i > 1 else 0.0
        std_i = float(np.sqrt(var_i))
        se_i = float(std_i / np.sqrt(n_i)) if n_i > 0 else 0.0

        t_crit = (
            float(stats.t.ppf(1 - request.alpha / 2, df=n_i - 1))
            if n_i > 1
            else 1.96
        )
        ci_lower = mean_i - t_crit * se_i
        ci_upper = mean_i + t_crit * se_i

        group_stats.append(
            AnovaGroupStat(
                group=str(name),
                n=n_i,
                mean=round(mean_i, 3),
                std=round(std_i, 3),
                se=round(se_i, 4),
                ci_lower=round(ci_lower, 3),
                ci_upper=round(ci_upper, 3),
            )
        )

        ss_between += n_i * ((mean_i - grand_mean) ** 2)
        ss_within += (n_i - 1) * var_i

    ss_total = ss_between + ss_within
    ms_between = ss_between / df_between
    ms_within = ss_within / df_within if df_within > 0 else 0.0

    if ms_within == 0.0:
        f_stat = 0.0
        p_val = 1.0
    else:
        f_stat = float(ms_between / ms_within)
        p_val = float(stats.f.sf(f_stat, df_between, df_within))

    f_crit = float(stats.f.ppf(1 - request.alpha, df_between, df_within))

    # Effect sizes
    eta_squared = float(ss_between / ss_total) if ss_total > 0 else 0.0
    omega_denom = ss_total + ms_within
    omega_squared = (
        float(max(0.0, (ss_between - df_between * ms_within) / omega_denom))
        if omega_denom > 0
        else 0.0
    )

    is_rejected = bool(p_val < request.alpha)
    decision = "Reject H0" if is_rejected else "Fail to reject H0"

    anova_table = [
        AnovaTableRow(
            source="Between Groups (Factor)",
            ss=round(ss_between, 3),
            df=df_between,
            ms=round(ms_between, 3),
            f_stat=round(f_stat, 4),
            p_value=float(p_val),
        ),
        AnovaTableRow(
            source="Within Groups (Residual / Error)",
            ss=round(ss_within, 3),
            df=df_within,
            ms=round(ms_within, 3),
            f_stat=None,
            p_value=None,
        ),
        AnovaTableRow(
            source="Total",
            ss=round(ss_total, 3),
            df=N - 1,
            ms=None,
            f_stat=None,
            p_value=None,
        ),
    ]

    # Tukey HSD post-hoc (when k >= 3 and p < alpha)
    post_hoc: List[TukeyComparison] = []
    if k >= 3 and is_rejected:
        q_crit = float(studentized_range.ppf(1 - request.alpha, k, df_within))
        for i in range(k):
            for j in range(i + 1, k):
                g1_name = group_names[i]
                g2_name = group_names[j]
                n1 = len(group_arrays[g1_name])
                n2 = len(group_arrays[g2_name])
                m1 = float(np.mean(group_arrays[g1_name]))
                m2 = float(np.mean(group_arrays[g2_name]))
                diff = m2 - m1
                se_diff = float(np.sqrt(0.5 * ms_within * (1.0 / n1 + 1.0 / n2)))
                if se_diff > 0:
                    q = float(abs(diff) / se_diff)
                    p_tukey = float(studentized_range.sf(q, k, df_within))
                    ci_l = diff - q_crit * se_diff
                    ci_u = diff + q_crit * se_diff
                else:
                    q = 0.0
                    p_tukey = 1.0
                    ci_l = diff
                    ci_u = diff
                post_hoc.append(
                    TukeyComparison(
                        group1=str(g1_name),
                        group2=str(g2_name),
                        mean_diff=round(diff, 3),
                        se=round(se_diff, 4),
                        q_stat=round(q, 4),
                        p_value=float(p_tukey),
                        ci_lower=round(ci_l, 3),
                        ci_upper=round(ci_u, 3),
                        reject_h0=bool(p_tukey < request.alpha),
                    )
                )

    # Diagnostics
    try:
        lev_res = stats.levene(*group_arrays.values(), center="median")
        lev_stat = float(lev_res.statistic)
        lev_p = float(lev_res.pvalue)
        lev_eq_var = bool(lev_p >= request.alpha)
    except Exception:
        lev_stat = None
        lev_p = None
        lev_eq_var = None

    residuals_list = [arr - np.mean(arr) for arr in group_arrays.values()]
    all_residuals = np.concatenate(residuals_list)
    skewness_val = float(stats.skew(all_residuals))
    kurtosis_val = float(stats.kurtosis(all_residuals))

    if N <= 5000:
        norm_name = "Shapiro-Wilk Normality Test (n <= 5000)"
        try:
            shapiro_res = stats.shapiro(all_residuals)
            norm_stat = float(shapiro_res.statistic)
            norm_p = float(shapiro_res.pvalue)
        except Exception:
            norm_stat = None
            norm_p = None
    else:
        norm_name = "D'Agostino-Pearson K² Omnibus Normality Test"
        try:
            k2_res = stats.normaltest(all_residuals)
            norm_stat = float(k2_res.statistic)
            norm_p = float(k2_res.pvalue)
        except Exception:
            norm_stat = None
            norm_p = None

    limitations: List[str] = [
        "Statistical tests evaluate associations, not causal relationships; observed differences may reflect unobserved confounding variables.",
        "Diagnostic hypothesis tests do not prove assumption compliance; in large datasets, tests detect negligible departures that do not undermine F-test robustness.",
    ]

    repeated_measures_warning: Optional[str] = None
    sample_size_warning: Optional[str] = None

    if not is_educational:
        repeated_measures_warning = (
            "CRITICAL INDEPENDENCE WARNING: The Rossmann sales dataset contains longitudinal repeated daily observations "
            "for 1,115 stores over multiple calendar years. Standard One-Way ANOVA assumes completely independent observations (i.i.d.). "
            "Temporal autocorrelation and repeated store-level measurements violate the strict independence assumption, which "
            "artificially inflates the effective degrees of freedom and deflates p-values. Interpret these results as descriptive comparisons rather than independent experimental inferences."
        )
        sample_size_warning = (
            f"Extremely large sample size (N = {N:,}). In massive datasets, even minuscule differences between group means achieve "
            f"extreme statistical significance (p < 0.001) despite modest practical variance contribution (η² = {eta_squared:.4f}). "
            "Focus primarily on effect size and confidence intervals rather than the p-value alone."
        )
        limitations.append(
            "Time-series seasonal patterns (e.g. day-of-week cycles, month-end payroll surges) introduce clustered store-level covariance."
        )
    else:
        limitations.append(
            "Educational dataset is a simulated balanced randomized trial (n=30 stores per arm) constructed to illustrate textbook ANOVA conditions where independence and approximate normality hold."
        )

    h0_str = f"All population mean {request.response_column} values across {request.group_column} groups are equal (μ₁ = μ₂ = ... = μₖ)."
    h1_str = f"At least one population mean {request.response_column} across {request.group_column} groups differs from the others."

    if is_rejected:
        interpretation = (
            f"At significance level α = {request.alpha}, there is statistically significant evidence to reject H₀ "
            f"(F({df_between}, {df_within}) = {f_stat:.2f}, p = {p_val:.4e}, F_crit = {f_crit:.2f}). "
            f"There is evidence that at least one {request.group_column} group differs in mean {request.response_column}. "
            "This does NOT imply that every pair of groups differs; consult the Tukey HSD post-hoc comparisons to see specific group contrasts."
        )
    else:
        interpretation = (
            f"At significance level α = {request.alpha}, we fail to reject H₀ "
            f"(F({df_between}, {df_within}) = {f_stat:.2f} <= F_crit = {f_crit:.2f}, p = {p_val:.4f} >= {request.alpha}). "
            f"The sample data does not provide sufficient evidence to conclude that mean {request.response_column} differs across {request.group_column} groups."
        )

    practical_note = (
        f"Effect size: η² = {eta_squared:.4f} ({eta_squared * 100:.2f}% of total {request.response_column} variance explained by {request.group_column}), "
        f"ω² = {omega_squared:.4f}. While statistical significance indicates that the observed differences are unlikely under pure chance, "
        f"practical significance reflects whether an effect of this magnitude warrants business intervention."
    )

    return AnovaResponse(
        dataset_name=dataset_name,
        dataset_type=dataset_type,
        is_educational=is_educational,
        response_column=request.response_column,
        group_column=request.group_column,
        alpha=request.alpha,
        filter_description=filter_description,
        cleaning_summary={
            "initial_rows": initial_rows,
            "excluded_closed_stores": excluded_closed,
            "excluded_missing_or_invalid": excluded_missing,
            "analyzed_rows": analyzed_rows,
        },
        h0_statement=h0_str,
        h1_statement=h1_str,
        decision=decision,
        f_statistic=round(f_stat, 4),
        f_critical=round(f_crit, 4),
        p_value=float(p_val),
        grand_mean=round(grand_mean, 3),
        eta_squared=round(eta_squared, 6),
        omega_squared=round(omega_squared, 6),
        practical_significance_note=practical_note,
        plain_english_interpretation=interpretation,
        anova_table=anova_table,
        group_stats=group_stats,
        post_hoc_tukey=post_hoc,
        diagnostics=AssumptionDiagnostics(
            levene_stat=round(lev_stat, 4) if lev_stat is not None else None,
            levene_p_value=float(lev_p) if lev_p is not None else None,
            levene_equal_variance_assumed=lev_eq_var,
            normality_test_name=norm_name,
            normality_stat=round(norm_stat, 4) if norm_stat is not None else None,
            normality_p_value=float(norm_p) if norm_p is not None else None,
            skewness=round(skewness_val, 4),
            kurtosis=round(kurtosis_val, 4),
            sample_size_warning=sample_size_warning,
            repeated_measures_warning=repeated_measures_warning,
            limitations=limitations,
        ),
    )
