

# V11.1 — Consolidated Pending Fixes

Three changes remain from the approved discussions that haven't been implemented yet.

## Changes

### 1. Substitution Visual Indicators (lines 480-486)
Replace the current plain red text annotation with a proper visual system:
- Draw a small **red filled downward triangle** (arrow) next to the player circle at `(player_x + radius + 2mm, player_y)`
- Render the **minute** in **gold** (`GOLD`) color, e.g. "68'"
- Render the **replacement name** in **white** (`TEXT_WHITE`), e.g. "→ Altunashvili"
- Add a **third legend entry** on the pitch with the red arrow icon + "Substitution" label

### 2. Rename "Ever-present" to "Constant Starter" (line 495)
Change the legend label text from `"Ever-present"` to `"Constant Starter"` on all pitch pages.

### 3. Regenerate and QA
- Overwrite `Georgia_Match_Report_v11.pdf`
- Visual QA pages 3-5 for sub arrows, colors, and legend text

## Files touched
- `src/scripts/generate_report.py` — sub rendering block (lines 480-486), legend block (lines 488-499)

## What stays locked
Everything else: pitch markings, formations, radar chart, stats table, squad usage, player cards, cover, takeaways, fonts.

