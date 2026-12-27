import React from "react";
import {
  LayoutDashboard,
  Database,
  Scale,
  TrendingUp,
  Sliders,
  BookOpen,
  X,
  Sparkles,
} from "lucide-react";
import type { PageId } from "../../types";

interface NavItem {
  id: PageId;
  label: string;
  icon: React.ReactNode;
  badge?: string;
}

interface SidebarProps {
  currentPage: PageId;
  onSelectPage: (page: PageId) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: "dashboard",
    label: "Executive Dashboard",
    icon: <LayoutDashboard size={19} />,
  },
  {
    id: "dataset",
    label: "Dataset Explorer",
    icon: <Database size={19} />,
    badge: "1M+",
  },
  {
    id: "anova",
    label: "ANOVA & Hypothesis Testing",
    icon: <Scale size={19} />,
    badge: "F-Test",
  },
  {
    id: "forecast",
    label: "Forecast Studio",
    icon: <TrendingUp size={19} />,
  },
  {
    id: "what-if",
    label: "What-If Simulator",
    icon: <Sliders size={19} />,
  },
  {
    id: "logic",
    label: "Statistical Logic",
    icon: <BookOpen size={19} />,
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  currentPage,
  onSelectPage,
  isOpenMobile,
  onCloseMobile,
}) => {
  return (
    <>
      {/* Mobile backdrop */}
      {isOpenMobile && (
        <div
          className="sidebar-backdrop"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside className={`sidebar ${isOpenMobile ? "sidebar-open" : ""}`}>
        <div className="sidebar-header">
          <div className="sidebar-brand">
            <div className="brand-icon">
              <Sparkles size={20} />
            </div>
            <div className="brand-text">
              <h1 className="brand-title">StatWise 360</h1>
              <span className="brand-subtitle">Decision Intelligence</span>
            </div>
          </div>
          <button
            className="mobile-close-btn"
            onClick={onCloseMobile}
            aria-label="Close navigation"
          >
            <X size={20} />
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-title">NAVIGATION</div>
          <ul className="nav-list">
            {NAV_ITEMS.map((item, index) => {
              const isActive = currentPage === item.id;
              return (
                <li key={item.id} className="nav-item-wrapper">
                  <button
                    className={`nav-link ${isActive ? "active" : ""}`}
                    onClick={() => {
                      onSelectPage(item.id);
                      onCloseMobile();
                    }}
                  >
                    <span className="nav-item-num">{index + 1}</span>
                    <span className="nav-icon">{item.icon}</span>
                    <span className="nav-label">{item.label}</span>
                    {item.badge && (
                      <span className="nav-badge">{item.badge}</span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="sidebar-footer">
          <div className="system-pill">
            <span className="live-dot" />
            <div className="system-pill-text">
              <strong>Rossmann Dataset</strong>
              <small>FastAPI Backend Live</small>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
};
