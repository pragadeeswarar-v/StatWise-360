import React, { useState, useEffect } from "react";
import { Sidebar } from "./Sidebar";
import { TopBar } from "./TopBar";
import type { PageId } from "../../types";

interface LayoutProps {
  currentPage: PageId;
  onSelectPage: (page: PageId) => void;
  children: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
  currentPage,
  onSelectPage,
  children,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  // Global 1-6 keyboard shortcuts for seamless page navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeTag = document.activeElement?.tagName.toLowerCase();
      if (
        activeTag === "input" ||
        activeTag === "textarea" ||
        activeTag === "select"
      ) {
        return;
      }
      const pageMap: Record<string, PageId> = {
        "1": "dashboard",
        "2": "dataset",
        "3": "anova",
        "4": "forecast",
        "5": "what-if",
        "6": "logic",
      };
      if (pageMap[e.key]) {
        onSelectPage(pageMap[e.key]);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onSelectPage]);

  return (
    <div className="app-shell">
      <Sidebar
        currentPage={currentPage}
        onSelectPage={onSelectPage}
        isOpenMobile={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="app-main-container">
        <TopBar
          currentPage={currentPage}
          onOpenMobileMenu={() => setMobileOpen(true)}
        />
        <main className="main-content-area">{children}</main>
        <footer className="app-footer">
          <div className="footer-content">
            <span>StatWise 360 · Business Statistics & Decision Intelligence</span>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontSize: "11.5px", color: "var(--text-muted)", display: "inline-flex", alignItems: "center", gap: "4px" }}>
                Keys <kbd style={{ padding: "1px 5px", background: "var(--table-header-bg)", border: "1px solid var(--card-border)", borderRadius: "4px", fontSize: "10.5px", fontFamily: "var(--font-mono)" }}>1</kbd>-<kbd style={{ padding: "1px 5px", background: "var(--table-header-bg)", border: "1px solid var(--card-border)", borderRadius: "4px", fontSize: "10.5px", fontFamily: "var(--font-mono)" }}>6</kbd> switch views
              </span>
              <span>•</span>
              <span>Rossmann Live Analysis Engine</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
};
