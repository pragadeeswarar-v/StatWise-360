// Reading this as: Executive Analytics & Statistical Architecture Dashboard with linked cohort filtering for retail operations leadership and quantitative analysts, with a high-density, tactile instrument language, leaning toward Linear/Vercel slate & electric cobalt.
// Dial calibrations: DESIGN_VARIANCE = 7 | MOTION_INTENSITY = 5 | VISUAL_DENSITY = 8

import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
  Legend,
  PieChart,
  Pie,
  Cell,
  ReferenceLine,
} from "recharts";
import {
  DollarSign,
  Calendar,
  Store,
  Tag,
  Download,
  AlertTriangle,
  Award,
  BarChart3,
  TrendingUp,
  PieChart as PieIcon,
  GitCompare,
  ArrowRight,
  Scale,
  Filter,
  RotateCcw,
  RefreshCw,
} from "lucide-react";
import { api, formatMoney, formatNumber, formatPercent } from "../services/api";
import { KpiCard } from "../components/common/KpiCard";
import { LoadingSpinner } from "../components/common/LoadingSpinner";
import { ErrorMessage } from "../components/common/ErrorMessage";
import type {
  PageId,
  DashboardData,
  TrendPoint,
  StoreTypeData,
  TopStoreData,
  PromotionData,
  AnovaResponse,
} from "../types";

