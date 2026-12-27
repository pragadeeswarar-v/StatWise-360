// Reading this as: Statistical Hypothesis Testing & ANOVA Workbench for retail analysts, with an analytical high-contrast language, leaning toward quantitative workbench with electric cobalt signals.
// Dial calibrations: DESIGN_VARIANCE = 7 | MOTION_INTENSITY = 5 | VISUAL_DENSITY = 8

import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Cell,
  ReferenceLine,
} from "recharts";
import {
  Scale,
  Play,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Info,
  Layers,
  Activity,
  FileCheck2,
  Sparkles,
  BarChart3,
  Sliders,
  Filter,
  BookOpen,
  ArrowRight,
  Download,
} from "lucide-react";
import { api, formatNumber } from "../services/api";
import { LoadingSpinner } from "../components/common/LoadingSpinner";
import { ErrorMessage } from "../components/common/ErrorMessage";
import type {
  PageId,
  AnovaRequest,
  AnovaResponse,
  AnovaOptionsResponse,
  AnovaOptionDataset,
} from "../types";

const ALPHA_OPTIONS = [0.01, 0.05, 0.1];

interface AnovaPageProps {
  onSelectPage?: (page: PageId) => void;
}

export const AnovaPage: React.FC<AnovaPageProps> = ({ onSelectPage }) => {
  const [options, setOptions] = useState<AnovaOptionsResponse | null>(null);
  const [selectedDatasetId, setSelectedDatasetId] = useState<string>("rossmann");
  const [selectedResponse, setSelectedResponse] = useState<string>("Sales");
  const [selectedGroup, setSelectedGroup] = useState<string>("StoreType");
  const [selectedAlpha, setSelectedAlpha] = useState<number>(0.05);
  const [openOnly, setOpenOnly] = useState<boolean>(true);

  const [anovaData, setAnovaData] = useState<AnovaResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [running, setRunning] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Active dataset metadata
  const currentDatasetMeta: AnovaOptionDataset | undefined = useMemo(() => {
    return options?.datasets.find((d) => d.id === selectedDatasetId);
  }, [options, selectedDatasetId]);

  // Load available ANOVA datasets and options on mount
  useEffect(() => {
    async function loadOptions() {
      try {
        const opts = await api.getAnovaOptions();
        setOptions(opts);
        const defaultDs = opts.datasets.find((d) => d.id === "rossmann") || opts.datasets[0];
        if (defaultDs) {
          setSelectedDatasetId(defaultDs.id);
          setSelectedResponse(defaultDs.response_columns[0]?.id || "Sales");
          setSelectedGroup(defaultDs.group_columns[0]?.id || "StoreType");
          setOpenOnly(defaultDs.default_open_only);
        }
      } catch (err) {
        console.error("Failed to load ANOVA options:", err);
        setError("Unable to load ANOVA configuration from backend.");
      }
    }
    loadOptions();
  }, []);

  // Execute ANOVA computation
  const runAnalysis = useCallback(
    async (params?: Partial<AnovaRequest>) => {
      setRunning(true);
      setError(null);
      try {
        const payload: AnovaRequest = {
          dataset: params?.dataset ?? selectedDatasetId,
          response_column: params?.response_column ?? selectedResponse,
          group_column: params?.group_column ?? selectedGroup,
          alpha: params?.alpha ?? selectedAlpha,
          open_only: params?.open_only ?? (selectedDatasetId === "rossmann" ? openOnly : false),
        };
        const result = await api.runAnova(payload);
        setAnovaData(result);
      } catch (err: unknown) {
        console.error("ANOVA execution failed:", err);
        const errorDetail =
          (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ||
          "Failed to compute ANOVA. Check variable parameters and backend logs.";
        setError(String(errorDetail));
      } finally {
        setRunning(false);
        setLoading(false);
      }
    },
    [selectedDatasetId, selectedResponse, selectedGroup, selectedAlpha, openOnly]
  );

  // Initial load once options are fetched
  useEffect(() => {
    if (options && options.datasets.length > 0 && !anovaData && !error) {
      runAnalysis();
    }
  }, [options, anovaData, error, runAnalysis]);

  // Handle dataset switch
  const handleDatasetChange = (newDsId: string) => {
    setSelectedDatasetId(newDsId);
    const ds = options?.datasets.find((d) => d.id === newDsId);
    if (ds) {
      const newResp = ds.response_columns[0]?.id || "";
      const newGrp = ds.group_columns[0]?.id || "";
      const newOpen = ds.default_open_only;
      setSelectedResponse(newResp);
      setSelectedGroup(newGrp);
      setOpenOnly(newOpen);
      runAnalysis({
        dataset: newDsId,
        response_column: newResp,
        group_column: newGrp,
        open_only: newOpen,
      });
    }
  };

  // Helper for p-value formatting
  const formatPValue = (p: number) => {
    if (p < 0.0001) return "< 0.0001 (p ≈ 0.000)";
    return p.toFixed(4);
  };

  const handleExportAnovaCsv = () => {
    if (!anovaData) return;
    const lines: string[] = [];
    lines.push(`"ONE-WAY ANOVA SUMMARY REPORT"`);
    lines.push(`"Dataset","${anovaData.dataset_name}","Response","${anovaData.response_column}","Factor","${anovaData.group_column}"`);
    lines.push(`"F-Statistic",${anovaData.f_statistic},"p-Value",${anovaData.p_value},"F-Critical",${anovaData.f_critical},"Alpha",${anovaData.alpha}`);
    lines.push(`"Eta-Squared",${anovaData.eta_squared},"Omega-Squared",${anovaData.omega_squared},"Grand Mean",${anovaData.grand_mean}`);
    lines.push("");
    lines.push(`"ANOVA TABLE"`);
    lines.push(`"Source","SS","df","MS","F","p-value"`);
    anovaData.anova_table.forEach((r) => {
      lines.push(`"${r.source}",${r.ss},${r.df},${r.ms ?? ""},${r.f_stat ?? ""},${r.p_value ?? ""}`);
    });
    lines.push("");
    lines.push(`"GROUP DESCRIPTIVES"`);
    lines.push(`"Group","n","Mean","Std","SE","CI_Lower_95","CI_Upper_95"`);
    anovaData.group_stats.forEach((g) => {
      lines.push(`"${g.group}",${g.n},${g.mean},${g.std},${g.se},${g.ci_lower},${g.ci_upper}`);
    });
    lines.push("");
    lines.push(`"TUKEY HSD CONTRASTS"`);
    lines.push(`"Group 1","Group 2","Mean Diff","SE","q-stat","p-value","CI Lower","CI Upper","Reject H0"`);
    anovaData.post_hoc_tukey.forEach((t) => {
      lines.push(`"${t.group1}","${t.group2}",${t.mean_diff},${t.se},${t.q_stat},${t.p_value},${t.ci_lower},${t.ci_upper},${t.reject_h0}`);
    });

    const csvContent = lines.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `anova_${selectedDatasetId}_${selectedResponse}_${selectedGroup}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // 1. Group Means Chart Data
  const chartData = useMemo(() => {
    if (!anovaData) return [];
    return anovaData.group_stats.map((g) => ({
      group: g.group,
      mean: g.mean,
      ci_lower: g.ci_lower,
      ci_upper: g.ci_upper,
      n: g.n,
      std: g.std,
      se: g.se,
    }));
  }, [anovaData]);

  const grandMean = anovaData?.grand_mean ?? 0;

  return (
    <div className="page-container anova-page">
      {/* 1. TOP CONTROL BAR */}
      <section className="card anova-control-card">
        <div className="card-header">
          <div className="header-with-icon">
            <Scale size={22} className="text-accent" />
            <div>
              <h3 className="card-title">One-Way ANOVA & Hypothesis Testing</h3>
              <p className="card-subtitle">
                Compare continuous numeric outcomes across categorical treatments with parametric F-tests, effect sizes, and post-hoc contrasts
              </p>
            </div>
          </div>
          <div className="badge-cluster">
            <span className="badge-tag">Parametric F-Test</span>
            <span className="badge-tag accent">Tukey HSD Post-Hoc</span>
          </div>
        </div>

        <div className="anova-controls-grid">
          {/* Dataset Selector */}
          <div className="control-group">
            <label className="control-label" htmlFor="dataset-select">
              <Layers size={14} className="label-icon" />
              Dataset Source
            </label>
            <select
              id="dataset-select"
              className="select-input"
              value={selectedDatasetId}
              onChange={(e) => handleDatasetChange(e.target.value)}
              disabled={running}
            >
              {options?.datasets.map((ds) => (
                <option key={ds.id} value={ds.id}>
                  {ds.name}
                </option>
              ))}
            </select>
          </div>

          {/* Response Column */}
          <div className="control-group">
            <label className="control-label" htmlFor="response-select">
              <Activity size={14} className="label-icon" />
              Numeric Response (Y)
            </label>
            <select
              id="response-select"
              className="select-input"
              value={selectedResponse}
              onChange={(e) => setSelectedResponse(e.target.value)}
              disabled={running}
            >
              {currentDatasetMeta?.response_columns.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.label}
                </option>
              ))}
            </select>
          </div>

          {/* Group Column */}
          <div className="control-group">
            <label className="control-label" htmlFor="group-select">
              <BarChart3 size={14} className="label-icon" />
              Grouping Factor (X)
            </label>
            <select
              id="group-select"
              className="select-input"
              value={selectedGroup}
              onChange={(e) => setSelectedGroup(e.target.value)}
              disabled={running}
            >
              {currentDatasetMeta?.group_columns.map((col) => (
                <option key={col.id} value={col.id}>
                  {col.label}
                </option>
              ))}
            </select>
          </div>

          {/* Alpha Selector */}
          <div className="control-group">
            <label className="control-label">
              <Sliders size={14} className="label-icon" />
              Significance Level (α)
            </label>
            <div className="alpha-pill-group">
              {ALPHA_OPTIONS.map((alphaVal) => (
                <button
                  key={alphaVal}
                  type="button"
                  className={`alpha-btn ${selectedAlpha === alphaVal ? "active" : ""}`}
                  onClick={() => setSelectedAlpha(alphaVal)}
                  disabled={running}
                >
                  {alphaVal}
                </button>
              ))}
            </div>
          </div>

          {/* Filter Open Toggle (if supported) */}
          {currentDatasetMeta?.supports_open_filter && (
            <div className="control-group filter-toggle-group">
              <label className="control-label">
                <Filter size={14} className="label-icon" />
                Store Filter Rule
              </label>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={openOnly}
                  onChange={(e) => setOpenOnly(e.target.checked)}
                  disabled={running}
                />
                <span>Open stores only (<code>Open == 1</code>)</span>
              </label>
            </div>
          )}

          {/* Run Action Button */}
          <div className="control-group action-group">
            <button
              className="btn btn-primary run-anova-btn"
              onClick={() => runAnalysis()}
              disabled={running}
            >
              {running ? (
                <>
                  <span className="spinner-border-sm" />
                  <span>Computing F-Test...</span>
                </>
              ) : (
                <>
                  <Play size={16} />
                  <span>Execute ANOVA</span>
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* ERROR DISPLAY */}
      {error && (
        <ErrorMessage
          message={error}
          onRetry={() => runAnalysis()}
        />
      )}

      {/* LOADING STATE */}
      {loading && !anovaData && (
        <LoadingSpinner message="Calculating parametric sums of squares, F-statistic, and diagnostics..." />
      )}

      {/* RESULTS DISPLAY */}
      {anovaData && (
        <>
          {/* DATASET NATURE BANNER */}
          <div
            className={`alert-banner ${
              anovaData.is_educational ? "info" : "warning"
            } anova-nature-banner`}
          >
            {anovaData.is_educational ? (
              <Sparkles size={22} className="alert-icon text-accent" />
            ) : (
              <AlertTriangle size={22} className="alert-icon text-warning" />
            )}
            <div className="alert-content">
              <h4>
                {anovaData.is_educational
                  ? "Educational Textbook Reference Dataset (Randomized Controlled Trial)"
                  : "Real-World Observational Dataset: Longitudinal Rossmann Records"}
              </h4>
              <p>
                {anovaData.is_educational
                  ? "This reference sample consists of n=90 stores randomized across 3 balanced merchandising treatments. Observations are independent, identically distributed, and free from repeated store-level autocorrelation."
                  : anovaData.diagnostics.repeated_measures_warning}
              </p>
              <div className="cleaning-accounting-pill">
                <span>Cleaning Audit:</span>
                <code>Initial Rows: {formatNumber(anovaData.cleaning_summary.initial_rows)}</code>
                {anovaData.cleaning_summary.excluded_closed_stores > 0 && (
                  <code>Closed Excluded: {formatNumber(anovaData.cleaning_summary.excluded_closed_stores)}</code>
                )}
                {anovaData.cleaning_summary.excluded_missing_or_invalid > 0 && (
                  <code>Missing Excluded: {formatNumber(anovaData.cleaning_summary.excluded_missing_or_invalid)}</code>
                )}
                <strong className="text-accent">
                  Analyzed Records (N): {formatNumber(anovaData.cleaning_summary.analyzed_rows)}
                </strong>
              </div>
            </div>
          </div>

          {/* 2. HERO SPLIT: HYPOTHESES & STATISTICAL DECISION */}
          <div className="anova-hero-grid">
            {/* Hypotheses Card */}
            <article className="card hypothesis-card">
              <div className="card-header">
                <div className="header-with-icon">
                  <FileCheck2 size={20} className="text-accent" />
                  <div>
                    <h4 className="card-title">Statistical Hypotheses</h4>
                    <p className="card-subtitle">Formal null and alternative formulations</p>
                  </div>
                </div>
                <span className="badge-tag">Two-Tailed Omnibus</span>
              </div>

              <div className="hypotheses-list">
                <div className="hypo-item h0">
                  <span className="hypo-badge">H₀</span>
                  <div className="hypo-body">
                    <strong className="hypo-title">Null Hypothesis</strong>
                    <p className="hypo-text">{anovaData.h0_statement}</p>
                    <code className="hypo-formula">μ₁ = μ₂ = ... = μₖ</code>
                  </div>
                </div>

                <div className="hypo-item h1">
                  <span className="hypo-badge">H₁</span>
                  <div className="hypo-body">
                    <strong className="hypo-title">Alternative Hypothesis</strong>
                    <p className="hypo-text">{anovaData.h1_statement}</p>
                    <code className="hypo-formula">∃ i, j : μᵢ ≠ μⱼ</code>
                  </div>
                </div>
              </div>

              <div className="alpha-badge-footer">
                <span>Significance Threshold (α):</span>
                <strong>{anovaData.alpha}</strong>
                <span className="divider-dot">•</span>
                <span>Response Variable:</span>
                <strong>{anovaData.response_column}</strong>
                <span className="divider-dot">•</span>
                <span>Factor Groups (k):</span>
                <strong>{anovaData.group_stats.length}</strong>
              </div>
            </article>

            {/* Decision & Key Metrics */}
            <article className="card decision-hero-card">
              <div className="card-header">
                <div className="header-with-icon">
                  <Activity size={20} className="text-accent" />
                  <div>
                    <h4 className="card-title">Test Outcome & Decision</h4>
                    <p className="card-subtitle">Omnibus F-Test statistical evaluation</p>
                  </div>
                </div>
                <div
                  className={`decision-badge ${
                    anovaData.decision === "Reject H0" ? "reject-h0" : "fail-reject"
                  }`}
                >
                  {anovaData.decision === "Reject H0" ? (
                    <>
                      <CheckCircle2 size={16} />
                      <span>Reject H₀ (Statistically Significant)</span>
                    </>
                  ) : (
                    <>
                      <XCircle size={16} />
                      <span>Fail to Reject H₀ (Inconclusive)</span>
                    </>
                  )}
                </div>
              </div>

              {/* Bento 4-pack metrics */}
              <div className="anova-metrics-pack">
                <div className="metric-box">
                  <span className="metric-label">F-Statistic</span>
                  <span className="metric-val text-accent font-tabular">
                    {anovaData.f_statistic.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                  <span className="metric-sub">Between / Within MS</span>
                </div>

                <div className="metric-box">
                  <span className="metric-label">F-Critical (F_crit)</span>
                  <span className="metric-val font-tabular">
                    {anovaData.f_critical.toFixed(4)}
                  </span>
                  <span className="metric-sub">at α = {anovaData.alpha}</span>
                </div>

                <div className="metric-box">
                  <span className="metric-label">p-Value</span>
                  <span
                    className={`metric-val font-tabular ${
                      anovaData.p_value < anovaData.alpha ? "text-success" : "text-muted"
                    }`}
                  >
                    {formatPValue(anovaData.p_value)}
                  </span>
                  <span className="metric-sub">
                    {anovaData.p_value < anovaData.alpha ? "p < α (Significant)" : "p ≥ α"}
                  </span>
                </div>

                <div className="metric-box">
                  <span className="metric-label">Effect Size (η²)</span>
                  <span className="metric-val text-accent font-tabular">
                    {(anovaData.eta_squared * 100).toFixed(2)}%
                  </span>
                  <span className="metric-sub">
                    {anovaData.eta_squared < 0.01
                      ? "Negligible"
                      : anovaData.eta_squared < 0.06
                      ? "Small Effect"
                      : anovaData.eta_squared < 0.14
                      ? "Medium Effect"
                      : "Large Effect"}
                  </span>
                </div>
              </div>

              {/* Interpretation footer */}
              <div className="decision-footer-note">
                <Info size={16} className="text-accent" />
                <p>{anovaData.plain_english_interpretation}</p>
              </div>
            </article>
          </div>

          {/* 3. GROUP MEANS VISUALIZATION & DESCRIPTIVES (7:5 BENTO SPLIT) */}
          <div className="anova-bento-split">
            {/* Group Means Chart */}
            <article className="card bento-chart-card">
              <div className="card-header">
                <div>
                  <h4 className="card-title">
                    Group Means & Grand Mean Baseline
                  </h4>
                  <p className="card-subtitle">
                    Sample means for each {anovaData.group_column} category against portfolio grand mean
                  </p>
                </div>
                <div className="legend-indicator">
                  <span className="legend-line" />
                  <small>Grand Mean ({grandMean.toLocaleString(undefined, { maximumFractionDigits: 1 })})</small>
                </div>
              </div>

              <div className="chart-container" style={{ height: 320 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={chartData}
                    margin={{ top: 20, right: 30, left: 20, bottom: 25 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
                    <XAxis
                      dataKey="group"
                      tick={{ fill: "var(--text-secondary)", fontSize: 12 }}
                      label={{
                        value: `Group: ${anovaData.group_column}`,
                        position: "insideBottom",
                        offset: -12,
                        fill: "var(--text-muted)",
                        fontSize: 12,
                      }}
                    />
                    <YAxis
                      tick={{ fill: "var(--text-secondary)", fontSize: 11 }}
                      tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : String(v))}
                      label={{
                        value: `Mean ${anovaData.response_column}`,
                        angle: -90,
                        position: "insideLeft",
                        fill: "var(--text-muted)",
                        fontSize: 12,
                      }}
                    />
                    <Tooltip
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          const d = payload[0].payload;
                          return (
                            <div className="custom-tooltip">
                              <p className="tooltip-title">
                                {anovaData.group_column}: <strong>{d.group}</strong>
                              </p>
                              <div className="tooltip-row">
                                <span>Sample Size (n):</span>
                                <strong className="font-tabular">{formatNumber(d.n)}</strong>
                              </div>
                              <div className="tooltip-row">
                                <span>Mean ({anovaData.response_column}):</span>
                                <strong className="font-tabular text-accent">
                                  {d.mean.toLocaleString(undefined, {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}
                                </strong>
                              </div>
                              <div className="tooltip-row">
                                <span>Std Dev (s):</span>
                                <strong className="font-tabular">
                                  {d.std.toLocaleString(undefined, {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}
                                </strong>
                              </div>
                              <div className="tooltip-row">
                                <span>95% CI Range:</span>
                                <strong className="font-tabular">
                                  [{d.ci_lower.toFixed(1)}, {d.ci_upper.toFixed(1)}]
                                </strong>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <ReferenceLine
                      y={grandMean}
                      stroke="#ef4444"
                      strokeDasharray="4 4"
                      label={{
                        value: `Grand Mean: ${grandMean.toFixed(1)}`,
                        fill: "#ef4444",
                        fontSize: 11,
                        position: "top",
                      }}
                    />
                    <Bar dataKey="mean" radius={[6, 6, 0, 0]}>
                      {chartData.map((_, index) => (
                        <Cell
                          key={`cell-${index}`}
                          fill={index % 2 === 0 ? "var(--accent)" : "#0284c7"}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </article>

            {/* Group Descriptives Table */}
            <article className="card bento-table-card">
              <div className="card-header">
                <div>
                  <h4 className="card-title">Group Descriptives</h4>
                  <p className="card-subtitle">
                    Sample size, variance, standard error, and 95% Confidence Intervals
                  </p>
                </div>
                <span className="badge-tag">k = {anovaData.group_stats.length} Groups</span>
              </div>

              <div className="table-responsive">
                <table className="data-table compact-table">
                  <thead>
                    <tr>
                      <th>Group</th>
                      <th className="text-right">nᵢ</th>
                      <th className="text-right">Mean (ȳᵢ)</th>
                      <th className="text-right">Std Dev (sᵢ)</th>
                      <th className="text-right">Std Error</th>
                      <th className="text-right">95% CI</th>
                    </tr>
                  </thead>
                  <tbody>
                    {anovaData.group_stats.map((g) => (
                      <tr key={g.group}>
                        <td>
                          <span className="group-badge">{g.group}</span>
                        </td>
                        <td className="text-right font-tabular">
                          {formatNumber(g.n)}
                        </td>
                        <td className="text-right font-tabular font-semibold">
                          {g.mean.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="text-right font-tabular">
                          {g.std.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="text-right font-tabular">{g.se.toFixed(2)}</td>
                        <td className="text-right font-tabular ci-cell">
                          [{g.ci_lower.toFixed(1)}, {g.ci_upper.toFixed(1)}]
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="grand-mean-callout">
                <span>Total Sample Grand Mean:</span>
                <strong className="font-tabular text-accent">
                  {grandMean.toLocaleString(undefined, {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </strong>
                <span className="divider-dot">•</span>
                <span>Total Analyzed (N):</span>
                <strong className="font-tabular">
                  {formatNumber(anovaData.cleaning_summary.analyzed_rows)}
                </strong>
              </div>
            </article>
          </div>

          {/* 4. COMPLETE ANOVA SUMMARY TABLE */}
          <section className="card">
            <div className="card-header" style={{ flexWrap: "wrap", gap: "8px" }}>
              <div className="header-with-icon">
                <BarChart3 size={20} className="text-accent" />
                <div>
                  <h4 className="card-title">ANOVA Summary Table</h4>
                  <p className="card-subtitle">
                    Partitioning of Sums of Squares (SS) and Mean Squares (MS) across variation sources
                  </p>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                <button
                  type="button"
                  onClick={handleExportAnovaCsv}
                  className="btn btn-secondary"
                  style={{ fontSize: "12px", padding: "6px 12px", display: "inline-flex", alignItems: "center", gap: "6px" }}
                  title="Export complete ANOVA table, group descriptives, and Tukey contrasts as CSV"
                >
                  <Download size={14} />
                  Export ANOVA Report
                </button>
                <span className="badge-tag">Degrees of Freedom Breakdown</span>
              </div>
            </div>

            <div className="table-responsive">
              <table className="data-table anova-table">
                <thead>
                  <tr>
                    <th>Source of Variation</th>
                    <th className="text-right">Sum of Squares (SS)</th>
                    <th className="text-right">Degrees of Freedom (df)</th>
                    <th className="text-right">Mean Square (MS)</th>
                    <th className="text-right">F-Statistic</th>
                    <th className="text-right">p-Value</th>
                  </tr>
                </thead>
                <tbody>
                  {anovaData.anova_table.map((row) => (
                    <tr
                      key={row.source}
                      className={row.source === "Total" ? "total-row" : ""}
                    >
                      <td className="font-semibold">{row.source}</td>
                      <td className="text-right font-tabular">
                        {row.ss.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </td>
                      <td className="text-right font-tabular">
                        {formatNumber(row.df)}
                      </td>
                      <td className="text-right font-tabular">
                        {row.ms !== null
                          ? row.ms.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })
                          : "—"}
                      </td>
                      <td className="text-right font-tabular font-semibold">
                        {row.f_stat !== null
                          ? row.f_stat.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })
                          : "—"}
                      </td>
                      <td className="text-right font-tabular">
                        {row.p_value !== null ? formatPValue(row.p_value) : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="card-footer-tip">
              <span>Mathematical Identity:</span>
              <code>SST = SSB + SSW</code>
              <span className="divider-dot">•</span>
              <code>MSB = SSB / (k - 1)</code>
              <span className="divider-dot">•</span>
              <code>MSW = SSW / (N - k)</code>
              <span className="divider-dot">•</span>
              <code>F = MSB / MSW</code>
            </div>
          </section>

          {/* 7. TUKEY HSD POST-HOC COMPARISONS */}
          <section className="card">
            <div className="card-header">
              <div className="header-with-icon">
                <Scale size={20} className="text-accent" />
                <div>
                  <h4 className="card-title">Tukey HSD Post-Hoc Pairwise Contrasts</h4>
                  <p className="card-subtitle">
                    Honestly Significant Difference (Tukey-Kramer) pairwise comparisons controlling Family-Wise Error Rate (FWER)
                  </p>
                </div>
              </div>
              <span className="badge-tag">Simultaneous CI (α = {anovaData.alpha})</span>
            </div>

            {anovaData.post_hoc_tukey.length > 0 ? (
              <div className="table-responsive">
                <table className="data-table tukey-table">
                  <thead>
                    <tr>
                      <th>Contrast (Group 1 vs Group 2)</th>
                      <th className="text-right">Mean Diff (ȳ₂ - ȳ₁)</th>
                      <th className="text-right">Std Error</th>
                      <th className="text-right">Studentized Range (q)</th>
                      <th className="text-right">Adjusted p-value</th>
                      <th className="text-right">95% Simultaneous CI</th>
                      <th className="text-center">Statistical Difference</th>
                    </tr>
                  </thead>
                  <tbody>
                    {anovaData.post_hoc_tukey.map((t) => (
                      <tr key={`${t.group1}-${t.group2}`}>
                        <td>
                          <div className="contrast-pair">
                            <span className="group-badge">{t.group1}</span>
                            <span className="contrast-vs">vs</span>
                            <span className="group-badge">{t.group2}</span>
                          </div>
                        </td>
                        <td className="text-right font-tabular font-semibold">
                          {t.mean_diff >= 0 ? "+" : ""}
                          {t.mean_diff.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </td>
                        <td className="text-right font-tabular">{t.se.toFixed(2)}</td>
                        <td className="text-right font-tabular">{t.q_stat.toFixed(3)}</td>
                        <td className="text-right font-tabular">
                          {formatPValue(t.p_value)}
                        </td>
                        <td className="text-right font-tabular ci-cell">
                          [{t.ci_lower.toFixed(2)}, {t.ci_upper.toFixed(2)}]
                        </td>
                        <td className="text-center">
                          {t.reject_h0 ? (
                            <span className="status-pill pill-danger">
                              Significant (p &lt; {anovaData.alpha})
                            </span>
                          ) : (
                            <span className="status-pill pill-neutral">
                              Not Significant
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : anovaData.group_stats.length === 2 ? (
              <div className="empty-post-hoc-notice">
                <Info size={18} className="text-accent" />
                <p>
                  <strong>Two-Group Analysis (k = 2):</strong> Because only 2 groups are compared, the One-Way ANOVA F-test is mathematically identical to a two-sample t-test (F = t²). Pairwise post-hoc contrasts are redundant.
                </p>
              </div>
            ) : (
              <div className="empty-post-hoc-notice">
                <Info size={18} className="text-muted" />
                <p>
                  <strong>Omnibus Test Failed to Reject H₀:</strong> When the overall ANOVA F-test does not achieve statistical significance (p ≥ α), standard statistical rigor prohibits pairwise post-hoc tests to prevent Family-Wise Error Rate inflation.
                </p>
              </div>
            )}
          </section>

          {/* 8. ASSUMPTIONS & DIAGNOSTICS */}
          <section className="card">
            <div className="card-header">
              <div className="header-with-icon">
                <AlertTriangle size={20} className="text-warning" />
                <div>
                  <h4 className="card-title">Assumption Diagnostics & Limitations</h4>
                  <p className="card-subtitle">
                    Evaluation of variance homogeneity, residual normality, and observational independence
                  </p>
                </div>
              </div>
              <span className="badge-tag warning">Assumption Audit</span>
            </div>

            <div className="diagnostics-grid">
              {/* Levene's Test */}
              <div className="diag-card">
                <div className="diag-header">
                  <span className="diag-title">Homogeneity of Variances</span>
                  <span className="badge-tag">Levene Test (Median)</span>
                </div>
                <div className="diag-body">
                  <div className="diag-stat-row">
                    <span>Levene Statistic:</span>
                    <strong className="font-tabular">
                      {anovaData.diagnostics.levene_stat !== null
                        ? anovaData.diagnostics.levene_stat.toFixed(4)
                        : "N/A"}
                    </strong>
                  </div>
                  <div className="diag-stat-row">
                    <span>p-Value:</span>
                    <strong className="font-tabular">
                      {anovaData.diagnostics.levene_p_value !== null
                        ? formatPValue(anovaData.diagnostics.levene_p_value)
                        : "N/A"}
                    </strong>
                  </div>
                  <div className="diag-status">
                    {anovaData.diagnostics.levene_equal_variance_assumed ? (
                      <span className="status-pill pill-success">
                        Equal Variances Supported (p ≥ α)
                      </span>
                    ) : (
                      <span className="status-pill pill-warning">
                        Unequal Variances Detected (Heteroscedasticity)
                      </span>
                    )}
                  </div>
                  <p className="diag-desc">
                    One-Way ANOVA is robust to moderate variance inequality when group sample sizes are balanced or large. However, extreme differences warrant consideration of Welch's ANOVA or non-parametric tests.
                  </p>
                </div>
              </div>

              {/* Normality Test */}
              <div className="diag-card">
                <div className="diag-header">
                  <span className="diag-title">Residual Normality</span>
                  <span className="badge-tag">{anovaData.diagnostics.normality_test_name.split("(")[0]}</span>
                </div>
                <div className="diag-body">
                  <div className="diag-stat-row">
                    <span>Residual Skewness:</span>
                    <strong className="font-tabular">{anovaData.diagnostics.skewness.toFixed(3)}</strong>
                  </div>
                  <div className="diag-stat-row">
                    <span>Excess Kurtosis:</span>
                    <strong className="font-tabular">{anovaData.diagnostics.kurtosis.toFixed(3)}</strong>
                  </div>
                  <div className="diag-stat-row">
                    <span>Test Statistic:</span>
                    <strong className="font-tabular">
                      {anovaData.diagnostics.normality_stat !== null
                        ? anovaData.diagnostics.normality_stat.toFixed(2)
                        : "N/A"}
                    </strong>
                  </div>
                  <div className="diag-status">
                    {anovaData.diagnostics.normality_p_value !== null &&
                    anovaData.diagnostics.normality_p_value >= anovaData.alpha ? (
                      <span className="status-pill pill-success">Normal Residuals</span>
                    ) : (
                      <span className="status-pill pill-warning">
                        Departure from Exact Normality
                      </span>
                    )}
                  </div>
                  <p className="diag-desc">
                    By the Central Limit Theorem (CLT), with large sample sizes (N &gt; 500), the sampling distribution of group means converges to normality, making the F-test asymptotically robust against residual skewness.
                  </p>
                </div>
              </div>

              {/* Independence & Large Sample Callout */}
              <div className="diag-card">
                <div className="diag-header">
                  <span className="diag-title">Independence & Sample Scale</span>
                  <span className="badge-tag">Core Requirement</span>
                </div>
                <div className="diag-body">
                  <div className="diag-stat-row">
                    <span>Analyzed Observations:</span>
                    <strong className="font-tabular">
                      {formatNumber(anovaData.cleaning_summary.analyzed_rows)}
                    </strong>
                  </div>
                  <div className="diag-stat-row">
                    <span>Variance Explained (η²):</span>
                    <strong className="font-tabular text-accent">
                      {(anovaData.eta_squared * 100).toFixed(2)}%
                    </strong>
                  </div>
                  <div className="diag-stat-row">
                    <span>Unbiased Omega (ω²):</span>
                    <strong className="font-tabular text-accent">
                      {(anovaData.omega_squared * 100).toFixed(2)}%
                    </strong>
                  </div>
                  <p className="diag-desc">
                    {anovaData.diagnostics.sample_size_warning ||
                      "Sample size is balanced and satisfies textbook parametric assumptions."}
                  </p>
                </div>
              </div>
            </div>

            {/* Critical Limitations Box */}
            <div className="limitations-summary-box">
              <h5>Methodological Constraints & Operational Boundaries</h5>
              <ul>
                {anovaData.diagnostics.limitations.map((lim, idx) => (
                  <li key={idx}>{lim}</li>
                ))}
              </ul>
            </div>
          </section>

          {/* 9. EXECUTIVE SYNTHESIS & STATISTICAL LOGIC CROSS-LINK */}
          <div className="anova-bottom-split">
            {/* Practical Significance Card */}
            <section className="card practical-significance-card">
              <div className="card-header">
                <div className="header-with-icon">
                  <Info size={20} className="text-accent" />
                  <div>
                    <h4 className="card-title">Executive Interpretation & Synthesis</h4>
                    <p className="card-subtitle">
                      Distinguishing statistical significance from commercial and practical importance
                    </p>
                  </div>
                </div>
              </div>
              <div className="practical-card-body">
                <p className="lead-text">{anovaData.practical_significance_note}</p>
                <div className="caution-box">
                  <strong>Crucial Analytical Takeaway:</strong>
                  <span>
                    Rejecting H₀ proves evidence that <em>at least one</em> group mean differs—it does <strong>not</strong> prove that all groups differ, nor does it establish that the grouping variable caused the difference. In retail operations, differences between store types or promotional days often stem from location footprint, store size, and shopper footfall rather than isolated causal factors.
                  </span>
                </div>
              </div>
            </section>

            {/* Cross-Link Card to Statistical Logic Page */}
            <section className="card logic-crosslink-card">
              <div className="card-header">
                <div className="header-with-icon">
                  <BookOpen size={20} className="text-accent" />
                  <div>
                    <h4 className="card-title">ANOVA Mathematical Architecture</h4>
                    <p className="card-subtitle">
                      Full step-by-step mathematical proofs, worked arithmetic, and assumptions in Statistical Logic
                    </p>
                  </div>
                </div>
                <span className="badge-tag">Section C</span>
              </div>
              <div className="logic-crosslink-body">
                <p>
                  Review the underlying Sum of Squares derivations, Mean Square calculations, Studentized Range distributions, and critical mathematical boundaries governing One-Way ANOVA in our comprehensive documentation.
                </p>
                <div className="crosslink-tags">
                  <code>SSB = ∑ nᵢ(ȳᵢ - ȳ)²</code>
                  <code>MSB / MSW = F</code>
                  <code>Tukey-Kramer q</code>
                  <code>Levene W-Test</code>
                </div>
                {onSelectPage && (
                  <button
                    className="btn btn-primary logic-nav-btn"
                    onClick={() => onSelectPage("logic")}
                  >
                    <span>View ANOVA Logic & Mathematical Proofs</span>
                    <ArrowRight size={16} />
                  </button>
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  );
};
