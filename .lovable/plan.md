
# Fix Georgia Match Report — Restore V3 Benchmark

## Issues Identified (V6 vs V3 comparison)

### 1. Pitch Diagram Orientation is Wrong
- **V3**: Horizontal pitch (GK left, attack right) — correct football layout
- **V6**: Vertical pitch (GK bottom, attack top) — wrong orientation
- The coordinate mapping formula in V6 (`x = py_pct * 0.85 + 5`, `y = (100 - px_pct) * 0.68`) produces vertical layout
- **Fix**: Restore V3's horizontal mapping where px controls horizontal spread and py controls vertical

### 2. Player Overlap (especially 3-5-2)
- V3 has well-spaced players with staggered positions
- V6 has overlapping markers especially in midfield clusters
- **Fix**: Use V3's staggered positioning coordinates

### 3. Match Dates are Wrong (show 2024, should be 2025/2026)
- Bulgaria: should be `18/11/2025` (not 15/11/2024)
- Israel: should be `26/03/2026` (not 18/11/2024)
- Lithuania: should be `29/03/2026` (not 21/11/2024)
- **Fix**: Update all hardcoded dates to match actual Wyscout file dates

### 4. Stats Page (Page 7) — Misaligned
- V6 has excessive row spacing (19mm per row) causing the trend box to overlap with footer
- GEO|OPP sub-header is cut off
- **Fix**: Use V3's compact row spacing (~12mm) so all 10 stats + trend box fit on one page

### 5. Squad Usage (Page 8) — Missing Status Badge Column
- V3 has proper "REGULAR/ROTATION/BENCH" badges with correct sizing
- V6 has status badges but badge height is 9mm (way too tall), causing visual issues
- **Fix**: Restore V3's badge sizing (height ~5-6mm) and proper column layout

### 6. Player Cards (Page 9) — Missing Columns
- V3 shows all columns: Match, Mins, G, A, Shots, xG, Pass%, Duels, Rating
- V6 is missing Duels and Rating columns (they're cut off the page)
- **Fix**: Restore V3's column x-positions to fit all data within A4 width

### 7. White Background on Radar Chart
- V6 radar chart has a white background, inconsistent with dark theme
- **Fix**: Set radar chart figure + axes to dark theme colors (#0D1117)

## Implementation
- Regenerate the PDF script as `generate_report_v7.py`, using V3 as the exact base
- Apply only the approved additions: V2 cover page, BFA logo on every page, correct dates
- Output as `Georgia_Match_Report_v7.pdf`
- Visual QA every page before delivering