interface DashboardPageProps {
  onSelectPage?: (page: PageId) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({ onSelectPage }) => {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [trend, setTrend] = useState<TrendPoint[]>([]);
  const [stores, setStores] = useState<StoreTypeData[]>([]);
  const [topStores, setTopStores] = useState<TopStoreData[]>([]);
  const [promotionData, setPromotionData] = useState<PromotionData[]>([]);
  const [anovaData, setAnovaData] = useState<AnovaResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Global cohort filter states linked across all dashboard cards, charts, and tables
  const [selectedStoreType, setSelectedStoreType] = useState<string>("all");
  const [selectedPromo, setSelectedPromo] = useState<"all" | "promo" | "regular">("all");

  // Interactive trend horizon state
  const [trendRange, setTrendRange] = useState<"all" | "12m" | "6m" | "90d">("all");

  const loadData = useCallback(
    async (storeType = "all", promo: "all" | "promo" | "regular" = "all", isInitial = false) => {
      if (isInitial) {
        setLoading(true);
      } else {
        setIsRefreshing(true);
      }
      setError(null);
      try {
        const promoParam = promo === "promo" ? 1 : promo === "regular" ? 0 : undefined;
        const storeTypeParam = storeType !== "all" ? storeType : undefined;

        const [metrics, salesTrend, storeData, topStoreData, promoData, anovaRes] =
          await Promise.all([
            api.getDashboard({ store_type: storeTypeParam, promo: promoParam }),
            api.getSalesTrend({ store_type: storeTypeParam, promo: promoParam }),
            api.getStorePerformance({ promo: promoParam }),
            api.getTopStores(10, { store_type: storeTypeParam, promo: promoParam }),
            api.getPromotionAnalysis({ store_type: storeTypeParam }),
            api.runAnova({
              dataset: "rossmann",
              response_column: "Sales",
              group_column: "StoreType",
              alpha: 0.05,
              open_only: true,
            }),
          ]);

        setDashboard(metrics);
        setTrend(salesTrend);
        setStores(storeData);
        setTopStores(topStoreData);
        setPromotionData(promoData);
        setAnovaData(anovaRes);
      } catch (err) {
        console.error("Dashboard data load error:", err);
        setError(
          "Could not connect to the FastAPI backend. Please check that the server is active on port 8000."
        );
      } finally {
        setLoading(false);
        setIsRefreshing(false);
      }
    },
    []
  );

  useEffect(() => {
    loadData("all", "all", true);
  }, [loadData]);

  const handleStoreTypeChange = (type: string) => {
    setSelectedStoreType(type);
    loadData(type, selectedPromo, false);
  };

  const handlePromoChange = (promo: "all" | "promo" | "regular") => {
    setSelectedPromo(promo);
    loadData(selectedStoreType, promo, false);
  };

  const handleResetFilters = () => {
    setSelectedStoreType("all");
    setSelectedPromo("all");
    loadData("all", "all", false);
  };

  const hasActiveFilter = selectedStoreType !== "all" || selectedPromo !== "all";

  const cohortLabel = useMemo(() => {
    const parts: string[] = [];
    if (selectedStoreType !== "all") {
      parts.push(`Store Type ${selectedStoreType.toUpperCase()}`);
    }
    if (selectedPromo === "promo") {
      parts.push("Promo Days Only");
    } else if (selectedPromo === "regular") {
      parts.push("Regular Days Only");
    }
    return parts.length > 0 ? parts.join(" · ") : "Full Dataset";
  }, [selectedStoreType, selectedPromo]);

  // Filtered and downsampled trend data based on selected horizon
  const filteredTrend = useMemo(() => {
    if (!trend.length) return [];
    if (trendRange === "all") return trend;
    const days = trendRange === "90d" ? 90 : trendRange === "6m" ? 180 : 365;
    return trend.slice(-days);
  }, [trend, trendRange]);

  const chartData = useMemo(() => {
    const step = trendRange === "90d" ? 2 : trendRange === "6m" ? 4 : 7;
    return filteredTrend.filter((_, index) => index % step === 0);
  }, [filteredTrend, trendRange]);

  const trendStats = useMemo(() => {
    if (!filteredTrend.length) return { total: 0, mean: 0 };
    const total = filteredTrend.reduce((sum, p) => sum + p.sales, 0);
    return {
      total,
      mean: Math.round(total / filteredTrend.length),
    };
  }, [filteredTrend]);

  const filteredTopStores = useMemo(() => {
    return topStores;
  }, [topStores]);

  // 1. Variance Decomposition Donut Data
  const varianceDecompositionData = useMemo(() => {
    if (!anovaData) return [];
    const ssbRow = anovaData.anova_table.find(
      (r) =>
        r.source.toLowerCase().includes("between") ||
        r.source.toLowerCase().includes("treatment")
    );
    const sswRow = anovaData.anova_table.find(
      (r) =>
        r.source.toLowerCase().includes("within") ||
        r.source.toLowerCase().includes("error")
    );
    const eta = anovaData.eta_squared;
    return [
      {
        name: "Between Store Types (SSB)",
        value: Number((eta * 100).toFixed(2)),
        rawSs: ssbRow?.ss ?? 0,
        color: "var(--accent)",
      },
      {
        name: "Within Store Types Residual (SSW)",
        value: Number(((1 - eta) * 100).toFixed(2)),
        rawSs: sswRow?.ss ?? 0,
        color: "rgba(148, 163, 184, 0.4)",
      },
    ];
  }, [anovaData]);

  // 2. Tukey Pairwise Contrasts Plot Data
  const tukeyPlotData = useMemo(() => {
    if (!anovaData?.post_hoc_tukey) return [];
    return anovaData.post_hoc_tukey.map((t) => ({
      comparison: `Type ${t.group1} vs ${t.group2}`,
      mean_diff: Math.round(t.mean_diff),
      ci_lower: Math.round(t.ci_lower),
      ci_upper: Math.round(t.ci_upper),
      significant: t.reject_h0,
    }));
  }, [anovaData]);

  // 3. Store Concept Volume & Volatility Dispersion Data
  const dispersionChartData = useMemo(() => {
    if (!anovaData?.group_stats) return [];
    return anovaData.group_stats.map((g) => ({
      group: `Type ${g.group}`,
      records: g.n,
      std_dev: Math.round(g.std),
      mean: Math.round(g.mean),
    }));
  }, [anovaData]);

  if (loading) {
    return <LoadingSpinner message="Loading live executive analytics..." />;
  }

  if (error || !dashboard) {
    return (
      <ErrorMessage
        title="Executive Dashboard Unavailable"
        message={error ?? "Failed to retrieve dashboard metrics."}
        onRetry={loadData}
      />
    );
  }

  return (
    <div className="page-container">
      {/* Top action row */}
      <div className="section-toolbar">
        <div className="date-badge">
          <Calendar size={15} />
          <span>
            Training Period: <strong>{dashboard.date_from || "2013-01-01"}</strong> to{" "}
            <strong>{dashboard.date_to || "2015-07-31"}</strong>
          </span>
        </div>

        <button
          className="btn btn-primary"
          onClick={() => {
            const promoParam =
              selectedPromo === "promo" ? 1 : selectedPromo === "regular" ? 0 : undefined;
            window.open(
              api.getExportSalesUrl({
                store_type: selectedStoreType !== "all" ? selectedStoreType : undefined,
                promo: promoParam,
              }),
              "_blank"
            );
          }}
          title={
            hasActiveFilter
              ? `Download aggregated daily sales CSV for ${cohortLabel}`
              : "Download aggregated daily sales CSV"
          }
        >
          <Download size={16} />
          <span>{hasActiveFilter ? `Export CSV (${cohortLabel})` : "Export Sales CSV"}</span>
        </button>
      </div>

      {/* Global Dataset Cohort Filter Toolbar (taste-skill Standard) */}
      <section className="dashboard-filter-toolbar">
        <div className="filter-toolbar-header">
          <div className="filter-toolbar-title-wrap">
            <div className="filter-icon-box">
              <Filter size={16} />
            </div>
            <div>
              <h3 className="filter-title">Cohort & Group Analysis Filters</h3>
              <p className="filter-subtitle">
                Select specific dataset segments to dynamically recalculate KPIs, daily trends, promotional lift, and store rankings
              </p>
            </div>
          </div>

          <div className="filter-actions-wrap">
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="btn btn-secondary filter-reset-btn"
                title="Reset all filters back to full dataset"
              >
                <RotateCcw size={13} />
                <span>Reset to All Groups</span>
              </button>
            )}

