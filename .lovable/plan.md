

# Fix Player Cards & Pending Issues — v9

## What's being fixed (ONLY these, nothing else changes)

### 1. Player Card — Top Summary Area (Pages 9-10)
- The average rating circle/badge at the top of each player card overlaps with the header or nearby elements
- **Fix**: Reposition the top summary section (name, position, avg rating) so the rating circle sits cleanly within its allocated space, with proper padding from the card header

### 2. Player Card — Rating Column (Pages 9-10)
- Rating badges in the per-match table are too large and crowd adjacent columns
- **Fix**: Shrink the rating badge width and height (smaller rounded rect) while keeping the color-coding. Center the smaller badge within the Rating column cell

### 3. BFA Logo Green Background (from previous plan)
- Process the uploaded logo (`IMG_6062-2.png`) to remove the green background
- Save as transparent PNG permanently at `public/images/bfa_logo.png`

### 4. Pitch Player Positioning (from previous plan)  
- CBs positioned higher than fullbacks — tactically incorrect
- **Fix**: Correct Y-coordinates so CBs are centered and fullbacks are wider at the same depth. Stagger midfielders to eliminate overlap

### 5. Save Script in Project Repository
- Save the canonical generation script as `src/scripts/generate_report.py`
- All future changes will be surgical edits to this single file — no more rewrites

## What will NOT change
- Cover page, tactical summary, radar chart, stats table (page 7), squad usage (page 8), takeaways page — all locked to current v7/v3 layout

## Output
- `Georgia_Match_Report_v9.pdf` with only the above fixes
- Visual QA on pages 3-5 (pitch) and 9-10 (cards) before delivering

