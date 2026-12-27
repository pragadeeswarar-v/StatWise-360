import React, { useState } from "react";
import { ThemeProvider } from "./context/ThemeProvider";
import { Layout } from "./components/layout/Layout";
import { DashboardPage } from "./pages/DashboardPage";
import { DatasetExplorerPage } from "./pages/DatasetExplorerPage";
import { AnovaPage } from "./pages/AnovaPage";
import { ForecastStudioPage } from "./pages/ForecastStudioPage";
import { WhatIfPage } from "./pages/WhatIfPage";
import { StatisticalLogicPage } from "./pages/StatisticalLogicPage";
import type { PageId } from "./types";
import "./App.css";

export const AppContent: React.FC = () => {
  const [currentPage, setCurrentPage] = useState<PageId>("dashboard");

  return (
    <Layout currentPage={currentPage} onSelectPage={setCurrentPage}>
      {currentPage === "dashboard" && <DashboardPage onSelectPage={setCurrentPage} />}
      {currentPage === "dataset" && <DatasetExplorerPage />}
      {currentPage === "anova" && <AnovaPage onSelectPage={setCurrentPage} />}
      {currentPage === "forecast" && <ForecastStudioPage />}
      {currentPage === "what-if" && <WhatIfPage />}
      {currentPage === "logic" && <StatisticalLogicPage onSelectPage={setCurrentPage} />}
    </Layout>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AppContent />
    </ThemeProvider>
  );
};

export default App;