            <div className={`cohort-status-pill ${hasActiveFilter ? "active" : ""}`}>
              <span className="live-indicator-dot" />
              <span className="cohort-status-text">
                {isRefreshing ? (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                    <RefreshCw size={11} className="spin-icon" />
                    Recalculating cohort...
                  </span>
                ) : hasActiveFilter ? (
                  `Filtered: ${cohortLabel} (${formatNumber(dashboard.records)} records · ${formatNumber(dashboard.store_count)} stores)`
                ) : (
                  `Full Dataset (${formatNumber(dashboard.records)} records · ${formatNumber(dashboard.store_count)} stores)`
                )}
              </span>
            </div>
          </div>
        </div>

        <div className="filter-selectors-grid">
          {/* Store Concept / Format Filter */}
          <div className="filter-group-block">
            <div className="filter-group-label">
              <Store size={13} />
              <span>Store Concept / Format (StoreType)</span>
            </div>
            <div className="filter-pills-row">
              {[
                { key: "all", label: "All Formats", hint: "All 4 formats" },
                { key: "a", label: "Type a", hint: "Core Retail" },
                { key: "b", label: "Type b", hint: "High-Volume Urban" },
                { key: "c", label: "Type c", hint: "Standard Branch" },
                { key: "d", label: "Type d", hint: "Extended Range" },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleStoreTypeChange(item.key)}
                  className={`filter-cohort-pill ${selectedStoreType === item.key ? "selected" : ""}`}
                  title={`Filter dashboard to Store ${item.label} (${item.hint})`}
                >
                  <span className="pill-primary-text">{item.label}</span>
                  <span className="pill-sub-hint">{item.hint}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Promotion Condition Filter */}
          <div className="filter-group-block">
            <div className="filter-group-label">
              <Tag size={13} />
              <span>Promotional Condition (Promo Status)</span>
            </div>
            <div className="filter-pills-row">
              {[
                { key: "all", label: "All Days", hint: "Promo & Regular" },
                { key: "promo", label: "Promo Days Only", hint: "Promo = 1 active" },
                { key: "regular", label: "Regular Days Only", hint: "Promo = 0 baseline" },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handlePromoChange(item.key as "all" | "promo" | "regular")}
                  className={`filter-cohort-pill ${selectedPromo === item.key ? "selected" : ""}`}
                  title={`Filter dashboard to ${item.label} (${item.hint})`}
                >
                  <span className="pill-primary-text">{item.label}</span>
                  <span className="pill-sub-hint">{item.hint}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* KPI Cards Grid */}
      <section className="kpi-grid">
        <KpiCard
          label="Total Recorded Sales"
          value={formatMoney(dashboard.total_sales)}
          subtitle={
            hasActiveFilter
              ? `${formatNumber(dashboard.records)} records (${cohortLabel})`
              : `${formatNumber(dashboard.records)} records in training set`
          }
          icon={<DollarSign size={20} />}
          badge={{
            text: hasActiveFilter ? cohortLabel : "All-Time",
            type: "positive",
          }}
        />

