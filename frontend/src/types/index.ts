export type PageId =
  | "dashboard"
  | "dataset"
  | "anova"
  | "forecast"
  | "what-if"
  | "logic";

export type ThemeMode = "light" | "dark";

export interface DashboardFilterParams {
  store_type?: string;
  promo?: number;
}

export interface DashboardData {
  total_sales: number;
  average_daily_sales: number;
  store_count: number;
  promotion_days: number;
  records: number;
  date_from: string;
  date_to: string;
  zero_sales_records: number;
  store_type_filter?: string | null;
  promo_filter?: number | null;
}

export interface TrendPoint {
  date: string;
  sales: number;
}

export interface StoreTypeData {
  StoreType: string;
  total_sales: number;
  average_record_sales: number;
}

export interface TopStoreData {
  store: number;
  store_type: string;
  total_sales: number;
  average_sales: number;
  record_count: number;
}

export interface PromotionData {
  promotion: string;
  record_count: number;
  total_sales: number;
  average_sales: number;
  median_sales: number;
}

export interface ForecastMetrics {
  MAE: number;
  RMSE: number;
  MAPE_percent: number | null;
}

export interface ForecastValidationPoint {
  date: string;
  actual: number;
  forecast: number;
}

export interface FutureForecastPoint {
  date: string;
  forecast: number;
}

export interface ForecastResponse {
  method: string;
  horizon: number;
  window: number;
  alpha: number | null;
  validation_days: number;
  metrics: ForecastMetrics;
  validation: ForecastValidationPoint[];
  future_forecast: FutureForecastPoint[];
  note: string;
}

export interface WhatIfBaseline {
  average_daily_sales: number;
}

export interface WhatIfScenario {
  demand_change_percent: number;
  price_change_percent: number;
  promotion_adjustment_percentage_points: number;
  projected_daily_sales: number;
  estimated_revenue_index: number;
  sales_change_percent: number;
  revenue_change_percent: number;
}

export interface WhatIfResponse {
  baseline: WhatIfBaseline;
  scenario: WhatIfScenario;
  assumptions: string[];
}

export interface ScenarioComparisonPoint {
  name: string;
  demand_change: number;
  price_change: number;
  promotion_adjustment: number;
  baseline: number;
  projected: number;
  revenue_index: number;
  revenue_change_percent: number;
}

export interface DatasetColumnInfo {
  name: string;
  dtype: string;
  null_count: number;
  null_percentage: number;
  unique_count: number;
}

export interface SummaryStatItem {
  column: string;
  count: number;
  mean: number;
  std: number;
  min: number;
  p25: number;
  median: number;
  p75: number;
  max: number;
}

export interface DatasetInspectResponse {
  file_name: string;
  file_size_mb: number;
  total_rows: number;
  total_columns: number;
  duplicate_rows: number;
  date_range: {
    min: string | null;
    max: string | null;
  };
  columns: DatasetColumnInfo[];
  summary_statistics: SummaryStatItem[];
  preview_rows: Record<string, string | number | null>[];
  preview_count: number;
  filtered_total: number;
  store_filter: number | null;
}

export interface AnovaOptionColumn {
  id: string;
  label: string;
  description: string;
}

export interface AnovaOptionDataset {
  id: string;
  name: string;
  description: string;
  response_columns: AnovaOptionColumn[];
  group_columns: AnovaOptionColumn[];
  supports_open_filter: boolean;
  default_open_only: boolean;
}

export interface AnovaOptionsResponse {
  datasets: AnovaOptionDataset[];
}

export interface AnovaRequest {
  dataset: string;
  response_column: string;
  group_column: string;
  alpha: number;
  open_only: boolean;
}

export interface AnovaGroupStat {
  group: string;
  n: number;
  mean: number;
  std: number;
  se: number;
  ci_lower: number;
  ci_upper: number;
}

export interface AnovaTableRow {
  source: string;
  ss: number;
  df: number;
  ms: number | null;
  f_stat: number | null;
  p_value: number | null;
}

export interface TukeyComparison {
  group1: string;
  group2: string;
  mean_diff: number;
  se: number;
  q_stat: number;
  p_value: number;
  ci_lower: number;
  ci_upper: number;
  reject_h0: boolean;
}

export interface AssumptionDiagnostics {
  levene_stat: number | null;
  levene_p_value: number | null;
  levene_equal_variance_assumed: boolean | null;
  normality_test_name: string;
  normality_stat: number | null;
  normality_p_value: number | null;
  skewness: number;
  kurtosis: number;
  sample_size_warning: string | null;
  repeated_measures_warning: string | null;
  limitations: string[];
}

export interface AnovaResponse {
  dataset_name: string;
  dataset_type: string;
  is_educational: boolean;
  response_column: string;
  group_column: string;
  alpha: number;
  filter_description: string;
  cleaning_summary: {
    initial_rows: number;
    excluded_closed_stores: number;
    excluded_missing_or_invalid: number;
    analyzed_rows: number;
  };
  h0_statement: string;
  h1_statement: string;
  decision: string;
  f_statistic: number;
  f_critical: number;
  p_value: number;
  grand_mean: number;
  eta_squared: number;
  omega_squared: number;
  practical_significance_note: string;
  plain_english_interpretation: string;
  anova_table: AnovaTableRow[];
  group_stats: AnovaGroupStat[];
  post_hoc_tukey: TukeyComparison[];
  diagnostics: AssumptionDiagnostics;
}
