Modify my existing StatWise 360 application to add a complete ANOVA & Hypothesis Testing page.

IMPORTANT:
- Inspect the existing React/TypeScript frontend and FastAPI backend first.
- Preserve the existing Dashboard, Dataset Explorer, Forecast Studio, What-If Simulator, CSV export, navigation and light/dark mode.
- Add ANOVA as a separate navigation page between Dataset Explorer and Forecast Studio.
- Keep Statistical Logic as the final navigation page.
- Do not use fabricated results for the real Rossmann dataset.

ANOVA PAGE REQUIREMENTS:

1. Analysis selector:
   - One-Way ANOVA
   - Choose a dataset and numeric response column
   - Choose a categorical grouping column
   - Significance level alpha: 0.01, 0.05 or 0.10

2. Supported real-data examples:
   - Compare recorded sales across StoreType groups using train.csv merged with store.csv.
   - Compare recorded sales for Promo=0 versus Promo=1.
   - Exclude closed-store records for open-store sales comparisons and state the filtering rule.
   - Do not treat repeated daily observations from the same store as independent without warning.
   - Explain that the standard independent one-way ANOVA assumptions may be violated by time dependence and repeated measurements.
   - If built-in educational sample datasets are provided, label them clearly as examples and distinguish them from Rossmann results.

3. Backend:
   - Implement a validated FastAPI endpoint such as POST /api/anova.
   - Accept response column, grouping column, alpha and any explicit filter settings.
   - Use actual data loaded by the backend.
   - Return group sizes, group means, group standard deviations, grand mean, SSB, SSW, SST, df_between, df_within, MSB, MSW, F-statistic, p-value, F-critical and the statistical decision.
   - Use scipy.stats or statsmodels for the validated F-test and critical value.
   - Handle missing values, groups with insufficient observations, non-numeric response columns, and invalid grouping columns.
   - Report the number of rows excluded during cleaning.
   - Never silently replace missing values with zero.
   - Clearly distinguish statistical significance from practical importance.

4. ANOVA results UI:
   - Show H0 and H1.
   - Show the alpha level, F-statistic, p-value and F-critical.
   - State “Reject H0” or “Fail to reject H0” correctly.
   - Display a complete ANOVA table with SS, df, MS, F and p-value.
   - Show a group descriptive-statistics table.
   - Add a responsive group-means chart with useful tooltips.
   - Explain the result in clear language without claiming causation.
   - If p < alpha, say there is evidence that at least one group mean differs; do not claim every group differs.
   - Offer Tukey HSD post-hoc comparisons when assumptions and group sizes make this appropriate.

5. Assumptions:
   - Provide appropriate diagnostics or warnings for independence, residual normality and equal variances.
   - Consider Levene’s test for variance homogeneity and Shapiro-Wilk or a suitable residual diagnostic, with sample-size limitations explained.
   - Make clear that diagnostics do not prove assumptions.
   - Warn about repeated observations per store and chronological dependence in Rossmann data.

6. Statistical Logic page:
   - Add the one-way ANOVA formulas:
     SSB = sum(n_i * (mean_i - grand_mean)^2)
     SSW = sum(sum((x_ij - mean_i)^2))
     SST = SSB + SSW
     MSB = SSB / (k - 1)
     MSW = SSW / (N - k)
     F = MSB / MSW
   - Explain p-value, F-critical, alpha, degrees of freedom, assumptions and Tukey HSD.
   - Keep this page last in navigation.

7. Design:
   - Match the existing StatWise 360 visual theme.
   - Support both light and dark mode.
   - Use readable cards, tables, charts and loading/error states.
   - Keep responsive behaviour and proper TypeScript types.

8. Verification:
   - Add backend tests for a known synthetic dataset with a known expected ANOVA result.
   - Test invalid columns, missing values, and insufficient groups.
   - Do not present synthetic test results as Rossmann findings.
   - Run the frontend production build and relevant backend tests.
   - Report actual test outcomes and remaining limitations.

Implement the feature, do not stop after making a plan. Preserve all existing functionality.