        <KpiCard
          label="Average Daily Sales"
          value={formatMoney(dashboard.average_daily_sales)}
          subtitle={
            hasActiveFilter
              ? `Mean open-store daily sales aggregate for ${cohortLabel}`
              : "Mean open-store daily sales aggregate"
          }
          icon={<TrendingUp size={20} />}
          badge={{
            text:
              selectedPromo === "promo"
                ? "Promo Only"
                : selectedPromo === "regular"
                ? "Regular Only"
                : "Open Days",
            type: "neutral",
          }}
        />

        <KpiCard
          label="Reporting Stores"
          value={formatNumber(dashboard.store_count)}
          subtitle={
            selectedStoreType !== "all"
              ? `Store Type ${selectedStoreType.toUpperCase()} locations in network`
              : "Unique retail locations in dataset"
          }
          icon={<Store size={20} />}
          badge={{
            text: selectedStoreType !== "all" ? `Type ${selectedStoreType.toUpperCase()}` : "Store Count",
            type: "info",
          }}
        />

        <KpiCard
          label="Active Promotion Days"
          value={formatNumber(dashboard.promotion_days)}
          subtitle={
            selectedPromo === "regular"
              ? "Zero promo days (filtered to regular days)"
              : "Calendar dates with active promotions"
          }
          icon={<Tag size={20} />}
          badge={{
            text:
              selectedPromo === "promo"
                ? "100% Promo"
                : selectedPromo === "regular"
                ? "0% Promo"
                : "Promo Days",
            type: "info",
          }}
        />
      </section>

