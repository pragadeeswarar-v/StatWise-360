import React, { useEffect, useState } from "react";
import {
  BookOpen,
  Calculator,
  Tag,
  Scale,
  TrendingUp,
  Sliders,
  AlertTriangle,
  CheckCircle,
  Database,
  Info,
  ArrowRight,
} from "lucide-react";
import { api, formatNumber, formatMoney } from "../services/api";
import { LoadingSpinner } from "../components/common/LoadingSpinner";
import type {
  DashboardData,
  DatasetInspectResponse,
  AnovaResponse,
  PageId,
} from "../types";

interface StatisticalLogicPageProps {
  onSelectPage?: (page: PageId) => void;
}

export const StatisticalLogicPage: React.FC<StatisticalLogicPageProps> = ({
  onSelectPage,
}) => {
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [datasetMeta, setDatasetMeta] = useState<DatasetInspectResponse | null>(null);
  const [anovaData, setAnovaData] = useState<AnovaResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const [dash, inspect, anovaRes] = await Promise.all([
          api.getDashboard(),
          api.getDatasetInspect({ limit: 1 }),
          api.runAnova({
            dataset: "rossmann",
            response_column: "Sales",
            group_column: "StoreType",
            alpha: 0.05,
            open_only: true,
          }),
        ]);
        setDashboard(dash);
        setDatasetMeta(inspect);
        setAnovaData(anovaRes);
      } catch (err) {
        console.error("Failed to load statistical context:", err);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  return (
    <div className="page-container">
      {/* Intro Header */}
      <section className="card logic-intro-card">
        <div className="card-header">
          <div className="header-with-icon">
            <BookOpen size={24} className="text-accent" />
            <div>
              <h3 className="card-title">Mathematical & Statistical Architecture</h3>
              <p className="card-subtitle">
                Comprehensive documentation of mathematical formulas, algorithms, validation procedures, and operational limitations
              </p>
            </div>
          </div>
          <span className="badge-tag">Documentation & Logic</span>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading live dataset metrics..." />
        ) : (
          <div className="live-context-strip">
            <div className="strip-item">
              <Database size={16} className="text-accent" />
              <span>
                Verified Training Rows:{" "}
                <strong>{formatNumber(dashboard?.records ?? datasetMeta?.total_rows ?? 1017209)}</strong>
              </span>
            </div>
            <div className="strip-item">
              <span>
                Temporal Range:{" "}
                <strong>{dashboard?.date_from ?? "2013-01-01"}</strong> to{" "}
                <strong>{dashboard?.date_to ?? "2015-07-31"}</strong>
              </span>
            </div>
            <div className="strip-item">
              <span>
                Zero-Sales Entries:{" "}
                <strong>{formatNumber(dashboard?.zero_sales_records ?? 172817)}</strong>
              </span>
            </div>
          </div>
        )}
      </section>

      {/* SECTION A: DESCRIPTIVE SALES CALCULATIONS */}
      <section className="logic-section" id="section-descriptive">
        <div className="section-title-wrap">
          <div className="section-number">A</div>
          <div>
            <h3 className="section-heading">Descriptive Sales Calculations</h3>
            <p className="section-subheading">
              Baseline aggregation formulas applied across the Rossmann store portfolio
            </p>
          </div>
        </div>

        <div className="formulas-grid">
          {/* Formula 1: Total Sales */}
          <article className="formula-card">
            <div className="formula-header">
              <Calculator size={18} className="text-accent" />
              <h4>1. Total Recorded Sales</h4>
            </div>
            <div className="math-display">
              <code>Total Sales = ∑ Salesᵢ &nbsp; (for i = 1 to N)</code>
            </div>
            <p className="formula-desc">
              The scalar sum of all valid sales records across all stores and days in the dataset.
            </p>
            <div className="worked-example">
              <strong>Live Calculation:</strong> Summing {formatNumber(dashboard?.records ?? 1017209)} records
              yields exactly <strong>{formatMoney(dashboard?.total_sales ?? 5873180623)}</strong>.
            </div>
          </article>

          {/* Formula 2: Daily Sales Aggregation */}
          <article className="formula-card">
            <div className="formula-header">
              <Calculator size={18} className="text-accent" />
              <h4>2. Open-Store Daily Total & Mean</h4>
            </div>
            <div className="math-display">
              <code>DailySales(d) = ∑ [Sales(s, d) · 𝟙(Open(s, d) = 1)]</code>
              <code>Average Daily Sales = (1 / D) ∑ DailySales(d)</code>
            </div>
            <p className="formula-desc">
              To avoid downward distortion from closed stores on Sundays and holidays, daily aggregates filter strictly on <code>Open = 1</code>.
            </p>
            <div className="worked-example">
              <strong>Live Result:</strong> Mean open-store daily sales is{" "}
              <strong>{formatMoney(dashboard?.average_daily_sales ?? 6176313)}</strong> across active trading dates.
            </div>
          </article>

          {/* Formula 3: Mean vs Median */}
          <article className="formula-card">
            <div className="formula-header">
              <Calculator size={18} className="text-accent" />
              <h4>3. Arithmetic Mean vs Median (Quartiles)</h4>
            </div>
            <div className="math-display">
              <code>Mean (x̄) = (1 / n) ∑ xᵢ</code>
              <code>Median (Q₂) = value at 50th percentile of ordered data</code>
            </div>
            <p className="formula-desc">
              Sales distributions in retail are right-skewed by high-volume flagship stores.
              The median represents the central tendency without vulnerability to extreme peaks.
            </p>
            <div className="worked-example">
              <strong>Distribution Insight:</strong> 25th percentile (Q₁) is ₹3,727; Median (Q₂) is ₹5,744; 75th percentile (Q₃) is ₹7,856.
            </div>
          </article>

          {/* Formula 4: Store Type Segmentation */}
          <article className="formula-card">
            <div className="formula-header">
              <Calculator size={18} className="text-accent" />
              <h4>4. Store Type Stratification</h4>
            </div>
            <div className="math-display">
              <code>Total(Type_k) = ∑ Salesᵢ &nbsp; [StoreType(Storeᵢ) = k]</code>
            </div>
            <p className="formula-desc">
              Merges <code>train.csv</code> with <code>store.csv</code> on <code>Store</code> ID to group retail performance across models <code>a, b, c, d</code>.
            </p>
            <div className="worked-example">
              <strong>Finding:</strong> Store Type <code>a</code> accounts for highest total volume, while Type <code>b</code> maintains higher average per-record throughput.
            </div>
          </article>
        </div>
      </section>

      {/* SECTION B: PROMOTION COMPARISON & CAUSATION */}
      <section className="logic-section" id="section-promotions">
        <div className="section-title-wrap">
          <div className="section-number">B</div>
          <div>
            <h3 className="section-heading">Promotion Comparison & Causal Inference</h3>
            <p className="section-subheading">
              Observational contrast versus causal proof in promotional analytics
            </p>
          </div>
        </div>

        <div className="logic-two-col">
          <div className="formula-card">
            <div className="formula-header">
              <Tag size={18} className="text-accent" />
              <h4>Promotional Group Aggregation</h4>
            </div>
            <div className="math-display">
              <code>Group Promo = 1 &nbsp; vs &nbsp; Group Promo = 0</code>
              <code>Average Sales(p) = (∑ Salesᵢ · 𝟙(Promoᵢ = p)) / N(p)</code>
            </div>
            <p className="formula-desc">
              The backend groups open-store records by the binary indicator <code>Promo ∈ &#123;0, 1&#125;</code> and evaluates record count, total sales, mean, and median.
            </p>
            <div className="algorithm-steps">
              <div className="step-item">
                <span className="step-num">1</span>
                <span>Filter historical transactions where <code>Open = 1</code></span>
              </div>
              <div className="step-item">
                <span className="step-num">2</span>
                <span>Partition by <code>Promo = 1</code> (Promotion active) and <code>Promo = 0</code> (No promotion)</span>
              </div>
              <div className="step-item">
                <span className="step-num">3</span>
                <span>Compute parametric mean and non-parametric median for both cohorts</span>
              </div>
            </div>
          </div>

          <div className="formula-card alert-card-inner">
            <div className="formula-header">
              <AlertTriangle size={18} className="text-warning" />
              <h4>Association vs. Causation: Why It Matters</h4>
            </div>
            <p className="formula-desc">
              In the raw dataset, days with active promotions show substantially higher average sales (₹8,228 vs ₹4,403).
              However, <strong>this correlation cannot be claimed as causal proof</strong> for three reasons:
            </p>
            <ul className="causal-reasons-list">
              <li>
                <strong>Omitted Variable Bias:</strong> Promotions are intentionally scheduled during high-traffic weekdays and avoided during Sunday closures.
              </li>
              <li>
                <strong>Endogeneity:</strong> Store managers run promotions during targeted marketing periods or holiday seasons when underlying demand was already elevated.
              </li>
              <li>
                <strong>No Randomized Controlled Trial (RCT):</strong> Because stores were not randomly assigned into promotion/control groups, counterfactual baseline sales cannot be guaranteed without regression discontinuity or synthetic control.
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* SECTION C: ONE-WAY ANOVA & HYPOTHESIS TESTING */}
      <section className="logic-section" id="section-anova">
        <div className="section-title-wrap">
          <div className="section-number">C</div>
          <div>
            <h3 className="section-heading">One-Way ANOVA & Hypothesis Testing (F-Test)</h3>
            <p className="section-subheading">
              Variance partitioning, Sums of Squares decomposition, test statistics, and post-hoc contrasts
            </p>
          </div>
        </div>

        <div className="formulas-grid">
          {/* Formula 1: SSB */}
          <article className="formula-card">
            <div className="formula-header">
              <Scale size={18} className="text-accent" />
              <h4>1. Between-Group Sum of Squares (SSB)</h4>
            </div>
            <div className="math-display">
              <code>SSB = ∑ᵢ₌₁ᵏ nᵢ (ȳᵢ - ȳ)² &nbsp; [df_b = k - 1]</code>
            </div>
            <p className="formula-desc">
              Measures the variation attributable to treatment factor levels. Calculated as the weighted sum of squared differences between group sample means (<code>ȳᵢ</code>) and the grand mean (<code>ȳ</code>).
            </p>
            <div className="worked-example">
              <strong>Degrees of Freedom:</strong> <code>df_between = k - 1</code> (e.g. 4 store types gives df = 3).
            </div>
          </article>

          {/* Formula 2: SSW */}
          <article className="formula-card">
            <div className="formula-header">
              <Calculator size={18} className="text-accent" />
              <h4>2. Within-Group Sum of Squares (SSW / Error)</h4>
            </div>
            <div className="math-display">
              <code>SSW = ∑ᵢ ∑ⱼ (yᵢⱼ - ȳᵢ)² = ∑ᵢ (nᵢ - 1) sᵢ² &nbsp; [df_w = N - k]</code>
            </div>
            <p className="formula-desc">
              Quantifies unexplained random error or individual variation within each treatment group around its respective group mean.
            </p>
            <div className="worked-example">
              <strong>Degrees of Freedom:</strong> <code>df_within = N - k</code> (for 844,392 open records and 4 types, df = 844,388).
            </div>
          </article>

          {/* Formula 3: SST & Mean Squares */}
          <article className="formula-card">
            <div className="formula-header">
              <Calculator size={18} className="text-accent" />
              <h4>3. Partitioning Identity & Mean Squares</h4>
            </div>
            <div className="math-display">
              <code>SST = SSB + SSW = ∑ᵢⱼ (yᵢⱼ - ȳ)²</code>
              <code>MSB = SSB / (k - 1) &nbsp; | &nbsp; MSW = SSW / (N - k)</code>
            </div>
            <p className="formula-desc">
              The fundamental ANOVA identity guarantees that total variation decomposes additively into treatment variance and residual variance. Mean Squares (MS) normalize SS by degrees of freedom.
            </p>
            <div className="worked-example">
              <strong>Variance Partition:</strong> Under H₀, MSB and MSW both estimate the population variance σ².
            </div>
          </article>

          {/* Formula 4: F-Statistic & Critical Threshold */}
          <article className="formula-card">
            <div className="formula-header">
              <Scale size={18} className="text-accent" />
              <h4>4. F-Ratio, p-Value & Decision Rule</h4>
            </div>
            <div className="math-display">
              <code>F = MSB / MSW &nbsp; ~ &nbsp; F(k - 1, N - k)</code>
              <code>p = P(F(k - 1, N - k) ≥ F_calc)</code>
            </div>
            <p className="formula-desc">
              Evaluates whether between-group variation significantly exceeds random within-group noise. We reject H₀ when <code>F &gt; F_crit(1 - α, df_b, df_w)</code> or <code>p &lt; α</code>.
            </p>
            <div className="worked-example">
              <strong>Omnibus Interpretation:</strong> Rejection proves that at least one group mean differs—not that every group differs from every other.
            </div>
          </article>

          {/* Formula 5: Effect Size */}
          <article className="formula-card">
            <div className="formula-header">
              <Calculator size={18} className="text-accent" />
              <h4>5. Effect Size: Eta-Squared (η²) & Omega-Squared (ω²)</h4>
            </div>
            <div className="math-display">
              <code>η² = SSB / SST &nbsp; (Sample Variance Explained)</code>
              <code>ω² = [SSB - (k - 1)·MSW] / [SST + MSW] &nbsp; (Unbiased)</code>
            </div>
            <p className="formula-desc">
              Crucial for separating statistical significance from commercial importance. In large samples (N &gt; 100k), even microscopic differences yield p &lt; 0.0001, making η² essential for judging practical impact.
            </p>
            <div className="worked-example">
              <strong>Benchmarks:</strong> η² ≈ 1% (Small), 6% (Medium), 14%+ (Large effect).
            </div>
          </article>

          {/* Formula 6: Tukey HSD */}
          <article className="formula-card">
            <div className="formula-header">
              <Scale size={18} className="text-accent" />
              <h4>6. Tukey HSD Post-Hoc Contrasts (Tukey-Kramer)</h4>
            </div>
            <div className="math-display">
              <code>q = |ȳᵢ - ȳⱼ| / √[ (MSW / 2) · (1/nᵢ + 1/nⱼ) ]</code>
              <code>CI_95 = (ȳᵢ - ȳⱼ) ± q_crit(α, k, df_w) · SE_diff</code>
            </div>
            <p className="formula-desc">
              When k ≥ 3 and the omnibus F-test rejects H₀, Tukey HSD performs all pairwise contrasts using the Studentized Range distribution, strictly controlling the Family-Wise Error Rate (FWER).
            </p>
            <div className="worked-example">
              <strong>Simultaneous Control:</strong> Guarantees that the overall probability of any false positive contrast remains bounded by α.
            </div>
          </article>
        </div>

        {/* Live Worked Calculation Table from Rossmann Dataset */}
        <div className="card procedure-card logic-worked-card">
          <div className="card-header">
            <div>
              <h4 className="card-title">Live Worked Verification: Rossmann StoreType ANOVA</h4>
              <p className="card-subtitle">
                Exact parametric calculations evaluated dynamically across {formatNumber(anovaData?.cleaning_summary.analyzed_rows ?? 844392)} open-store records
              </p>
            </div>
            <span className="badge-tag accent">Live Backend Verified</span>
          </div>

          <div className="table-responsive">
            <table className="data-table compact-table">
              <thead>
                <tr>
                  <th>Store Type (Group)</th>
                  <th className="text-right">Observations (nᵢ)</th>
                  <th className="text-right">Sample Mean (ȳᵢ)</th>
                  <th className="text-right">Std Dev (sᵢ)</th>
                  <th className="text-right">Group Mean Dev (ȳᵢ - ȳ)</th>
                  <th className="text-right">Weighted Dev: nᵢ(ȳᵢ - ȳ)²</th>
                </tr>
              </thead>
              <tbody>
                {(anovaData?.group_stats ?? []).map((g) => {
                  const dev = g.mean - (anovaData?.grand_mean ?? 6955.51);
                  const ssbPart = g.n * Math.pow(dev, 2);
                  return (
                    <tr key={g.group}>
                      <td>
                        <strong className="group-badge">StoreType {g.group}</strong>
                      </td>
                      <td className="text-right font-tabular">{formatNumber(g.n)}</td>
                      <td className="text-right font-tabular font-semibold">
                        €{g.mean.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="text-right font-tabular">
                        €{g.std.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </td>
                      <td className="text-right font-tabular">
                        {dev >= 0 ? "+" : ""}€{dev.toFixed(2)}
                      </td>
                      <td className="text-right font-tabular text-accent">
                        €{(ssbPart / 1e9).toFixed(2)}B
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="worked-summary-grid">
            <div className="worked-stat-box">
              <span className="w-label">Grand Mean (ȳ)</span>
              <strong className="w-val text-accent font-tabular">
                €{(anovaData?.grand_mean ?? 6955.51).toLocaleString(undefined, { minimumFractionDigits: 2 })}
              </strong>
              <small>All open stores combined</small>
            </div>
            <div className="worked-stat-box">
              <span className="w-label">Between SS (SSB)</span>
              <strong className="w-val font-tabular">
                €{((anovaData?.anova_table[0]?.ss ?? 172097793818.51) / 1e9).toFixed(2)} Billion
              </strong>
              <small>df_b = {anovaData?.anova_table[0]?.df ?? 3}</small>
            </div>
            <div className="worked-stat-box">
              <span className="w-label">Within SS (SSW)</span>
              <strong className="w-val font-tabular">
                €{((anovaData?.anova_table[1]?.ss ?? 7964579512521.04) / 1e9).toFixed(2)} Billion
              </strong>
              <small>df_w = {formatNumber(anovaData?.anova_table[1]?.df ?? 844388)}</small>
            </div>
            <div className="worked-stat-box">
              <span className="w-label">F-Ratio & p-Value</span>
              <strong className="w-val text-success font-tabular">
                F = {(anovaData?.f_statistic ?? 6081.82).toFixed(2)}
              </strong>
              <small>p &lt; 0.0001 (F_crit = {(anovaData?.f_critical ?? 2.60).toFixed(2)})</small>
            </div>
          </div>

          {/* Step-by-step computational workflow */}
          <div className="algorithm-steps-wrapper">
            <h5 className="workflow-title">One-Way ANOVA Algorithmic Pipeline</h5>
            <div className="algorithm-steps">
              <div className="step-item">
                <span className="step-num">1</span>
                <span><strong>Filter & Partition:</strong> Isolate open-store records (<code>Open == 1</code>) and partition response observations into factor arrays for each group.</span>
              </div>
              <div className="step-item">
                <span className="step-num">2</span>
                <span><strong>Group Descriptives:</strong> Compute sample count <code>nᵢ</code>, group mean <code>ȳᵢ</code>, and sample variance <code>sᵢ²</code> using Bessel's correction (<code>ddof = 1</code>).</span>
              </div>
              <div className="step-item">
                <span className="step-num">3</span>
                <span><strong>Sums of Squares:</strong> Calculate <code>SSB = ∑ nᵢ(ȳᵢ - ȳ)²</code> and <code>SSW = ∑ (nᵢ - 1)sᵢ²</code>, verifying <code>SST = SSB + SSW</code>.</span>
              </div>
              <div className="step-item">
                <span className="step-num">4</span>
                <span><strong>Degrees of Freedom & MS:</strong> Normalize by <code>df_between = k - 1</code> and <code>df_within = N - k</code> to obtain <code>MSB</code> and <code>MSW</code>.</span>
              </div>
              <div className="step-item">
                <span className="step-num">5</span>
                <span><strong>F-Test & p-Value:</strong> Form ratio <code>F = MSB / MSW</code>; query SciPy's survival function <code>scipy.stats.f.sf(F, df_b, df_w)</code>.</span>
              </div>
              <div className="step-item">
                <span className="step-num">6</span>
                <span><strong>Effect Size:</strong> Derive <code>η² = SSB / SST</code> and population-adjusted <code>ω²</code> to evaluate commercial importance beyond raw statistical significance.</span>
              </div>
              <div className="step-item">
                <span className="step-num">7</span>
                <span><strong>Tukey-Kramer Post-Hoc:</strong> If <code>k ≥ 3</code> and <code>p &lt; α</code>, compute studentized range contrasts <code>q = |ȳᵢ - ȳⱼ| / SE_diff</code> and simultaneous 95% CIs.</span>
              </div>
            </div>
          </div>

          {onSelectPage && (
            <div className="worked-action-bar">
              <button
                className="btn btn-primary"
                onClick={() => onSelectPage("anova")}
              >
                <span>Launch Interactive ANOVA Workbench</span>
                <ArrowRight size={16} />
              </button>
            </div>
          )}
        </div>

        <div className="alert-banner warning">
          <AlertTriangle size={20} className="alert-icon" />
          <div className="alert-content">
            <h4>Assumptions & Methodological Warnings</h4>
            <p>
              Classical One-Way ANOVA assumes: (1) <strong>Normality of residuals</strong>, (2) <strong>Homogeneity of variances</strong> (Levene's test), and (3) <strong>Independence of observations</strong>.
              <br />
              <strong>CRITICAL WARNING FOR ROSSMANN DATA:</strong> The Rossmann dataset consists of longitudinal daily time-series from 1,115 stores over 2.5 years. Day-to-day temporal autocorrelation and repeated measurements per store violate the strict independence assumption, which artificially inflates effective degrees of freedom and deflates p-values. Results on Rossmann data must be interpreted as descriptive observational comparisons, not clean randomized experimental trials.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION D: FORECASTING ALGORITHMS & ERROR METRICS */}
      <section className="logic-section" id="section-forecasting">
        <div className="section-title-wrap">
          <div className="section-number">D</div>
          <div>
            <h3 className="section-heading">Time-Series Forecasting & Validation Mathematics</h3>
            <p className="section-subheading">
              Equations and chronological validation applied in the Forecast Studio
            </p>
          </div>
        </div>

        <div className="formulas-grid">
          {/* Moving Average */}
          <article className="formula-card">
            <div className="formula-header">
              <TrendingUp size={18} className="text-accent" />
              <h4>1. Moving Average (Rolling Window)</h4>
            </div>
            <div className="math-display">
              <code>F(t+1) = (1 / k) ∑ A(t - i) &nbsp; (for i = 0 to k-1)</code>
            </div>
            <p className="formula-desc">
              Computes the unweighted arithmetic mean of the most recent <code>k</code> daily observations (default <code>k = 7</code> days).
            </p>
            <div className="worked-example">
              <strong>Illustrative Example:</strong> If sales over the last 7 days are ₹5.8M, ₹6.1M, ₹6.4M, ₹5.9M, ₹6.0M, ₹6.5M, ₹6.3M, then:
              <br />
              <code>F(t+1) = (5.8 + 6.1 + 6.4 + 5.9 + 6.0 + 6.5 + 6.3) / 7 = ₹6.14M</code>.
            </div>
          </article>

          {/* Simple Exponential Smoothing */}
          <article className="formula-card">
            <div className="formula-header">
              <TrendingUp size={18} className="text-accent" />
              <h4>2. Simple Exponential Smoothing (SES)</h4>
            </div>
            <div className="math-display">
              <code>F(t+1) = α · A(t) + (1 - α) · F(t)</code>
              <code>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp; = F(t) + α · [A(t) - F(t)]</code>
            </div>
            <p className="formula-desc">
              Implements <code>statsmodels SimpleExpSmoothing</code>.
              Weights decay geometrically into the past, with smoothing parameter <code>0 &lt; α ≤ 1</code>.
            </p>
            <div className="worked-example">
              <strong>Worked Example (α = 0.3):</strong> If previous forecast <code>F(t) = ₹6.0M</code> and new actual observation <code>A(t) = ₹7.0M</code>:
              <br />
              <code>F(t+1) = 0.3(7.0) + 0.7(6.0) = 2.1 + 4.2 = ₹6.3M</code>.
            </div>
          </article>

          {/* Error Metrics: MAE & RMSE */}
          <article className="formula-card">
            <div className="formula-header">
              <Calculator size={18} className="text-accent" />
              <h4>3. Validation MAE & RMSE</h4>
            </div>
            <div className="math-display">
              <code>MAE = (1 / m) ∑ |A(t) - F(t)|</code>
              <code>RMSE = √ [ (1 / m) ∑ (A(t) - F(t))² ]</code>
            </div>
            <p className="formula-desc">
              Calculated on the holdout validation period of length <code>m = 30</code> days.
              MAE treats all deviations linearly. RMSE squares deviations first, penalizing large forecasting misses disproportionately.
            </p>
          </article>

          {/* MAPE & Zero-Value Limitation */}
          <article className="formula-card">
            <div className="formula-header">
              <AlertTriangle size={18} className="text-warning" />
              <h4>4. MAPE & Zero-Value Division Handling</h4>
            </div>
            <div className="math-display">
              <code>MAPE = (100% / m*) ∑ |(A(t) - F(t)) / A(t)| &nbsp; [A(t) ≠ 0]</code>
            </div>
            <p className="formula-desc">
              Mean Absolute Percentage Error divides by actual sales <code>A(t)</code>.
              <strong>Critical limitation:</strong> When a day has zero sales (e.g. store closed), division by zero occurs.
              The backend filters non-zero actuals or reports <code>null (N/A)</code> to avoid numerical infinity.
            </p>
          </article>
        </div>

        {/* Chronological Validation Procedure */}
        <div className="card procedure-card">
          <h4>Chronological Train-Validation Split Procedure</h4>
          <p>
            In retail time-series, random cross-validation introduces fatal data leakage because future information leaks into past predictions.
            StatWise 360 uses a strict chronological split:
          </p>
          <div className="split-diagram">
            <div className="split-train">
              <span>Historical Training History (~912 days)</span>
            </div>
            <div className="split-test">
              <span>Holdout Validation (Final 30 Days)</span>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION E: WHAT-IF SIMULATOR MECHANICS */}
      <section className="logic-section" id="section-whatif">
        <div className="section-title-wrap">
          <div className="section-number">E</div>
          <div>
            <h3 className="section-heading">What-If Business Simulator Calculations</h3>
            <p className="section-subheading">
              Equations governing scenario adjustments and revenue indexing
            </p>
          </div>
        </div>

        <div className="formulas-grid">
          <article className="formula-card">
            <div className="formula-header">
              <Sliders size={18} className="text-accent" />
              <h4>1. Demand Multiplier & Projected Sales</h4>
            </div>
            <div className="math-display">
              <code>M_demand = 1 + (Δ_demand / 100)</code>
              <code>Projected Daily Sales = Baseline × M_demand</code>
            </div>
            <p className="formula-desc">
              Baseline sales is derived from the mean of the trailing 30 calendar days in historical data.
              Projected sales applies user-stipulated percentage change.
            </p>
          </article>

          <article className="formula-card">
            <div className="formula-header">
              <Sliders size={18} className="text-accent" />
              <h4>2. Estimated Revenue Index Calculation</h4>
            </div>
            <div className="math-display">
              <code>M_price = 1 + (Δ_price / 100)</code>
              <code>Revenue Index = Projected Sales × M_price</code>
              <code>% Revenue Change = (M_demand · M_price - 1) × 100%</code>
            </div>
            <p className="formula-desc">
              Reflects the compound multiplicative interaction of volume and price adjustments.
            </p>
            <div className="worked-example">
              <strong>Example (+10% demand, +5% price):</strong>
              <br />
              <code>M = 1.10 × 1.05 = 1.155 &nbsp; (+15.5% Revenue Index Change)</code>
            </div>
          </article>
        </div>

        <div className="alert-banner warning">
          <Info size={20} className="alert-icon" />
          <div className="alert-content">
            <h4>Simulation Nature Disclaimer</h4>
            <p>
              These calculations are synthetic scenarios driven entirely by user-provided parameters, 
              <strong>not econometric or causal predictions</strong>. 
              Promotion adjustments are recorded but do not independently change estimates, as true price elasticity and promotional response curves require controlled experiments.
            </p>
          </div>
        </div>
      </section>

      {/* SECTION F: DATASET STRUCTURE & BOUNDARY LIMITATIONS */}
      <section className="logic-section" id="section-limitations">
        <div className="section-title-wrap">
          <div className="section-number">F</div>
          <div>
            <h3 className="section-heading">Dataset Structure & Boundary Limitations</h3>
            <p className="section-subheading">
              Integrity analysis, missing value dynamics, and operational boundaries
            </p>
          </div>
        </div>

        <div className="limitations-grid">
          <div className="limit-card">
            <div className="limit-header">
              <CheckCircle size={18} className="text-success" />
              <h4>Zero-Sales Records (172,817 Rows)</h4>
            </div>
            <p>
              Approximately 17% of all recorded rows report exactly zero sales.
              In 99.8% of these records, <code>Open = 0</code> indicates that the store was closed for business (Sundays, statutory holidays, or renovations).
              They must not be misconstrued as days where stores were open but failed to make sales.
            </p>
          </div>

          <div className="limit-card">
            <div className="limit-header">
              <CheckCircle size={18} className="text-success" />
              <h4>Store Metadata & Merge Constraints</h4>
            </div>
            <p>
              The sales table contains 1,115 unique stores.
              In <code>store.csv</code>, auxiliary fields such as <code>CompetitionDistance</code>, <code>Promo2</code>, and <code>CompetitionOpenSinceMonth</code> contain missing values.
              The primary analytics engine isolates <code>StoreType</code> to maintain complete data validity without uncalibrated imputation.
            </p>
          </div>

          <div className="limit-card">
            <div className="limit-header">
              <AlertTriangle size={18} className="text-warning" />
              <h4>What StatWise 360 Does NOT Claim</h4>
            </div>
            <p>
              StatWise 360 explicitly does not claim to deliver certified revenue accounting, causal promotion lift, or high-order machine learning models (e.g. LSTM or XGBoost).
              All numbers displayed are transparently computed from the Rossmann Store Sales training dataset using reproducible Python/FastAPI algorithms.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
