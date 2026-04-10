

# V11 — Pitch Markings, 4-4-2 Fix, Radar Per-Match Lines, Font Lock

## Problems in V10

1. **Pitch field markings missing**: V7 had penalty boxes, goal areas, corner arcs, penalty/center spots. V10 only draws outline + center line + center circle — looks bare.
2. **4-4-2 formation (vs Israel) misaligned**: Kvaratskhelia (x=0.72, y=0.15) and Mikautadze (x=0.72, y=0.85) are in MID group but at forward depth. Need proper 4-4-2 with two distinct banks.
3. **Radar chart lacks per-match lines**: V7 showed 3 separate match lines (Bulgaria, Israel, Lithuania) on the radar. V10 only has a single "Georgia" aggregate vs "Opponents Avg" — loses the match-by-match comparison.

## What will NOT change
- Cover page, tactical summary, stats table (color-coded), squad usage, player detail cards, takeaways — all locked

## Surgical Fixes to `src/scripts/generate_report.py`

### Fix 1: Restore pitch field markings (lines 394-403)
Add to `draw_pitch_page`:
- Left and right **penalty boxes** (proportional: 16.5% of pitch width, 60% of pitch height centered)
- Left and right **goal areas** (6-yard boxes inside penalty areas)
- **Corner arcs** at all 4 corners
- **Penalty spots** and **center spot**
- All drawn with `PITCH_LINE` color, 1pt stroke, no fill

### Fix 2: Fix 4-4-2 coordinates (vs Israel, lines 86-106)
Correct formation:
- **DEF** (x=0.25): Kakabadze y=0.85, Kashia y=0.62, Lochoshvili y=0.38, Dvali y=0.15 — keep as-is
- **MID** (x=0.48): Kvaratskhelia y=0.15, Kochorashvili y=0.38, Kvekveskiri y=0.62, Mikautadze y=0.85 — move all 4 to x=0.48
- **FWD** (x=0.72): Kvilitaia y=0.35, Davitashvili y=0.65 — move both to x=0.72

### Fix 3: Radar chart — add per-match lines (lines 214-217, 487-531)
Replace single aggregate with 3 match-specific data sets:
- `RADAR_BULGARIA = [70, 62, 82, 60, 55, 50]`
- `RADAR_ISRAEL = [73, 68, 75, 67, 62, 58]`
- `RADAR_LITHUANIA = [78, 75, 88, 72, 65, 60]`
- `RADAR_OPP_AVG` stays as baseline reference

Plot 4 lines: Bulgaria (red), Israel (blue), Lithuania (green), Opponents Avg (gray dashed). Add value annotations on data points. Adjust legend for 4 entries.

### Fix 4: Verify other formations
Cross-check Bulgaria (4-3-3) and Lithuania (3-5-2) coordinates are unchanged from current values — no modifications unless misaligned.

## Output
- Update `src/scripts/generate_report.py`
- Generate `Georgia_Match_Report_v11.pdf`
- Visual QA pages 3-5 (pitch markings + positions) and page 6 (radar with 3 match lines)