      {/* Charts Grid: Daily Trend & Promotion Comparison */}
      <div className="charts-grid-2col">
        {/* Daily Sales Trend */}
        <section className="card">
          <div className="card-header" style={{ flexWrap: "wrap", gap: "10px" }}>
            <div>
              <h3 className="card-title">Daily Sales Trend</h3>
              <p className="card-subtitle">
                {trendRange === "all"
                  ? hasActiveFilter
                    ? `Aggregated daily sales for ${cohortLabel} (${chartData.length} plotted points)`
                    : "Aggregated sales for open stores across all locations (2013-2015)"
                  : `Filtered window (${chartData.length} data points · Mean: ${formatMoney(trendStats.mean)})`}
              </p>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
              {(["all", "12m", "6m", "90d"] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setTrendRange(r)}
                  className={`preset-pill ${trendRange === r ? "active" : ""}`}
                  style={{ fontSize: "11px", padding: "3px 9px" }}
                >
                  {r === "all" ? "All Time" : r === "12m" ? "12 Mos" : r === "6m" ? "6 Mos" : "90 Days"}
                </button>
              ))}
            </div>
          </div>

          <div className="chart-container">
            <ResponsiveContainer width="100%" height={320}>
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                  minTickGap={35}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                  tickFormatter={(v) => `${(v / 1_000_000).toFixed(1)}M`}
                />
                <Tooltip
                  formatter={(v) => [formatMoney(Number(v)), "Total Daily Sales"]}
                  labelFormatter={(label) => `Date: ${label}`}
                  contentStyle={{
                    backgroundColor: "var(--card-bg)",
                    borderColor: "var(--card-border)",
                    color: "var(--text-primary)",
                    borderRadius: "8px",
                    boxShadow: "var(--shadow-md)",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="sales"
                  name="Daily Sales"
                  stroke="var(--accent)"
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        {/* Promotion vs Non-Promotion Comparison */}
        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Promotion vs Non-Promotion</h3>
              <p className="card-subtitle">
                {selectedStoreType !== "all"
                  ? `Observational lift for Store Type ${selectedStoreType.toUpperCase()} locations`
                  : "Mean and median sales per record. Observational benchmark."}
              </p>
            </div>
            {hasActiveFilter && (
              <span className="badge-tag accent">
                {selectedPromo === "promo"
                  ? "Promo Slice Active"
                  : selectedPromo === "regular"
                  ? "Regular Slice Active"
                  : `Type ${selectedStoreType.toUpperCase()}`}
              </span>
            )}
          </div>

          <div className="chart-container">
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={promotionData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis
                  dataKey="promotion"
                  tick={{ fontSize: 12, fill: "var(--text-muted)" }}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                  tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  formatter={(value, name) => [
                    formatMoney(Number(value)),
                    name === "average_sales" ? "Average Sales" : "Median Sales",
                  ]}
                  contentStyle={{
                    backgroundColor: "var(--card-bg)",
                    borderColor: "var(--card-border)",
                    color: "var(--text-primary)",
                    borderRadius: "8px",
                    boxShadow: "var(--shadow-md)",
                    backdropFilter: "blur(12px)",
                  }}
                />
                <Legend
                  wrapperStyle={{ paddingTop: "10px" }}
                  formatter={(value) =>
                    value === "average_sales" ? "Average Sales" : "Median Sales"
                  }
                />
                <Bar
                  dataKey="average_sales"
                  name="average_sales"
                  radius={[5, 5, 0, 0]}
                >
                  {promotionData.map((entry, idx) => {
                    const isPromoBar = entry.promotion === "Promotion";
                    const isDimmed =
                      (selectedPromo === "promo" && !isPromoBar) ||
                      (selectedPromo === "regular" && isPromoBar);
                    return (
                      <Cell
                        key={`bar-avg-${idx}`}
                        fill="var(--accent)"
                        opacity={isDimmed ? 0.35 : 1}
                      />
                    );
                  })}
                </Bar>
                <Bar
                  dataKey="median_sales"
                  name="median_sales"
                  radius={[5, 5, 0, 0]}
                >
                  {promotionData.map((entry, idx) => {
                    const isPromoBar = entry.promotion === "Promotion";
                    const isDimmed =
                      (selectedPromo === "promo" && !isPromoBar) ||
                      (selectedPromo === "regular" && isPromoBar);
                    return (
                      <Cell
                        key={`bar-med-${idx}`}
                        fill="var(--success)"
                        opacity={isDimmed ? 0.35 : 1}
                      />
                    );
                  })}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Statistical Architecture & Factor Contrasts (ANOVA) */}
      {anovaData && (
        <section className="dashboard-statistical-section" style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div className="section-toolbar" style={{ marginTop: "6px", marginBottom: "0px" }}>
            <div className="date-badge">
              <Scale size={15} />
              <span>
                Store Concept Architecture & Factor Contrasts (One-Way ANOVA)
              </span>
            </div>

            {onSelectPage && (
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  className="btn btn-secondary"
                  onClick={() => onSelectPage("anova")}
                  title="Open full interactive ANOVA workbench"
                  style={{ fontSize: "12px", padding: "6px 12px" }}
                >
                  <BarChart3 size={14} />
                  ANOVA Workbench
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() => onSelectPage("logic")}
                  title="View complete mathematical derivations and step-by-step algorithms"
                  style={{ fontSize: "12px", padding: "6px 12px" }}
                >
                  <span>Statistical Logic</span>
                  <ArrowRight size={14} />
                </button>
              </div>
            )}
          </div>

          <div className="anova-extra-charts-grid">
            {/* Variance Decomposition Donut Chart */}
            <article className="card variance-donut-card">
              <div className="card-header">
                <div className="header-with-icon">
                  <PieIcon size={18} className="text-accent" />
                  <div>
                    <h3 className="card-title">Store Concept Variance Decomposition</h3>
                    <p className="card-subtitle">
                      SSB ({formatPercent(anovaData.eta_squared * 100, 2).replace("+", "")}) vs SSW residual error
                    </p>
                  </div>
                </div>
                <span className="badge-tag accent">
                  η² = {(anovaData.eta_squared * 100).toFixed(2)}%
                </span>
              </div>

              <div className="donut-and-legend-wrap">
                <div className="donut-chart-box">
                  <ResponsiveContainer width="100%" height={220}>
                    <PieChart>
                      <Pie
                        data={varianceDecompositionData}
                        cx="50%"
                        cy="50%"
                        innerRadius={50}
                        outerRadius={80}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {varianceDecompositionData.map((entry, idx) => (
                          <Cell key={`cell-var-${idx}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val, name) => [`${val}%`, String(name)]}
                        contentStyle={{
                          backgroundColor: "var(--card-bg)",
                          borderColor: "var(--card-border)",
                          color: "var(--text-primary)",
                          borderRadius: "8px",
                          boxShadow: "var(--shadow-md)",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="variance-explainer-side">
                  <div className="variance-stat-pill">
                    <span className="v-label">Between Store Types (SSB)</span>
                    <span className="v-value font-tabular text-accent">
                      {(anovaData.eta_squared * 100).toFixed(2)}%
                    </span>
                    <small>
                      €{((anovaData.anova_table[0]?.ss ?? 0) / 1e9).toFixed(2)}B explained by format
                    </small>
                  </div>

                  <div className="variance-stat-pill">
                    <span className="v-label">Within Store Types (SSW)</span>
                    <span className="v-value font-tabular text-muted">
                      {((1 - anovaData.eta_squared) * 100).toFixed(2)}%
                    </span>
                    <small>
                      €{((anovaData.anova_table[1]?.ss ?? 0) / 1e9).toFixed(2)}B intra-store variation
                    </small>
                  </div>

                  <p className="variance-footnote">
                    ANOVA F-ratio = <strong>{anovaData.f_statistic.toFixed(1)}</strong> (p &lt; 0.0001). 
                    Store format drives statistically verified separation, while intra-store operational factors drive residual variance.
                  </p>
                </div>
              </div>
            </article>

            {/* Tukey HSD Pairwise Contrasts Horizontal Bar Chart */}
            <article className="card tukey-plot-card">
              <div className="card-header">
                <div className="header-with-icon">
                  <GitCompare size={18} className="text-accent" />
                  <div>
                    <h3 className="card-title">Store Type Pairwise Contrasts (Tukey HSD)</h3>
                    <p className="card-subtitle">
                      {selectedStoreType !== "all"
                        ? `Contrasting Store Type ${selectedStoreType.toUpperCase()} vs other formats (α = 0.05)`
                        : "Simultaneous 95% confidence intervals controlling Family-Wise Error Rate"}
                    </p>
                  </div>
                </div>
                <span className="badge-tag">
                  {selectedStoreType !== "all" ? `Type ${selectedStoreType.toUpperCase()} Highlighted` : "FWER α = 0.05"}
                </span>
              </div>

              <div className="chart-container">
                <ResponsiveContainer width="100%" height={220}>
                  <BarChart
                    data={tukeyPlotData}
                    layout="vertical"
                    margin={{ top: 5, right: 30, left: 35, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.3} horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                      tickFormatter={(v) => `€${(v / 1000).toFixed(1)}k`}
                    />
                    <YAxis
                      type="category"
                      dataKey="comparison"
                      tick={{ fontSize: 11, fill: "var(--text-secondary)", fontWeight: 600 }}
                    />
                    <ReferenceLine x={0} stroke="var(--danger)" strokeDasharray="3 3" />
                    <Tooltip
                      formatter={(val, _name, item) => {
                        const payload = item?.payload as {
                          ci_lower: number;
                          ci_upper: number;
                          significant: boolean;
                        };
                        return [
                          `Diff: €${Number(val).toLocaleString()} [95% CI: €${payload?.ci_lower.toLocaleString()} to €${payload?.ci_upper.toLocaleString()}]`,
                          payload?.significant ? "Statistically Significant (p < 0.05)" : "Inconclusive",
                        ];
                      }}
                      contentStyle={{
                        backgroundColor: "var(--card-bg)",
                        borderColor: "var(--card-border)",
                        color: "var(--text-primary)",
                        borderRadius: "8px",
                        boxShadow: "var(--shadow-md)",
                      }}
                    />
                    <Bar dataKey="mean_diff" name="Mean Difference" radius={[0, 4, 4, 0]}>
                      {tukeyPlotData.map((entry, idx) => {
                        const isHighlighted =
                          selectedStoreType !== "all" &&
                          entry.comparison.toLowerCase().includes(selectedStoreType.toLowerCase());
                        const isDimmed = selectedStoreType !== "all" && !isHighlighted;
                        return (
                          <Cell
                            key={`cell-tukey-${idx}`}
                            fill={
                              isDimmed
                                ? "rgba(148, 163, 184, 0.2)"
                                : entry.mean_diff >= 0
                                ? "var(--accent)"
                                : "rgba(239, 68, 68, 0.85)"
                            }
                            opacity={isDimmed ? 0.35 : 1}
                          />
                        );
                      })}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>
          </div>

          {/* Group Dispersion Dual-Axis Chart */}
          <article className="card group-dispersion-card">
            <div className="card-header">
              <div className="header-with-icon">
                <Scale size={18} className="text-accent" />
                <div>
                  <h3 className="card-title">Store Concept Volume & Volatility Dispersion</h3>
                  <p className="card-subtitle">
                    {selectedStoreType !== "all"
                      ? `Dual-axis volume (nᵢ) & variance (sᵢ) · Highlighting Type ${selectedStoreType.toUpperCase()}`
                      : "Dual-axis observation depth (nᵢ records) alongside daily sales standard deviation (sᵢ)"}
                  </p>
                </div>
              </div>
              <span className="badge-tag info">
                {selectedStoreType !== "all" ? `Type ${selectedStoreType.toUpperCase()} In Focus` : "Sample Dispersion"}
              </span>
            </div>

            <div className="chart-container">
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={dispersionChartData} margin={{ top: 10, right: 30, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis
                    dataKey="group"
                    tick={{ fontSize: 12, fill: "var(--text-secondary)", fontWeight: 600 }}
                  />
                  <YAxis
                    yAxisId="left"
                    orientation="left"
                    tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                    tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                    tickFormatter={(v) => `€${(v / 1000).toFixed(1)}k`}
                  />
                  <Tooltip
                    formatter={(val, name) => [
                      name === "Record Volume (nᵢ)"
                        ? `${formatNumber(Number(val))} days`
                        : `€${Number(val).toLocaleString()}`,
                      name,
                    ]}
                    contentStyle={{
                      backgroundColor: "var(--card-bg)",
                      borderColor: "var(--card-border)",
                      color: "var(--text-primary)",
                      borderRadius: "8px",
                      boxShadow: "var(--shadow-md)",
                    }}
                  />
                  <Legend wrapperStyle={{ paddingTop: "8px" }} />
                  <Bar
                    yAxisId="left"
                    dataKey="records"
                    name="Record Volume (nᵢ)"
                    radius={[4, 4, 0, 0]}
                  >
                    {dispersionChartData.map((entry, idx) => {
                      const isSelected =
                        selectedStoreType !== "all" &&
                        entry.group.toLowerCase().includes(`type ${selectedStoreType.toLowerCase()}`);
                      const isDimmed = selectedStoreType !== "all" && !isSelected;
                      return (
                        <Cell
                          key={`disp-left-${idx}`}
                          fill="var(--accent)"
                          opacity={isDimmed ? 0.35 : 1}
                        />
                      );
                    })}
                  </Bar>
                  <Bar
                    yAxisId="right"
                    dataKey="std_dev"
                    name="Sales Std Dev (sᵢ)"
                    radius={[4, 4, 0, 0]}
                  >
                    {dispersionChartData.map((entry, idx) => {
                      const isSelected =
                        selectedStoreType !== "all" &&
                        entry.group.toLowerCase().includes(`type ${selectedStoreType.toLowerCase()}`);
                      const isDimmed = selectedStoreType !== "all" && !isSelected;
                      return (
                        <Cell
                          key={`disp-right-${idx}`}
                          fill="var(--warning)"
                          opacity={isDimmed ? 0.35 : 1}
                        />
                      );
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </article>
        </section>
      )}

      {/* Tables Grid: Store Types & Top Performing Stores */}
      <div className="charts-grid-2col">
        {/* Store Type Performance */}
        <section className="card">
          <div className="card-header">
            <div className="header-with-icon">
              <BarChart3 size={18} className="text-accent" />
              <div>
                <h3 className="card-title">Store Type Performance</h3>
                <p className="card-subtitle">
                  {selectedPromo !== "all"
                    ? `Aggregated volume under ${selectedPromo === "promo" ? "active promotions" : "regular days"} across store formats`
                    : "Aggregated volume and mean sales across store formats"}
                </p>
              </div>
            </div>
          </div>

          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Store Type</th>
                  <th>Total Sales</th>
                  <th>Average / Record</th>
                </tr>
              </thead>
              <tbody>
                {stores.map((s) => {
                  const isSelected =
                    selectedStoreType.toLowerCase() === s.StoreType.toLowerCase();
                  return (
                    <tr
                      key={s.StoreType}
                      className={isSelected ? "selected-cohort-row" : ""}
                      onClick={() => handleStoreTypeChange(isSelected ? "all" : s.StoreType.toLowerCase())}
                      style={{ cursor: "pointer" }}
                      title={`Click to filter whole dashboard by Store Type ${s.StoreType}`}
                    >
                      <td>
                        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                          <span className={`store-badge ${isSelected ? "selected-badge" : ""}`}>
                            Type {s.StoreType}
                          </span>
                          {isSelected && (
                            <span className="badge-tag accent" style={{ fontSize: "10px", padding: "1px 6px" }}>
                              Active Filter
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="font-semibold tabular-nums">{formatMoney(s.total_sales)}</td>
                      <td className="text-muted tabular-nums">
                        {formatMoney(s.average_record_sales)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Top-Performing Stores */}
        <section className="card">
          <div className="card-header" style={{ flexWrap: "wrap", gap: "8px" }}>
            <div className="header-with-icon">
              <Award size={18} className="text-accent" />
              <div>
                <h3 className="card-title">Top-Performing Stores</h3>
                <p className="card-subtitle">
                  {selectedStoreType === "all"
                    ? "Top stores ranked by cumulative sales revenue"
                    : `Filtered to Store Type ${selectedStoreType.toUpperCase()} locations (${filteredTopStores.length} stores)`}
                </p>
              </div>
            </div>
            <div style={{ display: "flex", gap: "4px" }}>
              {(["all", "a", "b", "c", "d"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => handleStoreTypeChange(t)}
                  className={`preset-pill ${selectedStoreType === t ? "active" : ""}`}
                  style={{ fontSize: "11px", padding: "2px 8px" }}
                  title={`Filter top stores to Type ${t}`}
                >
                  {t === "all" ? "All Formats" : `Type ${t}`}
                </button>
              ))}
            </div>
          </div>

          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Store ID</th>
                  <th>Type</th>
                  <th>Total Revenue</th>
                  <th>Avg Daily</th>
                  <th>Records</th>
                </tr>
              </thead>
              <tbody>
                {filteredTopStores.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="empty-table-cell" style={{ textAlign: "center", padding: "20px" }}>
                      No top stores found for {cohortLabel}.
                    </td>
                  </tr>
                ) : (
                  filteredTopStores.map((store, idx) => (
                    <tr key={store.store}>
                      <td>
                        <div className="store-rank-cell">
                          <span className="rank-indicator">#{idx + 1}</span>
                          {onSelectPage ? (
                            <button
                              type="button"
                              onClick={() => onSelectPage("dataset")}
                              title="Inspect in Dataset Explorer"
                              style={{
                                background: "none",
                                border: "none",
                                padding: 0,
                                color: "var(--accent)",
                                fontWeight: 600,
                                cursor: "pointer",
                                textDecoration: "underline",
                                fontSize: "13px",
                              }}
                            >
                              Store {store.store}
                            </button>
                          ) : (
                            <span>Store {store.store}</span>
                          )}
                        </div>
                      </td>
                      <td>
                        <span className="store-badge">Type {store.store_type}</span>
                      </td>
                      <td className="font-semibold font-tabular">
                        {formatMoney(store.total_sales)}
                      </td>
                      <td className="font-tabular">{formatMoney(store.average_sales)}</td>
                      <td className="text-muted font-tabular">
                        {formatNumber(store.record_count)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Data Quality Warning Notice */}
      <section className="alert-banner warning">
        <AlertTriangle size={22} className="alert-icon" />
        <div className="alert-content">
          <h4>Data Quality & Zero-Sales Records Notice</h4>
          <p>
            <strong>{formatNumber(dashboard.zero_sales_records)}</strong>{" "}
            records in this dataset report exactly zero sales. These instances
            primarily represent closed store days (Sundays, regional holidays, or
            refurbishments) and should not be confused with trading days that
            generated zero demand.
          </p>
          <small>
            Observed promotion contrasts reflect non-random observational
            conditions and do not constitute controlled causal proof.
          </small>
        </div>
      </section>
    </div>
  );
};
