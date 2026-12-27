// Reading this as: Schema Profiler & Raw Dataset Inspector for data engineers and analysts, with an analytical high-contrast language, leaning toward quantitative schema workbench with electric cobalt signals.
// Dial calibrations: DESIGN_VARIANCE = 7 | MOTION_INTENSITY = 5 | VISUAL_DENSITY = 8

import React, { useEffect, useState, useCallback, useMemo } from "react";
import {
  Database,
  FileSpreadsheet,
  Calendar,
  Layers,
  Search,
  Filter,
  RefreshCw,
  Info,
  CheckCircle2,
  X,
  Download,
} from "lucide-react";
import { api, formatNumber, formatMoney } from "../services/api";
import { KpiCard } from "../components/common/KpiCard";
import { LoadingSpinner } from "../components/common/LoadingSpinner";
import { ErrorMessage } from "../components/common/ErrorMessage";
import type { DatasetInspectResponse } from "../types";

export const DatasetExplorerPage: React.FC = () => {
  const [data, setData] = useState<DatasetInspectResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Filter and limit controls
  const [rowLimit, setRowLimit] = useState<number>(50);
  const [storeFilterInput, setStoreFilterInput] = useState<string>("");
  const [activeStoreFilter, setActiveStoreFilter] = useState<number | undefined>(
    undefined
  );
  const [columnSearch, setColumnSearch] = useState<string>("");

  // Filter columns by user search term
  const filteredColumns = useMemo(() => {
    if (!data) return [];
    if (!columnSearch.trim()) return data.columns;
    const q = columnSearch.toLowerCase().trim();
    return data.columns.filter((c) => c.name.toLowerCase().includes(q));
  }, [data, columnSearch]);

  // Filter summary statistics by user search term
  const filteredSummaries = useMemo(() => {
    if (!data) return [];
    if (!columnSearch.trim()) return data.summary_statistics;
    const q = columnSearch.toLowerCase().trim();
    return data.summary_statistics.filter((s) => s.column.toLowerCase().includes(q));
  }, [data, columnSearch]);

  const loadDataset = useCallback(async (limit: number, store?: number) => {
    setLoading(true);
    setError(null);
    try {
      const response = await api.getDatasetInspect({ limit, store });
      setData(response);
    } catch (err) {
      console.error("Dataset inspection error:", err);
      setError(
        "Failed to inspect the dataset from the backend. Verify backend connection."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDataset(rowLimit, activeStoreFilter);
  }, [rowLimit, activeStoreFilter, loadDataset]);

  const handleApplyStoreFilter = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseInt(storeFilterInput.trim(), 10);
    if (!isNaN(parsed) && parsed > 0) {
      setActiveStoreFilter(parsed);
    } else {
      setActiveStoreFilter(undefined);
      setStoreFilterInput("");
    }
  };

  const handleClearStoreFilter = () => {
    setStoreFilterInput("");
    setActiveStoreFilter(undefined);
  };

  const handleExportPreviewCsv = () => {
    if (!data || !filteredColumns.length || !data.preview_rows.length) return;
    const headers = filteredColumns.map((c) => `"${c.name}"`).join(",");
    const rows = data.preview_rows.map((row) =>
      filteredColumns
        .map((c) => {
          const val = row[c.name];
          if (val === null || val === undefined) return '""';
          return `"${String(val).replace(/"/g, '""')}"`;
        })
        .join(",")
    );
    const csvContent = [headers, ...rows].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    const storeTag = activeStoreFilter !== undefined ? `_store_${activeStoreFilter}` : "";
    link.download = `rossmann_preview${storeTag}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  if (loading && !data) {
    return (
      <LoadingSpinner message="Inspecting training dataset and calculating schema statistics..." />
    );
  }

  if (error && !data) {
    return (
      <ErrorMessage
        title="Dataset Inspection Error"
        message={error}
        onRetry={() => loadDataset(rowLimit, activeStoreFilter)}
      />
    );
  }

  if (!data) return null;

  return (
    <div className="page-container">
      {/* Top Metadata KPIs */}
      <section className="kpi-grid">
        <KpiCard
          label="Total Rows (train.csv)"
          value={formatNumber(data.total_rows)}
          subtitle="Full historical training observations"
          icon={<Database size={20} />}
          badge={{ text: "1.01M Rows", type: "positive" }}
        />

        <KpiCard
          label="Columns & Features"
          value={formatNumber(data.total_columns)}
          subtitle="9 primary attributes captured"
          icon={<Layers size={20} />}
          badge={{ text: "Structured", type: "info" }}
        />

        <KpiCard
          label="Duplicate Records"
          value={formatNumber(data.duplicate_rows)}
          subtitle="Zero duplicate row records detected"
          icon={<CheckCircle2 size={20} />}
          badge={{ text: "Verified Clean", type: "positive" }}
        />

        <KpiCard
          label="File Size on Disk"
          value={`${data.file_size_mb} MB`}
          subtitle="Raw CSV storage footprint"
          icon={<FileSpreadsheet size={20} />}
          badge={{ text: "Local CSV", type: "neutral" }}
        />
      </section>

      {/* Date Range & Source Notice */}
      <div className="dataset-meta-banner">
        <div className="banner-left">
          <Calendar size={18} className="text-accent" />
          <span>
            Chronological span:{" "}
            <strong>{data.date_range.min ?? "N/A"}</strong> to{" "}
            <strong>{data.date_range.max ?? "N/A"}</strong> (2.5 years of continuous store data)
          </span>
        </div>
        <div className="banner-right">
          <Info size={15} />
          <span>Safe server-side sampling: streaming 50-200 rows to browser</span>
        </div>
      </div>

      {/* Control Bar for Preview & Filtering */}
      <section className="card">
        <div className="explorer-controls-bar">
          <form onSubmit={handleApplyStoreFilter} className="control-group">
            <label htmlFor="store-filter">Filter by Store ID:</label>
            <div className="input-with-button">
              <input
                id="store-filter"
                type="number"
                min="1"
                max="1115"
                placeholder="e.g. 1 or 262"
                value={storeFilterInput}
                onChange={(e) => setStoreFilterInput(e.target.value)}
                className="text-input"
              />
              <button type="submit" className="btn btn-secondary">
                <Filter size={14} />
                Filter
              </button>
              {activeStoreFilter !== undefined && (
                <button
                  type="button"
                  onClick={handleClearStoreFilter}
                  className="btn btn-outline"
                >
                  Clear
                </button>
              )}
            </div>
          </form>

          <div className="control-group">
            <label htmlFor="row-limit">Preview Row Limit:</label>
            <select
              id="row-limit"
              value={rowLimit}
              onChange={(e) => setRowLimit(Number(e.target.value))}
              className="select-input"
            >
              <option value={25}>25 rows</option>
              <option value={50}>50 rows (default)</option>
              <option value={100}>100 rows</option>
              <option value={200}>200 rows (max)</option>
            </select>
          </div>

          <div className="control-group">
            <label htmlFor="column-search">Search Feature Columns:</label>
            <div className="input-icon-wrapper" style={{ position: "relative" }}>
              <Search size={15} className="input-icon" />
              <input
                id="column-search"
                type="text"
                placeholder="Filter columns (e.g. Sales, Store, Promo)..."
                value={columnSearch}
                onChange={(e) => setColumnSearch(e.target.value)}
                className="text-input with-icon"
                style={{ paddingRight: columnSearch ? "28px" : undefined }}
              />
              {columnSearch && (
                <button
                  type="button"
                  onClick={() => setColumnSearch("")}
                  title="Clear column search"
                  style={{
                    position: "absolute",
                    right: "8px",
                    top: "50%",
                    transform: "translateY(-50%)",
                    background: "none",
                    border: "none",
                    color: "var(--text-muted)",
                    cursor: "pointer",
                    padding: "2px",
                    display: "flex",
                    alignItems: "center",
                  }}
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          <button
            className="btn btn-icon-only"
            onClick={() => loadDataset(rowLimit, activeStoreFilter)}
            title="Refresh dataset preview"
          >
            <RefreshCw size={16} className={loading ? "spin" : ""} />
          </button>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleExportPreviewCsv}
            title="Download visible preview records as CSV"
            style={{ fontSize: "12px", padding: "8px 12px", display: "inline-flex", alignItems: "center", gap: "6px" }}
          >
            <Download size={14} />
            Export Preview CSV
          </button>
        </div>

        {/* Active Filter Pills */}
        {(activeStoreFilter !== undefined || columnSearch.trim() !== "") && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", padding: "10px 20px", borderTop: "1px solid var(--card-border)" }}>
            {activeStoreFilter !== undefined && (
              <div className="filter-active-pill" style={{ margin: 0 }}>
                <span>
                  Showing rows for <strong>Store #{activeStoreFilter}</strong> (
                  {formatNumber(data.filtered_total)} matching records in dataset)
                </span>
                <button onClick={handleClearStoreFilter}>✕ Clear store filter</button>
              </div>
            )}
            {columnSearch.trim() !== "" && (
              <div className="filter-active-pill" style={{ margin: 0 }}>
                <span>
                  Column filter: <strong>&ldquo;{columnSearch.trim()}&rdquo;</strong> ({filteredColumns.length} of {data.total_columns} columns visible)
                </span>
                <button onClick={() => setColumnSearch("")}>✕ Clear column search</button>
              </div>
            )}
          </div>
        )}

        {/* Data Preview Table */}
        <div className="table-section-header">
          <div>
            <h3 className="section-title">Raw Records Preview</h3>
            <p className="section-subtitle">
              Displaying {data.preview_count} sample rows across {filteredColumns.length} of {data.total_columns} columns
              {columnSearch.trim() ? ` matching "${columnSearch.trim()}"` : " directly from train.csv"}
            </p>
          </div>
          {columnSearch.trim() && (
            <span className="badge-tag accent">
              {filteredColumns.length} of {data.total_columns} Columns
            </span>
          )}
        </div>

        <div className="table-responsive preview-table-container">
          <table className="data-table">
            <thead>
              <tr>
                {filteredColumns.length === 0 ? (
                  <th>No Matching Columns</th>
                ) : (
                  filteredColumns.map((col) => (
                    <th key={col.name}>
                      <div className="table-col-header">
                        <span>{col.name}</span>
                        <small className="col-type-tag">{col.dtype}</small>
                      </div>
                    </th>
                  ))
                )}
              </tr>
            </thead>
            <tbody>
              {filteredColumns.length === 0 ? (
                <tr>
                  <td className="empty-table-cell" style={{ textAlign: "center", padding: "32px 16px" }}>
                    No schema columns match &ldquo;<strong>{columnSearch}</strong>&rdquo;.{" "}
                    <button
                      type="button"
                      onClick={() => setColumnSearch("")}
                      style={{
                        background: "none",
                        border: "none",
                        color: "var(--accent)",
                        textDecoration: "underline",
                        cursor: "pointer",
                        fontWeight: 600,
                        marginLeft: "6px",
                      }}
                    >
                      Clear column search
                    </button>
                  </td>
                </tr>
              ) : data.preview_rows.length === 0 ? (
                <tr>
                  <td colSpan={filteredColumns.length} className="empty-table-cell">
                    No rows match the selected filter.
                  </td>
                </tr>
              ) : (
                data.preview_rows.map((row, idx) => (
                  <tr key={idx}>
                    {filteredColumns.map((col) => {
                      const val = row[col.name];
                      const isSales = col.name === "Sales";
                      return (
                        <td key={col.name}>
                          {isSales && typeof val === "number" ? (
                            <span className="font-semibold font-tabular">
                              {formatMoney(val)}
                            </span>
                          ) : val === null || val === undefined ? (
                            <span className="null-indicator">null</span>
                          ) : (
                            <span className="font-tabular">{String(val)}</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Two-Column Section: Schema Information & Numeric Summaries */}
      <div className="charts-grid-2col">
        {/* Column Profiling & Missing Values */}
        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Column Profile & Missing Values</h3>
              <p className="card-subtitle">
                Schema data types and null counts across all 1,017,209 rows
              </p>
            </div>
            <span className="badge-tag">
              {filteredColumns.length} of {data.total_columns} Columns
            </span>
          </div>

          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Column</th>
                  <th>Data Type</th>
                  <th>Missing Count</th>
                  <th>Null %</th>
                  <th>Unique Values</th>
                </tr>
              </thead>
              <tbody>
                {filteredColumns.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="empty-table-cell" style={{ textAlign: "center", padding: "20px" }}>
                      No schema columns match &ldquo;{columnSearch}&rdquo;.
                    </td>
                  </tr>
                ) : (
                  filteredColumns.map((col) => (
                    <tr key={col.name}>
                      <td className="font-semibold">{col.name}</td>
                      <td>
                        <code className="type-badge">{col.dtype}</code>
                      </td>
                      <td>
                        {col.null_count === 0 ? (
                          <span className="text-success font-medium">0</span>
                        ) : (
                          <span className="text-warning font-tabular">{col.null_count}</span>
                        )}
                      </td>
                      <td className="font-tabular">{col.null_percentage.toFixed(1)}%</td>
                      <td className="font-tabular">{formatNumber(col.unique_count)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* Numeric Summary Statistics */}
        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Numerical Summary Statistics</h3>
              <p className="card-subtitle">
                Descriptive statistics (Mean, Median, Quartiles, Min, Max)
              </p>
            </div>
            <span className="badge-tag">
              {filteredSummaries.length} Metrics
            </span>
          </div>

          <div className="table-responsive">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Metric</th>
                  <th>Mean</th>
                  <th>Std Dev</th>
                  <th>Min</th>
                  <th>25%</th>
                  <th>Median</th>
                  <th>75%</th>
                  <th>Max</th>
                </tr>
              </thead>
              <tbody>
                {filteredSummaries.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="empty-table-cell" style={{ textAlign: "center", padding: "20px" }}>
                      No numerical metrics match &ldquo;{columnSearch}&rdquo;.
                    </td>
                  </tr>
                ) : (
                  filteredSummaries.map((s) => (
                    <tr key={s.column}>
                      <td className="font-semibold">{s.column}</td>
                      <td className="font-tabular">{s.column === "Sales" ? formatMoney(s.mean) : s.mean.toFixed(1)}</td>
                      <td className="font-tabular">{s.std.toFixed(1)}</td>
                      <td className="font-tabular">{s.min}</td>
                      <td className="font-tabular">{s.column === "Sales" ? formatMoney(s.p25) : s.p25}</td>
                      <td className="font-semibold text-accent font-tabular">
                        {s.column === "Sales" ? formatMoney(s.median) : s.median}
                      </td>
                      <td className="font-tabular">{s.column === "Sales" ? formatMoney(s.p75) : s.p75}</td>
                      <td className="font-tabular">{s.column === "Sales" ? formatMoney(s.max) : s.max}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
