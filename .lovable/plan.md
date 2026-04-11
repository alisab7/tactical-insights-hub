

# Plan: Dynamic Formations, Substitutions & Shared Layout Engine

## Problem
1. **PitchDiagram.tsx** uses hardcoded x/y bands (DEF=0.25, MID=0.48, FWD=0.72) regardless of formation string
2. **generate_report.py** has the same problem — player positions are manually written per match in the Python data
3. Substitutions from PDFs aren't reliably parsed or displayed
4. "Constant Starter" vs "Rotated" is hardcoded, not derived from uploaded data
5. The two rendering systems (React + Python) don't share a formation layout engine

## Approach: Single Source Formation Map, Two Consumers

Create a **shared formation coordinate map** as a JSON file that both the Python script and the React frontend consume. This avoids maintaining two separate layout engines.

---

## Step 1 — Create shared formation layout map

**New file: `src/data/formation-layouts.json`**

A JSON dictionary mapping formation strings to player coordinate templates:

```text
{
  "4-4-2": {
    "GK": [[0.08, 0.5]],
    "DEF": [[0.25, 0.15], [0.25, 0.38], [0.25, 0.62], [0.25, 0.85]],
    "MID": [[0.48, 0.15], [0.48, 0.38], [0.48, 0.62], [0.48, 0.85]],
    "FWD": [[0.72, 0.35], [0.72, 0.65]]
  },
  "4-3-3": { ... },
  "3-4-3": { ... },
  "3-5-2": { ... },
  "4-2-3-1": { ... },
  "4-1-4-1": { ... },
  "5-3-2": { ... },
  "5-4-1": { ... }
}
```

Each entry maps position groups to an array of [x, y] coordinates. Fallback: if formation not found, distribute players evenly in their group band.

## Step 2 — Update `teamSheetToPlayers` in `pdf-parser.ts`

- Import formation-layouts.json
- Look up the parsed formation string to get coordinate templates
- Assign x/y from the template instead of hardcoded bands
- If player count in a group doesn't match the template (e.g., 3 DEF in a 3-back but template has 4), fall back to even distribution within the band
- Keep substitution linking logic (subOut ↔ subIn minute matching)

## Step 3 — Compute "Constant Starter" vs "Rotated" dynamically

**In `ReportDataContext.tsx` → `setFromParsed()`:**

- After all matches are assembled, cross-reference player names across matches
- A player who starts in **every** selected match = `everPresent: true`
- All others = `everPresent: false` (Rotated)
- Set this flag on each Player object before storing in reportData

## Step 4 — Fix PDF substitution parsing

**In `pdf-parser.ts` → `extractPlayerSections()`:**

- Add support for Wyscout's text-based sub indicators (not just emoji arrows)
- Parse minute numbers that appear after player names as potential sub times
- Use coordinate-based text grouping: read `item.transform` Y-values to group items into rows, making section detection more reliable
- Ensure bench players with `subIn` are correctly linked to starters with matching `subOut`

## Step 5 — Update Python script to use the same layout map

**In `generate_report.py`:**

- Load `formation-layouts.json` at startup
- Replace the hardcoded per-match `"x"` and `"y"` values in `MATCHES` data with a function that looks up coordinates from the JSON map based on the match's formation string
- Add a `get_player_coords(formation, group, index, total)` helper
- Keep the existing pitch rendering code (it already reads `p["x"]` and `p["y"]`)
- This means both Python PDF and React SVG render identical layouts for the same formation

## Step 6 — Update React `PitchDiagram.tsx`

- No major changes needed — it already reads `player.x` and `player.y` from data
- The coordinates will now come from the shared map via `teamSheetToPlayers`
- Verify substitution indicators render correctly with the new data

## Step 7 — End-to-end verification

- Upload Poland Excel + 3 PDFs → confirm 3-4-3, 4-3-3 etc. render correctly on pitch
- Verify substitution arrows appear with correct minute and replacement name
- Verify "Constant Starter" gold rings only appear for players starting all selected matches
- Run Python script to confirm it produces matching layouts from the same JSON

---

## Files changed

| File | Change |
|------|--------|
| `src/data/formation-layouts.json` | **New** — shared coordinate map |
| `src/lib/pdf-parser.ts` | Use layout map for coordinates; improve sub parsing |
| `src/context/ReportDataContext.tsx` | Compute everPresent dynamically |
| `src/scripts/generate_report.py` | Load JSON map; replace hardcoded coords |
| `src/components/report/PitchDiagram.tsx` | Minor — no structural change |

## What stays locked

Cover page, radar chart, stats table, squad usage table, player cards, fonts, colors, pitch markings.

