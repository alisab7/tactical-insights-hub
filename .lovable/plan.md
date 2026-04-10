
# Surgical Fix on V7 — Page 7 & Player Cards ONLY

## Problem
The v8 script rewrote the entire report instead of making targeted fixes to v7. This broke the layout. The user rightfully demands consistency.

## Approach: Lock V7, Fix Only 2 Things

### Step 1: Reconstruct the V7 script exactly
- Since `/tmp` scripts don't persist, reconstruct `generate_report_v7.py` by reading the v7 PDF structure and the chat history where v7 was generated
- This becomes the **locked base** — saved permanently for app deployment

### Step 2: Fix Page 7 (Stats Table) — ONLY alignment
- Adjust the x-positions of GEO|OPP sub-headers so they sit centered under each match column
- Center-align all stat values within their columns
- **Change nothing else on this page** — same row spacing (12mm), same colors, same trend box

### Step 3: Fix Pages 9-10 (Player Cards) — ONLY rating overlap
- Widen the spacing between the Duels and Rating columns by ~5mm
- Shrink rating badge width slightly so it doesn't bleed into adjacent cells
- **Change nothing else** — same card layout, same colors, same data, same fonts

### Step 4: Save & Generate
- Save the fixed script as the permanent reference (`generate_report_v7_final.py`)
- Generate `Georgia_Match_Report_v8.pdf`
- Visual QA ONLY pages 7, 9, 10 — confirm other pages are untouched

## Deployment Consistency Guarantee
- This locked script becomes the canonical reference for the web app
- Future app deployment will use this exact script — no ad-hoc changes
- Any future modifications will be additive (new pages/features) not layout rewrites
