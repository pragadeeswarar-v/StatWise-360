Upgrade my existing StatWise 360 project into a polished, multi-page Business Statistics and Decision Intelligence web application.

IMPORTANT: Inspect my current project files before editing. Preserve my working FastAPI backend, Rossmann CSV dataset, current API endpoints, forecasting calculations, promotion analysis, What-If simulator, and CSV export. Do not replace working features with mock data. Make changes incrementally and verify them.

## 1. TECH STACK
- React + TypeScript + Vite
- Existing Recharts charts
- Existing Axios API calls
- Existing FastAPI backend
- Existing Rossmann Store Sales dataset
- Use lucide-react icons already installed

## 2. APPLICATION SHELL AND NAVIGATION
Create a professional application layout with:
- A fixed or collapsible left sidebar
- StatWise 360 logo/title and short subtitle
- Clickable navigation that changes the displayed page without a full browser reload
- Active navigation item styling
- Page title and short description
- Top bar with light/dark theme toggle
- Responsive mobile navigation
- Consistent spacing, typography, card radii and chart heights
- Clear loading, empty, and API-error states

Use these five pages in this exact order:
1. Executive Dashboard
2. Dataset Explorer
3. Forecast Studio
4. What-If Simulator
5. Statistical Logic — this MUST be the final navigation item

Use React state or a clean component structure for page navigation. Avoid duplicating API calculations in the frontend.

## 3. EXECUTIVE DASHBOARD
Use existing live APIs:
- /api/dashboard
- /api/sales-trend
- /api/store-performance
- /api/promotion-analysis

Show:
- Total recorded sales
- Average daily sales
- Number of stores
- Promotion days
- Daily sales trend
- Promotion versus no-promotion comparison
- Store-type performance
- Top-performing stores if supported by an API; otherwise add a backend endpoint using the actual CSV
- Data-quality notice about zero-sales records
- Export Sales CSV button using the existing export endpoint

Every displayed result must come from actual API responses. Do not invent KPI values.

Arrange charts in a neat responsive grid. On desktop, related charts may sit side by side; on mobile, stack them vertically. Use consistent chart dimensions, readable axes, useful tooltips, legends and clear units.

## 4. DATASET EXPLORER
Create a dedicated page to inspect the actual training dataset.

Add a FastAPI endpoint if needed, for example GET /api/dataset/inspect?limit=50, that:
- Reads the actual train.csv safely
- Returns column names and inferred data types
- Returns total row count
- Returns a limited preview of rows, default 50 and maximum 200
- Reports missing-value counts per column
- Reports duplicate-row count
- Reports numerical summary statistics for selected numeric columns
- Includes date range where appropriate
- Does not send the full million-row dataset to the browser

Frontend requirements:
- Search/filter column names
- Choose preview row limit
- Search rows by Store or another useful field if practical
- Show a horizontally scrollable data table
- Show column type, missing count and summary statistics
- Include loading and error states
- Keep the table usable on narrow screens

Do not silently alter the source CSV. Make clear that this explorer inspects the training dataset.

## 5. FORECAST STUDIO
Preserve the existing /api/forecast endpoint and its actual response schema.

Provide:
- Method selector: Moving Average and Exponential Smoothing
- Horizon selector: 7, 30 and 90 days
- Alpha control for Exponential Smoothing
- Forecast error KPI cards: MAE, RMSE and MAPE
- Actual-versus-forecast validation chart
- Future forecast table
- Explanations of each metric
- Honest limitations and chronological validation description

Do not fabricate improved accuracy. Handle null MAPE safely. Do not present a constant baseline forecast as a sophisticated model.

## 6. WHAT-IF SIMULATOR
Preserve the existing /api/what-if endpoint and its current behaviour.

Include:
- Demand-change slider
- Price-change slider
- Promotion-adjustment control
- Run Scenario button
- Baseline and projected sales cards
- Estimated revenue index and percentage change
- Pessimistic, Base and Optimistic comparison chart
- Assumptions and limitations

Clearly state that the current scenario calculations are assumption-driven. Promotion adjustment is recorded but does not independently change the projected estimate. Do not claim verified revenue, profit or causal promotion effects.

## 7. STATISTICAL LOGIC — LAST PAGE
Create a structured educational page explaining the actual logic used in the application.

Include:
A. Descriptive sales calculations:
- Total sales = sum of recorded sales
- Mean = sum of observations / number of observations
- Median and quartiles
- Grouping daily sales and store types

B. Promotion comparison:
- Grouping by Promo
- Record count, total, mean and median
- Explain association versus causation

C. Forecasting:
- Moving Average formula
- Simple Exponential Smoothing formula:
  F(t+1) = alpha × A(t) + (1 − alpha) × F(t)
- MAE, RMSE and MAPE formulas
- Explain chronological validation and MAPE's zero-value limitation
- Match descriptions to the actual backend implementation; do not claim the implementation uses an algorithm it does not use

D. What-If calculations:
- Explain the demand and price multipliers
- Explain projected daily sales and the revenue-index calculation
- State that these are scenario assumptions, not a causal model

E. Dataset and limitations:
- Dataset date range and row count should be read from the actual API/data
- Explain zero-sales records, missing values, closed stores and limitations
- Never invent statistical results or unsupported conclusions

Render formulas in readable mathematical notation or accessible formatted text. Use formula cards, step-by-step algorithm cards and a small illustrative calculation clearly labelled as an example. The logic page must be the final item in the sidebar.

## 8. LIGHT AND DARK THEMES
Implement a working theme toggle using React state and CSS variables or theme classes.

Light theme:
- Soft off-white background
- White cards
- Dark readable text
- Purple/indigo accent

Dark theme:
- Deep navy/charcoal background
- Elevated dark cards
- High-contrast readable text
- Consistent accent colours

All pages, sidebar, tables, tooltips, chart text, inputs and buttons must adapt. Do not leave pale text invisible in either theme. Keep the chosen theme when navigating between pages and preferably persist it using localStorage.

## 9. CODE QUALITY
- Refactor into reusable components where appropriate
- Keep TypeScript types accurate
- Avoid unused imports and unused types
- Avoid `any` when a proper type is practical
- Preserve the existing backend/frontend separation
- Add or update the dataset inspection API with validation and a safe row limit
- Keep CSV export working
- Do not introduce unnecessary dependencies
- Avoid duplicated API requests
- Fix runtime errors and React warnings
- Run npm run build and resolve TypeScript errors
- Test all existing endpoints and the new dataset inspection endpoint
- Report which checks actually passed and any remaining limitations

Implement in milestones: first navigation/theme/page shell, then Dataset Explorer, then integrate the existing analytics, Forecast Studio, What-If Simulator, and finally Statistical Logic. Do not stop after merely generating a plan; implement the changes and verify the build.