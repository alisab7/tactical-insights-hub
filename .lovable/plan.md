

# V10 Fixes — Pitch Restore, Stats Color-Coding, Font Upgrade

## What is wrong
1. **Pitch formations** changed from v7 — player positioning regressed
2. **Stats table (Page 7)** lacks the color-coded GEO vs OPP comparison (green = better, red = worse)
3. **Fonts** need to switch from Helvetica to **Inter** (or fallback to Roboto) for professional analytics look

## What will NOT change
- Squad usage page (good)
- Player detail cards (good)
- Cover page, radar chart, takeaways — all locked

## Surgical fixes to `src/scripts/generate_report.py`

### Fix 1: Pitch formations — restore v7 alignment
- The uploaded reference image shows correct positioning: GK left, CBs and FBs at same depth (x=0.25), FBs wider than CBs, midfielders staggered, forwards rightmost
- Current v9 data already has these coordinates but the rendering may differ from v7 — will verify and lock the exact v7 pitch drawing logic (field dimensions, player circle sizes, label positions)
- Ensure the 3-5-2 formation has 3 CBs at same depth with proper vertical spread, wingbacks further forward

### Fix 2: Stats table — add color coding
- Compare GEO vs OPP values per row per match
- Color GEO value **green** when GEO is better (higher possession, shots, pass accuracy, etc.)
- Color GEO value **red** when OPP is better
- For "Fouls" and "Yellow Cards," invert logic (lower is better)
- Keep alternating row backgrounds, just change the text colors

### Fix 3: Font upgrade to Inter
- Download Inter font (Google Fonts, TTF files)
- Register Inter-Regular, Inter-Bold, Inter-Medium with ReportLab's `pdfmetrics`
- Replace all `"Helvetica"` / `"Helvetica-Bold"` references with `"Inter"` / `"Inter-Bold"`
- This gives tabular lining numbers for perfect column alignment in tables

## Output
- Save updated script to `src/scripts/generate_report.py`
- Generate `Georgia_Match_Report_v10.pdf`
- Visual QA on pages 3-5 (pitch), page 7 (color coding), and spot-check font rendering

