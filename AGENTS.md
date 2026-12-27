# Global Frontend & Development Guidelines (taste-skill Standard)

All frontend development in this project MUST strictly follow the **taste-skill (Anti-Slop Frontend)** framework.

## 0. Brief Inference & "Design Read" Rule
Before writing or modifying any frontend code, output a one-line **Design Read**:
`"Reading this as: <page kind> for <audience>, with a <vibe> language, leaning toward <design system / aesthetic family>."`

## 1. The Three Dials
Calibrate these dials before generating UI:
- `DESIGN_VARIANCE`: (Default 6-8) Avoid cookie-cutter symmetry; use intentional visual rhythm and bento grid hierarchy.
- `MOTION_INTENSITY`: (Default 4-6) Purposeful micro-interactions, smooth easing (`cubic-bezier(0.16, 1, 0.3, 1)`), tactile click response, no nauseating infinite spin or float.
- `VISUAL_DENSITY`: (Default 6-8 for analytical tools) High data-ink ratio, tight tabular numbers, structured dividers, clean scanning ergonomics.

## 2. Anti-AI-Slop Discipline (Strictly Enforced)
- **NO AI-Purple Defaults**: Avoid generic purple/violet buttons and gradients on dark meshes. Use bespoke, context-appropriate palettes (e.g. electric cobalt, obsidian slate, emerald signals, warm champagne, iced platinum).
- **NO Three-Equal-Cards Syndrome**: Break monotony using asymmetric bento grids (e.g. hero stat card + satellite metrics, 7:5 ratio splits, data tables alongside charts).
- **NO Generic Typography**:
  - Always enforce `font-variant-numeric: tabular-nums lining-nums` and `font-feature-settings: "tnum" 1` for numbers, statistics, currency, and tables.
  - Use distinct typographic hierarchy with tight letter-spacing (`-0.02em` to `-0.04em`) on large numeric figures.
  - Use monospaced font for badges, formulas, and schema tags.
- **Cards vs. Spacing**: Do not wrap every element in an identical floating box. Use subtle hairline borders (`border: 1px solid var(--border)`), dividers, background contrast, and airy groupings.
- **Tactile Micro-Interactions**:
  - All interactive buttons must have real `:hover` and `:active` press states (`transform: translateY(1px)` or `active:scale-[0.98]`).
  - Inputs and sliders must feature high-precision focus rings and custom thumb styling.
- **Accessibility & Contrast**:
  - Full WCAG AA contrast in both Light and Dark modes.
  - Zero pale unreadable text on dark backgrounds or vice-versa.
  - Support `prefers-reduced-motion` and `prefers-reduced-transparency`.
