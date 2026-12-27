// Reading this as: Sensitivity Analysis & What-If Scenario Simulator for financial and retail planners, with an analytical high-contrast language, leaning toward interactive scenario laboratory with electric cobalt signals.
// Dial calibrations: DESIGN_VARIANCE = 7 | MOTION_INTENSITY = 5 | VISUAL_DENSITY = 8

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import {
  Sliders,
  Play,
  RotateCcw,
  BarChart2,
  AlertTriangle,
  Info,
  DollarSign,
  TrendingUp,
  Percent,
  Download,
  Scale,
} from "lucide-react";
import { api, formatMoney, formatPercent } from "../services/api";
import { KpiCard } from "../components/common/KpiCard";
import { ErrorMessage } from "../components/common/ErrorMessage";
import type { WhatIfResponse, ScenarioComparisonPoint } from "../types";

export const WhatIfPage: React.FC = () => {
  // Scenario inputs (editable by user)
  const [demandChange, setDemandChange] = useState<number>(10);
  const [priceChange, setPriceChange] = useState<number>(0);
  const [promoAdjustment, setPromoAdjustment] = useState<number>(10);

  // Track the parameters of the currently evaluated simulation
  const [simulatedParams, setSimulatedParams] = useState<{
    demand: number;
    price: number;
    promo: number;
  }>({ demand: 10, price: 0, promo: 10 });

  // Results state
  const [scenario, setScenario] = useState<WhatIfResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // 3-Scenario Comparison state
  const [comparisonData, setComparisonData] = useState<ScenarioComparisonPoint[]>([]);
  const [comparisonLoading, setComparisonLoading] = useState<boolean>(false);

  // Execute simulation with explicit parameters
  const executeSimulation = useCallback(
    async (demand: number, price: number, promo: number) => {
      setLoading(true);
      setError(null);
      try {
        const response = await api.getWhatIf({
          demand_change: demand,
          price_change: price,
          promotion_adjustment: promo,
        });
        setScenario(response);
        setSimulatedParams({ demand, price, promo });
      } catch (err) {
        console.error("Scenario calculation failed:", err);
        setError("Unable to calculate scenario. Check that the backend server is reachable.");
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Run standard 3 scenarios comparison
  const runComparison = useCallback(async () => {
    setComparisonLoading(true);
    try {
      const presets = [
        {
          name: "Pessimistic",
          demand_change: -10,
          price_change: 0,
          promotion_adjustment: -10,
        },
        {
          name: "Base (Status Quo)",
          demand_change: 0,
          price_change: 0,
          promotion_adjustment: 0,
        },
        {
          name: "Optimistic",
          demand_change: 15,
          price_change: 0,
          promotion_adjustment: 10,
        },
      ];

      const results = await Promise.all(
        presets.map(async (item) => {
          const res = await api.getWhatIf({
            demand_change: item.demand_change,
            price_change: item.price_change,
            promotion_adjustment: item.promotion_adjustment,
          });
          return {
            name: item.name,
            demand_change: item.demand_change,
            price_change: item.price_change,
            promotion_adjustment: item.promotion_adjustment,
            baseline: res.baseline.average_daily_sales,
            projected: res.scenario.projected_daily_sales,
            revenue_index: res.scenario.estimated_revenue_index,
            revenue_change_percent: res.scenario.revenue_change_percent,
          };
        })
      );

      setComparisonData(results);
    } catch (err) {
      console.error("Comparison calculation failed:", err);
    } finally {
      setComparisonLoading(false);
    }
  }, []);

  // Run initial baseline scenario once on mount only
  useEffect(() => {
    executeSimulation(10, 0, 10);
    runComparison();
  }, [executeSimulation, runComparison]);

  // Handler for explicit "Run Scenario Simulation" button click
  const handleRunSimulation = () => {
    executeSimulation(demandChange, priceChange, promoAdjustment);
  };

  // Presets update inputs for review without auto-calculating
  const handlePreset = (demand: number, price: number, promo: number) => {
    setDemandChange(demand);
    setPriceChange(price);
    setPromoAdjustment(promo);
  };

  const handleResetDefaults = () => {
    setDemandChange(10);
    setPriceChange(0);
    setPromoAdjustment(10);
  };

  const handleExportScenarioCsv = () => {
    if (!scenario) return;
    const lines: string[] = [];
    lines.push(`"WHAT-IF SCENARIO ANALYSIS REPORT"`);
    lines.push(`"Demand Change %",${simulatedParams.demand}`);
    lines.push(`"Price Change %",${simulatedParams.price}`);
    lines.push(`"Promotion Adjustment pp",${simulatedParams.promo}`);
    lines.push(`"Baseline Daily Sales",${scenario.baseline.average_daily_sales}`);
    lines.push(`"Projected Daily Sales",${scenario.scenario.projected_daily_sales}`);
    lines.push(`"Estimated Revenue Index",${scenario.scenario.estimated_revenue_index}`);
    lines.push(`"Revenue Change %",${scenario.scenario.revenue_change_percent}`);
    lines.push("");
    lines.push(`"3-SCENARIO STRESS TEST COMPARISON"`);
    lines.push(`"Scenario","Demand Change %","Price Change %","Promo Adj pp","Baseline Sales","Projected Sales","Revenue Index","Revenue Change %"`);
    comparisonData.forEach((c) => {
      lines.push(`"${c.name}",${c.demand_change},${c.price_change},${c.promotion_adjustment},${c.baseline},${c.projected},${c.revenue_index},${c.revenue_change_percent}`);
    });
    const csvContent = lines.join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `what_if_scenario_${simulatedParams.demand}d_${simulatedParams.price}p_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const breakEvenPoints = useMemo(() => [
    { pChange: -20, reqDemand: 25.0, desc: "Aggressive discounting; requires huge volume surge" },
    { pChange: -15, reqDemand: 17.65, desc: "Promotional markdown campaign" },
    { pChange: -10, reqDemand: 11.11, desc: "Moderate coupon or sale incentive" },
    { pChange: -5, reqDemand: 5.26, desc: "Minor competitive price adjustment" },
    { pChange: 0, reqDemand: 0.0, desc: "Status quo baseline" },
    { pChange: 5, reqDemand: -4.76, desc: "Modest inflation pass-through" },
    { pChange: 10, reqDemand: -9.09, desc: "Margin expansion; can tolerate 9.1% unit drop" },
    { pChange: 20, reqDemand: -16.67, desc: "Premium pricing tier" },
  ], []);

  // Check if current inputs differ from the executed simulation
  const isDirty = useMemo(() => {
    return (
      demandChange !== simulatedParams.demand ||
      priceChange !== simulatedParams.price ||
      promoAdjustment !== simulatedParams.promo
    );
  }, [demandChange, priceChange, promoAdjustment, simulatedParams]);

  const isPresetActive = (d: number, p: number, pr: number) =>
    demandChange === d && priceChange === p && promoAdjustment === pr;

  return (
    <div className="page-container">
      {/* Interactive Controls Card */}
      <section className="card">
        <div className="card-header">
          <div className="header-with-icon">
            <Sliders size={20} className="text-accent" />
            <div>
              <h3 className="card-title">Scenario Parameters</h3>
              <p className="card-subtitle">
                Adjust demand, pricing, and promotional levers against recent 30-day baseline sales
              </p>
            </div>
          </div>
          <span className={`badge-tag ${isDirty ? "warning" : "accent"}`}>
            {isDirty ? "Unsimulated Parameters" : "Simulation Up-to-Date"}
          </span>
        </div>

        {/* Quick Presets */}
        <div className="preset-buttons-row">
          <span className="preset-label">Quick Presets:</span>
          <button
            type="button"
            className={`preset-pill ${isPresetActive(0, 0, 0) ? "active" : ""}`}
            onClick={() => handlePreset(0, 0, 0)}
          >
            Baseline (0% / 0%)
          </button>
          <button
            type="button"
            className={`preset-pill ${isPresetActive(-15, 5, -10) ? "active" : ""}`}
            onClick={() => handlePreset(-15, 5, -10)}
          >
            Defensive (-15% demand, +5% price)
          </button>
          <button
            type="button"
            className={`preset-pill ${isPresetActive(10, 0, 10) ? "active" : ""}`}
            onClick={() => handlePreset(10, 0, 10)}
          >
            Growth (+10% demand, 0% price)
          </button>
          <button
            type="button"
            className={`preset-pill ${isPresetActive(25, -5, 20) ? "active" : ""}`}
            onClick={() => handlePreset(25, -5, 20)}
          >
            Aggressive Expansion (+25% demand, -5% price)
          </button>
        </div>

        {/* Sliders Grid */}
        <div className="simulator-sliders-grid">
          {/* Slider 1: Demand */}
          <div className="slider-card">
            <div className="slider-header">
              <label htmlFor="demand-input">Expected Demand Change</label>
              <span className={`slider-badge ${demandChange >= 0 ? "positive" : "negative"}`}>
                {demandChange >= 0 ? `+${demandChange}%` : `${demandChange}%`}
              </span>
            </div>
            <input
              id="demand-input"
              type="range"
              min="-50"
              max="100"
              step="5"
              value={demandChange}
              onChange={(e) => setDemandChange(Number(e.target.value))}
              className="range-slider"
            />
            <div className="slider-range-labels">
              <span>-50% (Slump)</span>
              <span>0%</span>
              <span>+100% (Doubled)</span>
            </div>
          </div>

          {/* Slider 2: Price */}
          <div className="slider-card">
            <div className="slider-header">
              <label htmlFor="price-input">Assumed Price Change</label>
              <span className={`slider-badge ${priceChange >= 0 ? "positive" : "negative"}`}>
                {priceChange >= 0 ? `+${priceChange}%` : `${priceChange}%`}
              </span>
            </div>
            <input
              id="price-input"
              type="range"
              min="-50"
              max="50"
              step="5"
              value={priceChange}
              onChange={(e) => setPriceChange(Number(e.target.value))}
              className="range-slider"
            />
            <div className="slider-range-labels">
              <span>-50% (Discount)</span>
              <span>0%</span>
              <span>+50% (Premium)</span>
            </div>
          </div>

          {/* Slider 3: Promo Adjustment */}
          <div className="slider-card">
            <div className="slider-header">
              <label htmlFor="promo-input">Promotion Adjustment</label>
              <span className="slider-badge neutral">
                {promoAdjustment >= 0 ? `+${promoAdjustment} pp` : `${promoAdjustment} pp`}
              </span>
            </div>
            <input
              id="promo-input"
              type="range"
              min="-100"
              max="100"
              step="10"
              value={promoAdjustment}
              onChange={(e) => setPromoAdjustment(Number(e.target.value))}
              className="range-slider"
            />
            <div className="slider-range-labels">
              <span>-100 pp</span>
              <span>0 pp</span>
              <span>+100 pp</span>
            </div>
          </div>
        </div>

        {/* Action Button */}
        <div className="simulator-actions" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
          <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
            <button
              type="button"
              className="btn btn-primary btn-large"
              onClick={handleRunSimulation}
              disabled={loading}
            >
              <Play size={16} />
              {loading ? "Simulating..." : "Run Scenario Simulation"}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleResetDefaults}
              disabled={loading}
            >
              <RotateCcw size={14} />
              Reset Defaults
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleExportScenarioCsv}
              disabled={loading || !scenario}
              title="Download scenario parameters and stress-test comparisons as CSV"
            >
              <Download size={14} />
              Export Scenario CSV
            </button>
          </div>

          {isDirty && (
            <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12.5px", color: "var(--warning)" }}>
              <AlertTriangle size={15} />
              <span>Levers adjusted. Click &quot;Run Scenario Simulation&quot; to calculate.</span>
            </div>
          )}
        </div>
      </section>

      {error && <ErrorMessage title="Simulation Error" message={error} onRetry={handleRunSimulation} />}

      {/* Results KPIs */}
      {scenario && (
        <section className="kpi-grid">
          <KpiCard
            label="Baseline Daily Sales"
            value={formatMoney(scenario.baseline.average_daily_sales)}
            subtitle="Mean over trailing 30 historical days"
            icon={<DollarSign size={20} />}
            badge={{ text: "Benchmark", type: "neutral" }}
          />

          <KpiCard
            label="Projected Daily Sales"
            value={formatMoney(scenario.scenario.projected_daily_sales)}
            subtitle={`At ${simulatedParams.demand >= 0 ? `+${simulatedParams.demand}%` : `${simulatedParams.demand}%`} demand, ${simulatedParams.price >= 0 ? `+${simulatedParams.price}%` : `${simulatedParams.price}%`} price`}
            icon={<TrendingUp size={20} />}
            badge={{
              text: scenario.scenario.sales_change_percent >= 0 ? "Expansion" : "Contraction",
              type: scenario.scenario.sales_change_percent >= 0 ? "positive" : "negative",
            }}
          />

          <KpiCard
            label="Estimated Revenue Index"
            value={formatMoney(scenario.scenario.estimated_revenue_index)}
            subtitle="Projected Sales × Price Multiplier"
            icon={<DollarSign size={20} />}
            badge={{ text: "Index Value", type: "info" }}
          />

          <KpiCard
            label="Estimated Revenue Change"
            value={formatPercent(scenario.scenario.revenue_change_percent)}
            subtitle="Combined net effect of demand & price"
            icon={<Percent size={20} />}
            badge={{
              text: scenario.scenario.revenue_change_percent >= 0 ? "Surplus" : "Deficit",
              type: scenario.scenario.revenue_change_percent >= 0 ? "positive" : "negative",
            }}
          />
        </section>
      )}

      {/* 3-Scenario Comparison Chart */}
      <section className="card">
        <div className="card-header">
          <div className="header-with-icon">
            <BarChart2 size={20} className="text-accent" />
            <div>
              <h3 className="card-title">Scenario Comparison: Pessimistic vs Base vs Optimistic</h3>
              <p className="card-subtitle">
                Compare baseline vs projected daily sales across standardized business stress tests
              </p>
            </div>
          </div>
          <button
            className="btn btn-secondary btn-sm"
            onClick={runComparison}
            disabled={comparisonLoading}
          >
            {comparisonLoading ? "Comparing..." : "Re-run 3 Scenarios"}
          </button>
        </div>

        {comparisonData.length > 0 && (
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={340}>
              <BarChart data={comparisonData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: "var(--text-muted)" }} />
                <YAxis
                  tick={{ fontSize: 11, fill: "var(--text-muted)" }}
                  tickFormatter={(v) => `${(v / 1_000_000).toFixed(1)}M`}
                />
                <Tooltip
                  formatter={(val, name) => [
                    formatMoney(Number(val)),
                    name === "baseline" ? "Baseline Daily Sales" : "Projected Daily Sales",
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
                  formatter={(name) =>
                    name === "baseline" ? "Baseline Daily Sales" : "Projected Daily Sales"
                  }
                />
                <Bar
                  dataKey="baseline"
                  name="baseline"
                  fill="#64748b"
                  radius={[5, 5, 0, 0]}
                />
                <Bar
                  dataKey="projected"
                  name="projected"
                  fill="var(--accent)"
                  radius={[5, 5, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>

      {/* Price Elasticity & Revenue Neutrality Breakeven Matrix */}
      <section className="card">
        <div className="card-header">
          <div className="header-with-icon">
            <Scale size={20} className="text-accent" />
            <div>
              <h3 className="card-title">Revenue Neutrality & Price Sensitivity Matrix</h3>
              <p className="card-subtitle">
                Required demand shift ΔD* = -ΔP / (1 + ΔP) to keep revenue index strictly at parity (1.00)
              </p>
            </div>
          </div>
          <span className="badge-tag">Breakeven Geometry</span>
        </div>

        <div className="table-responsive">
          <table className="data-table">
            <thead>
              <tr>
                <th>Price Change (ΔP)</th>
                <th>Required Demand Shift (ΔD*)</th>
                <th>Strategic Implication</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {breakEvenPoints.map((pt) => {
                const isSelected = priceChange === pt.pChange;
                return (
                  <tr key={pt.pChange} style={isSelected ? { backgroundColor: "var(--accent-light)" } : undefined}>
                    <td>
                      <span className={`slider-badge ${pt.pChange > 0 ? "positive" : pt.pChange < 0 ? "negative" : "neutral"}`}>
                        {pt.pChange >= 0 ? `+${pt.pChange}%` : `${pt.pChange}%`}
                      </span>
                    </td>
                    <td className="font-semibold font-tabular">
                      <span className={pt.reqDemand > 0 ? "text-accent" : pt.reqDemand < 0 ? "text-warning" : "text-muted"}>
                        {pt.reqDemand >= 0 ? `+${pt.reqDemand.toFixed(2)}%` : `${pt.reqDemand.toFixed(2)}%`}
                      </span>
                    </td>
                    <td className="text-secondary">{pt.desc}</td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          setPriceChange(pt.pChange);
                          setDemandChange(Math.round(pt.reqDemand));
                        }}
                        style={{ fontSize: "11px", padding: "2px 8px" }}
                      >
                        Set Levers
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Assumptions & Mathematical Logic Box */}
      <div className="charts-grid-2col">
        <section className="card info-box">
          <div className="header-with-icon">
            <Info size={20} className="text-accent" />
            <h4 className="card-title">Scenario Model Assumptions</h4>
          </div>
          <ul className="info-list">
            {scenario ? (
              scenario.assumptions.map((assump, idx) => (
                <li key={idx}>
                  <strong>Assumption #{idx + 1}:</strong> {assump}
                </li>
              ))
            ) : (
              <li>Loading assumption records...</li>
            )}
          </ul>
        </section>

        <section className="card alert-box">
          <div className="header-with-icon">
            <AlertTriangle size={20} className="text-warning" />
            <h4 className="card-title">Methodological Limitations</h4>
          </div>
          <ul className="info-list">
            <li>
              <strong>Non-Causal Sensitivity:</strong> Promotional intensity adjustments are recorded as scenario assumptions but do not independently shift projected sales, as causal elasticity has not been econometrically isolated.
            </li>
            <li>
              <strong>Revenue Index vs Accounting Revenue:</strong> The revenue index evaluates price and volume interaction: <code>Index = Baseline × (1 + ΔDemand) × (1 + ΔPrice)</code>. It is an analytical indicator, not audited financial income.
            </li>
            <li>
              <strong>Unit Elasticity Not Calibrated:</strong> Price changes assume constant price elasticity without consumer demand reaction unless simultaneously adjusted by the user in the demand slider.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
};
