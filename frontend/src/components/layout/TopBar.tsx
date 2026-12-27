import React from "react";
import { Menu, Sun, Moon, Database } from "lucide-react";
import { useTheme } from "../../context/ThemeContext";
import type { PageId } from "../../types";

interface TopBarProps {
  currentPage: PageId;
  onOpenMobileMenu: () => void;
}

const PAGE_META: Record<PageId, { title: string; description: string }> = {
  dashboard: {
    title: "Executive Dashboard",
    description: "High-level sales KPIs, trends, promotion efficacy, and store benchmarks",
  },
  dataset: {
    title: "Dataset Explorer",
    description: "Deep inspection of the 1M+ Rossmann Store Sales training dataset and schema statistics",
  },
  anova: {
    title: "ANOVA & Hypothesis Testing",
    description: "One-Way Analysis of Variance, F-test statistics, effect sizes, assumption diagnostics, and Tukey HSD contrasts",
  },
  forecast: {
    title: "Forecast Studio",
    description: "Time-series validation (MAE, RMSE, MAPE) and future sales projections",
  },
  "what-if": {
    title: "What-If Simulator",
    description: "Interactive scenario modelling for demand, pricing, and promotional shifts",
  },
  logic: {
    title: "Statistical Logic & Methodology",
    description: "Mathematical explanations, formula cards, and limitations of underlying algorithms",
  },
};

export const TopBar: React.FC<TopBarProps> = ({
  currentPage,
  onOpenMobileMenu,
}) => {
  const { theme, toggleTheme } = useTheme();
  const meta = PAGE_META[currentPage];

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={22} />
        </button>
        <div className="page-header-info">
          <h2 className="topbar-title">{meta.title}</h2>
          <p className="topbar-description">{meta.description}</p>
        </div>
      </div>

      <div className="topbar-right">
        <div className="live-status-chip">
          <Database size={14} className="chip-icon" />
          <span className="chip-text">Live Dataset</span>
        </div>

        <button
          className="theme-toggle-btn"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
          title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
        >
          {theme === "light" ? (
            <>
              <Moon size={18} />
              <span className="theme-toggle-text">Dark</span>
            </>
          ) : (
            <>
              <Sun size={18} />
              <span className="theme-toggle-text">Light</span>
            </>
          )}
        </button>
      </div>
    </header>
  );
};
