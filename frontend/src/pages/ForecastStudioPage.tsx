// Reading this as: Time-Series Forecast Studio & Validation Engine for retail inventory planners, with an analytical high-contrast language, leaning toward quantitative forecasting laboratory with electric cobalt signals.
// Dial calibrations: DESIGN_VARIANCE = 7 | MOTION_INTENSITY = 5 | VISUAL_DENSITY = 8

import React, { useEffect, useState, useCallback } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  TrendingUp,
  Target,
  SlidersHorizontal,
  Calendar,
  AlertCircle,
  HelpCircle,
  CheckCircle,
  Download,
} from "lucide-react";
import { api, formatMoney } from "../services/api";
import { KpiCard } from "../components/common/KpiCard";
import { LoadingSpinner } from "../components/common/LoadingSpinner";
import { ErrorMessage } from "../components/common/ErrorMessage";
import type { ForecastResponse } from "../types";

export const ForecastStudioPage: React.FC = () => {
  const [method, setMethod] = useState<string>("moving_average");
  const [horizon, setHorizon] = useState<number>(30);
  const [windowSize, setWindowSize] = useState<number>(7);
  const [alpha, setAlpha] = useState<number>(0.3);
  const [showAllProjections, setShowAllProjections] = useState<boolean>(false);

  const [forecast, setForecast] = useState<ForecastResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const loadForecast = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getForecast({
        method,
        horizon,
        window: windowSize,
        alpha,
      });
      setForecast(data);
    } catch (err) {
      console.error("Forecast request failed:", err);
      setError("Unable to compute forecast. Ensure the backend is active.");
    } finally {
      setLoading(false);
    }
  }, [method, horizon, windowSize, alpha]);

  useEffect(() => {
    loadForecast();
  }, [loadForecast]);

  const handleExportForecastCsv = () => {
    if (!forecast || !forecast.future_forecast.length) return;
    const modelTag =
      method === "moving_average" ? `MA_${windowSize}d` : `SES_alpha_${alpha}`;
    const headers = "Day,Date,ProjectedDailySales,ModelMethod,HorizonDays";
    const rows = forecast.future_forecast.map(
      (p, idx) =>
        `${idx + 1},"${p.date}",${p.forecast},"${modelTag}",${forecast.horizon}`
    );
    const csvContent = [headers, ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `forecast_projections_${method}_${forecast.horizon}d_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="page-container">
      {/* Parameter Controls Panel */}
      <section className="card">
        <div className="card-header">
          <div className="header-with-icon">
            <SlidersHorizontal size={20} className="text-accent" />
            <div>
              <h3 className="card-title">Forecasting Configuration</h3>
              <p className="card-subtitle">
                Configure baseline time-series algorithms and chronological validation horizons
              </p>
            </div>
          </div>
          <span className="badge-tag">Model Settings</span>
        </div>

        <div className="forecast-controls-grid">
          <div className="control-group">
            <label htmlFor="forecast-method">Algorithm Method:</label>
            <select
              id="forecast-method"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="select-input"
            >
              <option value="moving_average">Moving Average (Rolling Window)</option>
              <option value="exponential_smoothing">
                Simple Exponential Smoothing (SES)
              </option>
            </select>
          </div>

          <div className="control-group">
            <label htmlFor="forecast-horizon">Projection Horizon:</label>
            <select
              id="forecast-horizon"
              value={horizon}
              onChange={(e) => setHorizon(Number(e.target.value))}
              className="select-input"
            >
              <option value={7}>7 Days (Short-term)</option>
              <option value={30}>30 Days (Monthly)</option>
              <option value={90}>90 Days (Quarterly)</option>
            </select>
          </div>

          {method === "moving_average" ? (
            <div className="control-group">
              <label htmlFor="window-size">Rolling Window: {windowSize} days</label>
              <select
                id="window-size"
                value={windowSize}
                onChange={(e) => setWindowSize(Number(e.target.value))}
                className="select-input"
              >
                <option value={7}>7 Days (1 Week)</option>
                <option value={14}>14 Days (2 Weeks)</option>
                <option value={21}>21 Days (3 Weeks)</option>
                <option value={30}>30 Days (1 Month)</option>
              </select>
            </div>
          ) : (
            <div className="control-group">
              <div className="label-with-value">
                <label htmlFor="alpha-slider">Smoothing Factor (α):</label>
                <span className="slider-value-badge">{alpha.toFixed(2)}</span>
              </div>
              <input
                id="alpha-slider"
                type="range"
                min="0.05"
                max="1.0"
                step="0.05"
                value={alpha}
                onChange={(e) => setAlpha(parseFloat(e.target.value))}
                className="range-slider"
              />
              <span className="slider-caption">
                Higher α weights recent observations more heavily (0 &lt; α ≤ 1)
              </span>
            </div>
          )}
        </div>
      </section>

      {loading && <LoadingSpinner message="Calculating time-series model validation..." />}

      {error && (
        <ErrorMessage
          title="Forecast Calculation Failed"
          message={error}
          onRetry={loadForecast}
        />
      )}

      {forecast && !loading && (
        <>
          {/* Validation Metrics KPIs */}
          <section className="kpi-grid">
            <KpiCard
              label="Validation MAE"
              value={formatMoney(forecast.metrics.MAE)}
              subtitle="Mean Absolute Error across holdout days"
              icon={<Target size={20} />}
              badge={{ text: "Linear Penalty", type: "neutral" }}
            />

            <KpiCard
              label="Validation RMSE"
              value={formatMoney(forecast.metrics.RMSE)}
              subtitle="Root Mean Squared Error (penalizes outliers)"
              icon={<TrendingUp size={20} />}
              badge={{ text: "Quadratic Penalty", type: "neutral" }}
            />

            <KpiCard
              label="Validation MAPE"
              value={
                forecast.metrics.MAPE_percent === null
                  ? "N/A"
                  : `${forecast.metrics.MAPE_percent.toFixed(2)}%`
              }
              subtitle={
                forecast.metrics.MAPE_percent === null
                  ? "Undefined due to zero sales records"
                  : "Mean Absolute Percentage Error"
              }
              icon={<CheckCircle size={20} />}
              badge={{
                text: forecast.metrics.MAPE_percent !== null ? "Relative Error" : "Zero Sales",
                type: forecast.metrics.MAPE_percent !== null ? "info" : "neutral",
              }}
            />

            <KpiCard
              label="Validation Period"
              value={`${forecast.validation_days} Days`}
              subtitle="Strict chronological holdout window"
              icon={<Calendar size={20} />}
              badge={{ text: "No Leakage", type: "positive" }}
            />
          </section>

          {/* Validation Chart: Actual vs Forecast */}
          <section className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Chronological Validation: Actual vs Forecast</h3>
                <p className="card-subtitle">
                  Comparing predicted values against unseen holdout daily totals ({forecast.validation_days} days)
                </p>
              </div>
              <span className="badge-tag">Backtesting</span>
            </div>

            <div className="chart-container">
              <ResponsiveContainer width="100%" height={340}>
                <LineChart data={forecast.validation}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                    minTickGap={20}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                    tickFormatter={(v) => `${(v / 1_000_000).toFixed(1)}M`}
                  />
                  <Tooltip
                    formatter={(v, name) => [
                      formatMoney(Number(v)),
                      name === "actual" ? "Actual Sales" : "Forecasted Sales",
                    ]}
                    labelFormatter={(label) => `Date: ${label}`}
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
                    formatter={(val) => (val === "actual" ? "Actual Sales" : "Forecast Sales")}
                  />
                  <Line
                    type="monotone"
                    dataKey="actual"
                    name="actual"
                    stroke="#0284c7"
                    strokeWidth={2.2}
                    dot={{ r: 2.5 }}
                  />
                  <Line
                    type="monotone"
                    dataKey="forecast"
                    name="forecast"
                    stroke="var(--accent)"
                    strokeWidth={2.2}
                    strokeDasharray="4 4"
                    dot={{ r: 2.5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Future Forecast Projections Table */}
          <section className="card">
            <div className="card-header" style={{ flexWrap: "wrap", gap: "10px" }}>
              <div>
                <h3 className="card-title">
                  Future Forecast Projections — Next {forecast.horizon} Days
                </h3>
                <p className="card-subtitle">
                  Baseline projection starting immediately after historical training data
                </p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                {forecast.future_forecast.length > 15 && (
                  <button
                    type="button"
                    onClick={() => setShowAllProjections(!showAllProjections)}
                    className="preset-pill"
                    style={{ fontSize: "11.5px", padding: "4px 10px" }}
                  >
                    {showAllProjections ? "Show First 15" : `View All ${forecast.future_forecast.length} Days`}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleExportForecastCsv}
                  className="btn btn-secondary"
                  style={{ fontSize: "12px", padding: "6px 12px", display: "inline-flex", alignItems: "center", gap: "6px" }}
                  title="Export future projections to CSV file"
                >
                  <Download size={14} />
                  Export Projections CSV
                </button>
              </div>
            </div>

            <div className="table-responsive">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Day #</th>
                    <th>Forecast Date</th>
                    <th>Projected Daily Sales</th>
                    <th>Model Applied</th>
                  </tr>
                </thead>
                <tbody>
                  {(showAllProjections
                    ? forecast.future_forecast
                    : forecast.future_forecast.slice(0, 15)
                  ).map((point, idx) => (
                    <tr key={point.date}>
                      <td className="text-muted font-tabular">+{idx + 1}</td>
                      <td className="font-medium font-tabular">{point.date}</td>
                      <td className="font-semibold text-accent font-tabular">
                        {formatMoney(point.forecast)}
                      </td>
                      <td>
                        <span className="badge-tag">
                          {method === "moving_average"
                            ? `MA(${windowSize}) Mean`
                            : `SES(α=${alpha.toFixed(2)})`}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!showAllProjections && forecast.future_forecast.length > 15 && (
                <div className="table-footnote" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span>Showing first 15 of {forecast.future_forecast.length} projected days.</span>
                  <button
                    type="button"
                    onClick={() => setShowAllProjections(true)}
                    style={{ background: "none", border: "none", color: "var(--accent)", cursor: "pointer", textDecoration: "underline", fontSize: "12px", fontWeight: 600 }}
                  >
                    Show all {forecast.future_forecast.length} days
                  </button>
                </div>
              )}
            </div>
          </section>

          {/* Metric Explanations & Limitations Panel */}
          <div className="charts-grid-2col">
            <section className="card info-box">
              <div className="header-with-icon">
                <HelpCircle size={20} className="text-accent" />
                <h4 className="card-title">Evaluation Metrics Explained</h4>
              </div>
              <ul className="info-list">
                <li>
                  <strong>MAE (Mean Absolute Error):</strong> Computes the average magnitude of absolute prediction discrepancies:
                  <code>MAE = (1/n) Σ |Aₜ - Fₜ|</code>. Easy to interpret in currency units without squaring.
                </li>
                <li>
                  <strong>RMSE (Root Mean Squared Error):</strong> Computes the square root of the mean squared error:
                  <code>RMSE = √((1/n) Σ (Aₜ - Fₜ)²)</code>. Heavily penalizes large single-day forecasting misses.
                </li>
                <li>
                  <strong>MAPE (Mean Absolute Percentage Error):</strong> Expresses error as a percentage of actual sales:
                  <code>MAPE = (100%/n) Σ |(Aₜ - Fₜ) / Aₜ|</code>. Undefined or inflated when actual sales approach zero.
                </li>
              </ul>
            </section>

            <section className="card alert-box">
              <div className="header-with-icon">
                <AlertCircle size={20} className="text-warning" />
                <h4 className="card-title">Honest Validation & Limitations</h4>
              </div>
              <ul className="info-list">
                <li>
                  <strong>Chronological Split:</strong> Validation uses the final {forecast.validation_days} days strictly in temporal sequence without shuffling, preserving genuine forward-testing conditions.
                </li>
                <li>
                  <strong>Baseline Characteristics:</strong> Moving Average produces a constant rolling mean. Simple Exponential Smoothing projects a flat trajectory. Neither model accounts for calendar seasonality, promotional schedules, or Sunday closures.
                </li>
                <li>
                  <strong>Business Decision Use:</strong> These models serve as foundational statistical baselines, not guarantees of real-world retail demand.
                </li>
              </ul>
            </section>
          </div>
        </>
      )}
    </div>
  );
};
