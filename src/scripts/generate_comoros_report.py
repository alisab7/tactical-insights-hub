#!/usr/bin/env python3
"""Comoros National Team - Match Analysis Report Generator (v1)
Same format as Georgia v11. Saved in project for future edits."""

import os, math, json
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor, white, black, Color
from reportlab.pdfgen import canvas
from reportlab.lib.enums import TA_CENTER, TA_LEFT
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
from io import BytesIO
from PIL import Image as PILImage

# ===== REGISTER INTER FONTS =====
FONT_DIR = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'fonts')
if not os.path.exists(os.path.join(FONT_DIR, 'Inter-Regular.ttf')):
    FONT_DIR = '/dev-server/public/fonts'

pdfmetrics.registerFont(TTFont('Inter', os.path.join(FONT_DIR, 'Inter-Regular.ttf')))
pdfmetrics.registerFont(TTFont('Inter-Bold', os.path.join(FONT_DIR, 'Inter-Bold.ttf')))
pdfmetrics.registerFont(TTFont('Inter-Medium', os.path.join(FONT_DIR, 'Inter-Medium.ttf')))

FONT = "Inter"
FONT_BOLD = "Inter-Bold"
FONT_MEDIUM = "Inter-Medium"

W, H = A4
BG = HexColor("#0D1117")
CARD_BG = HexColor("#161B22")
HEADER_BG = HexColor("#1B5E20")       # Green for Comoros
ACCENT = HexColor("#4CAF50")           # Green accent
GOLD = HexColor("#FFD700")
TEXT_WHITE = white
TEXT_GRAY = HexColor("#8B949E")
PITCH_GREEN = HexColor("#1B5E20")
PITCH_LINE = HexColor("#2E7D32")
RED_ACCENT = HexColor("#E53935")       # For losses/goals against

LOGO_PATH = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'images', 'bfa_logo.png')
if not os.path.exists(LOGO_PATH):
    LOGO_PATH = '/dev-server/public/images/bfa_logo.png'

# ===== FORMATION LAYOUT MAP =====
FORMATION_LAYOUTS_PATH = os.path.join(os.path.dirname(__file__), '..', 'data', 'formation-layouts.json')
if not os.path.exists(FORMATION_LAYOUTS_PATH):
    FORMATION_LAYOUTS_PATH = '/dev-server/src/data/formation-layouts.json'

with open(FORMATION_LAYOUTS_PATH, 'r') as _f:
    FORMATION_LAYOUTS = json.load(_f)


def get_player_coords(formation, group, index, total):
    layout = FORMATION_LAYOUTS.get(formation)
    if layout and group in layout:
        coords = layout[group]
        if index < len(coords):
            return coords[index][0], coords[index][1]
        band_x = coords[0][0] if coords else 0.5
        spacing = 0.7 / (total - 1) if total > 1 else 0
        return band_x, (0.15 + index * spacing) if total > 1 else 0.5
    band_x_map = {"GK": 0.08, "DEF": 0.25, "MID": 0.48, "FWD": 0.72}
    band_x = band_x_map.get(group, 0.5)
    spacing = 0.7 / (total - 1) if total > 1 else 0
    return band_x, (0.15 + index * spacing) if total > 1 else 0.5


def apply_formation_coords(match_data):
    formation = match_data.get("formation", "4-4-2")
    for group_key in ["GK", "DEF", "MID", "FWD"]:
        players = match_data["players"].get(group_key, [])
        total = len(players)
        for i, p in enumerate(players):
            x, y = get_player_coords(formation, group_key, i, total)
            p["x"] = x
            p["y"] = y


# ===== MATCH DATA (4 matches) =====
MATCHES = [
    {
        "opponent": "Morocco", "date": "21/12/2025",
        "competition": "CAF Africa Cup of Nations 2025",
        "score": "0-2", "result": "Loss", "formation": "5-4-1",
        "goals_for": "None", "goals_against": "Morocco scored twice",
        "yellows": "Y. Kari 36'",
        "players": {
            "GK": [{"name": "Y. Pandor", "num": 16, "ever_present": False}],
            "DEF": [
                {"name": "B. Youssouf", "num": 15, "ever_present": False,
                 "sub_out": 67, "sub_by": "S. Bakari"},
                {"name": "K. Toibibou", "num": 4, "ever_present": True,
                 "sub_out": 79, "sub_by": "K. M'Dahoma"},
                {"name": "A. Soilihi", "num": 5, "ever_present": False},
                {"name": "Y. Kari", "num": 8, "ever_present": False,
                 "sub_out": 67, "sub_by": "Akim Abdallah"},
                {"name": "I. Boura", "num": 2, "ever_present": False},
            ],
            "MID": [
                {"name": "Z. Youssouf", "num": 28, "ever_present": False,
                 "sub_out": 79, "sub_by": "Y. Bourhane"},
                {"name": "Iyad Mohamed", "num": 6, "ever_present": False},
                {"name": "Y. M'Changama", "num": 10, "ever_present": False,
                 "sub_out": 83, "sub_by": "M. Maolida"},
                {"name": "F. Selemani", "num": 7, "ever_present": False},
            ],
            "FWD": [
                {"name": "R. Saïd", "num": 11, "ever_present": False},
            ],
        }
    },
    {
        "opponent": "Zambia", "date": "26/12/2025",
        "competition": "CAF Africa Cup of Nations 2025",
        "score": "0-0", "result": "Draw", "formation": "3-4-1-2",
        "goals_for": "None", "goals_against": "Clean Sheet",
        "yellows": "None",
        "players": {
            "GK": [{"name": "Y. Pandor", "num": 16, "ever_present": False}],
            "DEF": [
                {"name": "K. Toibibou", "num": 4, "ever_present": True},
                {"name": "A. Soilihi", "num": 5, "ever_present": False},
                {"name": "Akim Abdallah", "num": 3, "ever_present": False,
                 "sub_out": 58, "sub_by": "R. Lutin"},
            ],
            "MID": [
                {"name": "I. Boura", "num": 2, "ever_present": False,
                 "sub_out": 77, "sub_by": "R. Vita"},
                {"name": "S. Bakari", "num": 22, "ever_present": False,
                 "sub_out": 58, "sub_by": "Y. Kari"},
                {"name": "Y. Bourhane", "num": 18, "ever_present": False,
                 "sub_out": 62, "sub_by": "Iyad Mohamed"},
                {"name": "Z. Youssouf", "num": 28, "ever_present": False},
            ],
            "FWD": [
                {"name": "Y. M'Changama", "num": 10, "ever_present": False},
                {"name": "M. Maolida", "num": 17, "ever_present": False,
                 "sub_out": 77, "sub_by": "F. Selemani"},
                {"name": "R. Saïd", "num": 11, "ever_present": False},
            ],
        }
    },
    {
        "opponent": "Mali", "date": "29/12/2025",
        "competition": "CAF Africa Cup of Nations 2025",
        "score": "0-0", "result": "Draw", "formation": "5-3-2",
        "goals_for": "None", "goals_against": "Clean Sheet",
        "yellows": "K. Toibibou 34'",
        "players": {
            "GK": [{"name": "Y. Pandor", "num": 16, "ever_present": False}],
            "DEF": [
                {"name": "B. Youssouf", "num": 15, "ever_present": False,
                 "sub_out": 84, "sub_by": "S. Bakari"},
                {"name": "K. Toibibou", "num": 4, "ever_present": True},
                {"name": "A. Soilihi", "num": 5, "ever_present": False,
                 "sub_out": 58, "sub_by": "I. Boura"},
                {"name": "Y. Kari", "num": 8, "ever_present": False},
                {"name": "Akim Abdallah", "num": 3, "ever_present": False},
            ],
            "MID": [
                {"name": "Y. Bourhane", "num": 18, "ever_present": False,
                 "sub_out": 72, "sub_by": "Y. M'Changama"},
                {"name": "Z. Youssouf", "num": 28, "ever_present": False,
                 "sub_out": 72, "sub_by": "Iyad Mohamed"},
                {"name": "F. Selemani", "num": 7, "ever_present": False},
            ],
            "FWD": [
                {"name": "M. Maolida", "num": 17, "ever_present": False,
                 "sub_out": 58, "sub_by": "B. El Fardou"},
                {"name": "R. Saïd", "num": 11, "ever_present": False},
            ],
        }
    },
    {
        "opponent": "Kazakhstan", "date": "31/03/2026",
        "competition": "Friendly",
        "score": "0-1", "result": "Loss", "formation": "4-1-4-1",
        "goals_for": "None", "goals_against": "Kazakhstan 1",
        "yellows": "None",
        "players": {
            "GK": [{"name": "N. Said Mchindra", "num": 1, "ever_present": False}],
            "DEF": [
                {"name": "Y. Said", "num": 18, "ever_present": False},
                {"name": "K. Toibibou", "num": 4, "ever_present": True},
                {"name": "Y. Kari", "num": 8, "ever_present": False},
                {"name": "Akim Abdallah", "num": 3, "ever_present": False},
            ],
            "MID": [
                {"name": "Iyad Mohamed", "num": 6, "ever_present": False},
                {"name": "H. Zakouani", "num": 7, "ever_present": False,
                 "sub_out": 65, "sub_by": "Z. Amir"},
                {"name": "R. Mroivili", "num": 26, "ever_present": False},
                {"name": "Y. Saindou", "num": 12, "ever_present": False,
                 "sub_out": 81, "sub_by": "K. Mohamed"},
                {"name": "F. Mattoir", "num": 24, "ever_present": False,
                 "sub_out": 81, "sub_by": "A. Djae"},
            ],
            "FWD": [
                {"name": "A. Ali", "num": 9, "ever_present": False},
            ],
        }
    },
]

# Apply formation coordinates
for m in MATCHES:
    apply_formation_coords(m)

# ===== STATS DATA (Page 8) — 4 matches, paired COM | OPP =====
STATS_TABLE = [
    ("Possession %",    ["31%", "69%", "50%", "50%", "32%", "68%", "53%", "47%"]),
    ("Total Shots",     ["4", "11", "8", "8", "6", "14", "10", "13"]),
    ("Shots on Target", ["2", "7", "0", "0", "1", "3", "2", "4"]),
    ("Pass Accuracy",   ["80%", "89%", "85%", "84%", "74%", "90%", "85%", "85%"]),
    ("Corners",         ["0", "5", "2", "6", "5", "2", "11", "6"]),
    ("Fouls",           ["20", "19", "13", "15", "22", "8", "9", "17"]),
    ("Yellow Cards",    ["1", "3", "0", "2", "3", "1", "0", "3"]),
    ("xG",              ["0.34", "2.25", "0.98", "0.38", "0.72", "0.91", "0.67", "2.85"]),
    ("Duels Won",       ["92", "65", "95", "93", "70", "84", "89", "101"]),
    ("Aerial Duels Won",["19", "7", "14", "9", "9", "16", "8", "15"]),
]

# ===== SQUAD USAGE (Page 9) — 4 matches =====
SQUAD_USAGE = [
    ("Y. Pandor",       "GK",  24, [90, 90, 90, 0],   "Regular"),
    ("N. Said Mchindra","GK",  20, [0, 0, 0, 90],     "Bench"),
    ("K. Toibibou",     "CB",  21, [79, 90, 90, 90],   "Regular"),
    ("A. Soilihi",      "CB",  29, [90, 90, 58, 0],    "Regular"),
    ("Y. Kari",         "CB",  25, [67, 0, 90, 90],    "Rotation"),
    ("B. Youssouf",     "CB",  31, [67, 0, 84, 0],     "Rotation"),
    ("Akim Abdallah",   "CB",  28, [0, 58, 90, 90],    "Rotation"),
    ("I. Boura",        "WB",  25, [90, 77, 0, 0],     "Rotation"),
    ("S. Bakari",       "WB",  31, [23, 58, 6, 0],     "Bench"),
    ("Z. Youssouf",     "CM",  26, [79, 90, 72, 0],    "Regular"),
    ("Y. Bourhane",     "CM",  27, [0, 62, 72, 0],     "Rotation"),
    ("Iyad Mohamed",    "CM",  24, [90, 0, 0, 90],     "Rotation"),
    ("Y. M'Changama",   "AM",  35, [83, 90, 0, 0],     "Rotation"),
    ("R. Mroivili",     "CM",  26, [0, 0, 0, 90],      "Bench"),
    ("Y. Saindou",      "CM",  24, [0, 0, 0, 81],      "Bench"),
    ("F. Selemani",     "ATT", 32, [90, 0, 90, 0],     "Rotation"),
    ("R. Saïd",         "ATT", 25, [90, 90, 90, 0],    "Regular"),
    ("M. Maolida",      "ATT", 26, [0, 77, 58, 0],     "Rotation"),
    ("A. Ali",          "ATT", 19, [0, 0, 0, 90],      "Bench"),
    ("H. Zakouani",     "ATT", 27, [0, 0, 0, 65],      "Bench"),
    ("F. Mattoir",      "ATT", 26, [0, 0, 0, 81],      "Bench"),
]

# ===== PLAYER CARD DATA =====
PLAYER_CARDS = [
    {
        "name": "K. Toibibou", "position": "CB", "age": 21,
        "matches": [
            {"opp": "vs Morocco", "mins": 79, "g": 0, "a": 0, "shots": "0/0", "xg": 0.0, "pass_pct": "78%", "duels": "8/12", "rating": 6.4},
            {"opp": "vs Zambia", "mins": 90, "g": 0, "a": 0, "shots": "0/0", "xg": 0.0, "pass_pct": "85%", "duels": "7/10", "rating": 6.8},
            {"opp": "vs Mali", "mins": 90, "g": 0, "a": 0, "shots": "0/0", "xg": 0.0, "pass_pct": "72%", "duels": "9/14", "rating": 6.6},
            {"opp": "vs Kazakhstan", "mins": 90, "g": 0, "a": 0, "shots": "0/0", "xg": 0.0, "pass_pct": "84%", "duels": "6/9", "rating": 6.5},
        ],
        "avg_rating": 6.6, "trend": "+0.1"
    },
    {
        "name": "R. Saïd", "position": "ATT", "age": 25,
        "matches": [
            {"opp": "vs Morocco", "mins": 90, "g": 0, "a": 0, "shots": "1/0", "xg": 0.08, "pass_pct": "75%", "duels": "4/8", "rating": 6.2},
            {"opp": "vs Zambia", "mins": 90, "g": 0, "a": 0, "shots": "2/0", "xg": 0.25, "pass_pct": "80%", "duels": "5/9", "rating": 6.5},
            {"opp": "vs Mali", "mins": 90, "g": 0, "a": 0, "shots": "1/0", "xg": 0.12, "pass_pct": "70%", "duels": "3/7", "rating": 6.3},
            {"opp": "vs Kazakhstan", "mins": None, "g": None, "a": None, "shots": None, "xg": None, "pass_pct": None, "duels": None, "rating": None, "note": "Not in squad"},
        ],
        "avg_rating": 6.3, "trend": "+0.1"
    },
    {
        "name": "Y. Pandor", "position": "GK", "age": 24, "is_gk": True,
        "matches": [
            {"opp": "vs Morocco", "mins": 90, "saves": 5, "ga": 2, "xga": 2.25, "pass_pct": "72%"},
            {"opp": "vs Zambia", "mins": 90, "saves": 0, "ga": 0, "xga": 0.38, "pass_pct": "82%"},
            {"opp": "vs Mali", "mins": 90, "saves": 2, "ga": 0, "xga": 0.91, "pass_pct": "68%"},
            {"opp": "vs Kazakhstan", "mins": None, "saves": None, "ga": None, "xga": None, "pass_pct": None, "note": "Not in squad"},
        ],
        "avg_rating": 6.7, "trend": "+0.5"
    },
    {
        "name": "Z. Youssouf", "position": "CM", "age": 26,
        "matches": [
            {"opp": "vs Morocco", "mins": 79, "g": 0, "a": 0, "shots": "0/0", "xg": 0.0, "pass_pct": "82%", "duels": "5/8", "rating": 6.3},
            {"opp": "vs Zambia", "mins": 90, "g": 0, "a": 0, "shots": "1/0", "xg": 0.05, "pass_pct": "88%", "duels": "6/9", "rating": 6.7},
            {"opp": "vs Mali", "mins": 72, "g": 0, "a": 0, "shots": "0/0", "xg": 0.0, "pass_pct": "75%", "duels": "4/7", "rating": 6.4},
            {"opp": "vs Kazakhstan", "mins": None, "g": None, "a": None, "shots": None, "xg": None, "pass_pct": None, "duels": None, "rating": None, "note": "Not in squad"},
        ],
        "avg_rating": 6.5, "trend": "+0.1"
    },
]

# ===== RADAR DATA =====
RADAR_CATEGORIES = ["Attacking", "Defending", "Passing", "Pressing", "Set Pieces", "Aerial"]
RADAR_MOROCCO =     [18, 72, 55, 40, 20, 73]
RADAR_ZAMBIA =      [42, 68, 65, 55, 35, 58]
RADAR_MALI =        [30, 62, 50, 45, 40, 36]
RADAR_KAZAKHSTAN =  [38, 55, 62, 50, 55, 33]
RADAR_OPP_AVG =     [65, 58, 75, 62, 48, 52]

# ===== AI TEXT =====
TACTICAL_SUMMARY = [
    "Comoros deployed a defensively oriented approach across all four matches, using 5-4-1, 3-4-1-2, 5-3-2, and 4-1-4-1 formations — always prioritizing a compact defensive block.",
    "The team failed to score in any of the four matches (0 goals in 360+ minutes), indicating a severe lack of attacking quality and creativity in the final third.",
    "Defensive organization was the team's strength, conceding only 3 goals across 4 matches — 2 against Morocco and 1 against Kazakhstan. Two clean sheets against Zambia and Mali show resilience.",
    "Possession varied dramatically: 31% against Morocco, 50% against Zambia, 32% against Mali, and 53% against Kazakhstan — suggesting Comoros can control tempo against lower-ranked opposition but struggles against quality.",
    "A coaching change occurred between the AFCON campaign (S. Cusin) and the March friendly (H. Velud), bringing a shift from 5-back systems to a 4-1-4-1 with more attacking intent.",
    "K. Toibibou was the only ever-present starter across all 4 matches, providing defensive consistency. Heavy squad rotation, especially in attack, limited cohesion.",
]

KEY_TAKEAWAYS = [
    "Comoros' inability to score (0 goals in 4 matches, combined xG of 2.71) is the critical issue — no tactical system can compensate for this finishing deficit.",
    "The 3-4-1-2 against Zambia produced the best balance: 50% possession, 0.98 xG, clean sheet. This formation merits further development.",
    "Aerial duels were a strength against Morocco (19-7 won) but collapsed against Kazakhstan (8-15). Consistency in set-piece defending is needed.",
    "K. Toibibou (age 21) is the most reliable defender — starting all 4 matches. Building the backline around him long-term is recommended.",
    "The coaching transition from Cusin to Velud brought new faces (N. Said Mchindra, H. Zakouani, A. Ali) — early integration phase explains the Kazakhstan loss.",
    "Recommendation: Stabilize the starting XI to build attacking chemistry. The 3-4-1-2 or 5-3-2 systems offer the best defensive platform while allowing wing-back overlaps.",
]


# ===== DRAWING FUNCTIONS (identical to Georgia v11) =====

def rating_color(r):
    if r is None: return TEXT_GRAY
    if r >= 8.0: return HexColor("#4CAF50")
    if r >= 7.0: return HexColor("#8BC34A")
    if r >= 6.5: return HexColor("#FFC107")
    if r >= 6.0: return HexColor("#FF9800")
    return HexColor("#F44336")


class ReportCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        self._page_number = 0

    def showPage(self):
        self._page_number += 1
        if self._page_number > 1:
            self._draw_footer()
        super().showPage()

    def _draw_footer(self):
        self.saveState()
        try:
            self.drawImage(LOGO_PATH, 15*mm, 8*mm, width=8*mm, height=8*mm,
                          preserveAspectRatio=True, mask='auto')
        except:
            pass
        self.setFont(FONT, 7)
        self.setFillColor(TEXT_GRAY)
        self.drawString(26*mm, 10*mm, "Comoros National Team — Match Analysis Report")
        self.drawRightString(W - 15*mm, 10*mm, f"Page {self._page_number}")
        self.restoreState()


def draw_header(c, title, subtitle=""):
    c.setFillColor(HEADER_BG)
    c.rect(0, H - 28*mm, W, 28*mm, fill=1, stroke=0)
    c.setFillColor(TEXT_WHITE)
    c.setFont(FONT_BOLD, 16)
    c.drawString(15*mm, H - 18*mm, title.upper())
    if subtitle:
        c.setFont(FONT, 9)
        c.setFillColor(HexColor("#A5D6A7"))
        c.drawString(15*mm, H - 24*mm, subtitle)
    try:
        c.drawImage(LOGO_PATH, W - 30*mm, H - 25*mm, width=18*mm, height=18*mm,
                   preserveAspectRatio=True, mask='auto')
    except:
        pass


def draw_cover(c):
    c.setFillColor(BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    c.setFillColor(HEADER_BG)
    c.rect(0, H - 80*mm, W, 80*mm, fill=1, stroke=0)

    try:
        c.drawImage(LOGO_PATH, W/2 - 20*mm, H - 70*mm, width=40*mm, height=40*mm,
                   preserveAspectRatio=True, mask='auto')
    except:
        pass

    c.setFillColor(TEXT_WHITE)
    c.setFont(FONT_BOLD, 28)
    c.drawCentredString(W/2, H - 100*mm, "COMOROS")
    c.setFont(FONT_BOLD, 18)
    c.drawCentredString(W/2, H - 112*mm, "MATCH ANALYSIS REPORT")

    c.setFont(FONT, 11)
    c.setFillColor(TEXT_GRAY)
    c.drawCentredString(W/2, H - 128*mm, "CAF Africa Cup of Nations 2025 & Friendly")
    c.drawCentredString(W/2, H - 138*mm, "December 2025 — March 2026")

    y = H - 165*mm
    c.setFont(FONT_BOLD, 10)
    for m in MATCHES:
        result_color = HexColor("#4CAF50") if m["result"] == "Win" else (HexColor("#FFC107") if m["result"] == "Draw" else HexColor("#F44336"))
        c.setFillColor(TEXT_WHITE)
        c.drawCentredString(W/2 - 20*mm, y, f"vs {m['opponent']}")
        c.setFont(FONT, 9)
        c.setFillColor(TEXT_GRAY)
        c.drawCentredString(W/2 - 20*mm, y - 5*mm, f"{m['date']} | {m['formation']}")
        c.setFillColor(result_color)
        c.setFont(FONT_BOLD, 12)
        c.drawString(W/2 + 30*mm, y - 2*mm, f"{m['score']} ({m['result']})")
        y -= 18*mm
        c.setFont(FONT_BOLD, 10)

    c.setFont(FONT, 8)
    c.setFillColor(TEXT_GRAY)
    c.drawCentredString(W/2, 20*mm, "Prepared for coaching staff | Confidential")
    c.showPage()


def draw_tactical_summary(c):
    c.setFillColor(BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    draw_header(c, "AI Tactical Summary", "Automated analysis across 4 matches")

    y = H - 50*mm
    for i, line in enumerate(TACTICAL_SUMMARY):
        c.setFillColor(ACCENT)
        c.setFont(FONT_BOLD, 10)
        c.drawString(20*mm, y, f"{i+1}.")
        c.setFillColor(TEXT_WHITE)
        c.setFont(FONT, 10)
        words = line.split()
        current_line = ""
        line_y = y
        for word in words:
            test = current_line + " " + word if current_line else word
            if c.stringWidth(test, FONT, 10) < W - 50*mm:
                current_line = test
            else:
                c.drawString(28*mm, line_y, current_line)
                line_y -= 5*mm
                current_line = word
        if current_line:
            c.drawString(28*mm, line_y, current_line)
        y = line_y - 12*mm
    c.showPage()


def draw_pitch_page(c, match):
    c.setFillColor(BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    draw_header(c, f"FORMATION: vs {match['opponent'].upper()}",
                f"{match['formation']} | {match['date']} | {match['competition']}")

    result_text = f"vs {match['opponent']} {match['score']} ({match['result']})"
    c.setFont(FONT_BOLD, 14)
    c.setFillColor(ACCENT)
    c.drawCentredString(W/2, H - 38*mm, result_text)

    px, py = 15*mm, 70*mm
    pw, ph = W - 30*mm, H - 120*mm

    c.setFillColor(PITCH_GREEN)
    c.rect(px, py, pw, ph, fill=1, stroke=0)
    c.setStrokeColor(PITCH_LINE)
    c.setLineWidth(1)
    c.rect(px, py, pw, ph, fill=0, stroke=1)
    c.line(px + pw/2, py, px + pw/2, py + ph)
    c.circle(px + pw/2, py + ph/2, 15*mm, fill=0, stroke=1)
    c.setFillColor(PITCH_LINE)
    c.circle(px + pw/2, py + ph/2, 1.2*mm, fill=1, stroke=0)
    c.setStrokeColor(PITCH_LINE)
    c.setLineWidth(1)
    pen_w = pw * 0.165
    pen_h = ph * 0.60
    pen_y = py + (ph - pen_h) / 2
    c.rect(px, pen_y, pen_w, pen_h, fill=0, stroke=1)
    c.rect(px + pw - pen_w, pen_y, pen_w, pen_h, fill=0, stroke=1)
    goal_w = pw * 0.055
    goal_h = ph * 0.32
    goal_y = py + (ph - goal_h) / 2
    c.rect(px, goal_y, goal_w, goal_h, fill=0, stroke=1)
    c.rect(px + pw - goal_w, goal_y, goal_w, goal_h, fill=0, stroke=1)
    pen_spot_dist = pw * 0.105
    c.setFillColor(PITCH_LINE)
    c.circle(px + pen_spot_dist, py + ph/2, 1*mm, fill=1, stroke=0)
    c.circle(px + pw - pen_spot_dist, py + ph/2, 1*mm, fill=1, stroke=0)
    c.setStrokeColor(PITCH_LINE)
    corner_r = 3*mm
    c.arc(px - corner_r, py - corner_r, px + corner_r, py + corner_r, 0, 90)
    c.arc(px - corner_r, py + ph - corner_r, px + corner_r, py + ph + corner_r, 270, 90)
    c.arc(px + pw - corner_r, py - corner_r, px + pw + corner_r, py + corner_r, 90, 90)
    c.arc(px + pw - corner_r, py + ph - corner_r, px + pw + corner_r, py + ph + corner_r, 180, 90)

    all_players = []
    for group in match["players"].values():
        all_players.extend(group)

    for p in all_players:
        if "sub_in" in p and "x" not in p:
            continue
        player_x = px + p["x"] * pw
        player_y = py + (1 - p["y"]) * ph

        radius = 6*mm
        if p.get("ever_present"):
            c.setStrokeColor(GOLD)
            c.setLineWidth(2)
            c.circle(player_x, player_y, radius + 1.5*mm, fill=0, stroke=1)
        else:
            c.setStrokeColor(ACCENT)
            c.setLineWidth(1.5)

        c.setFillColor(HexColor("#1a1a2e"))
        c.circle(player_x, player_y, radius, fill=1, stroke=1)

        c.setFillColor(TEXT_WHITE)
        c.setFont(FONT_BOLD, 11)
        num_str = str(p["num"]) if p.get("num") else "?"
        c.drawCentredString(player_x, player_y - 2*mm, num_str)

        c.setFont(FONT, 7)
        c.setFillColor(TEXT_WHITE)
        c.drawCentredString(player_x, player_y - radius - 4*mm, p["name"])

        if p.get("sub_out"):
            tri_x = player_x + radius + 4*mm
            tri_y = player_y + 2*mm
            tri_size = 3.5*mm
            p_path = c.beginPath()
            p_path.moveTo(tri_x - tri_size/2, tri_y + tri_size)
            p_path.lineTo(tri_x + tri_size/2, tri_y + tri_size)
            p_path.lineTo(tri_x, tri_y)
            p_path.close()
            c.setFillColor(RED_ACCENT)
            c.setStrokeColor(RED_ACCENT)
            c.drawPath(p_path, fill=1, stroke=0)
            c.setFont(FONT_BOLD, 7)
            c.setFillColor(GOLD)
            c.drawString(tri_x + tri_size + 1*mm, tri_y + tri_size - 1*mm,
                        f"{p['sub_out']}'")
            c.setFont(FONT, 6)
            c.setFillColor(TEXT_WHITE)
            c.drawString(tri_x + tri_size + 1*mm, tri_y + tri_size - 4.5*mm,
                        f"→ {p.get('sub_by', '')}")

    # Legend
    legend_x = px + pw - 35*mm
    legend_y = py + 12*mm
    c.setFillColor(GOLD)
    c.circle(legend_x, legend_y, 2*mm, fill=1, stroke=0)
    c.setFont(FONT, 7)
    c.setFillColor(TEXT_WHITE)
    c.drawString(legend_x + 5*mm, legend_y - 1.5*mm, "Constant Starter")
    c.setFillColor(ACCENT)
    c.circle(legend_x, legend_y - 7*mm, 2*mm, fill=1, stroke=0)
    c.setFillColor(TEXT_WHITE)
    c.drawString(legend_x + 5*mm, legend_y - 8.5*mm, "Rotated")
    sub_leg_y = legend_y - 14*mm
    tri_leg_x = legend_x
    tri_leg_size = 2.5*mm
    sp = c.beginPath()
    sp.moveTo(tri_leg_x - tri_leg_size/2, sub_leg_y + tri_leg_size)
    sp.lineTo(tri_leg_x + tri_leg_size/2, sub_leg_y + tri_leg_size)
    sp.lineTo(tri_leg_x, sub_leg_y)
    sp.close()
    c.setFillColor(RED_ACCENT)
    c.drawPath(sp, fill=1, stroke=0)
    c.setFillColor(TEXT_WHITE)
    c.drawString(legend_x + 5*mm, sub_leg_y - 0.5*mm, "Substitution")

    c.setFont(FONT, 10)
    c.setFillColor(TEXT_WHITE)
    c.drawCentredString(W/2, py - 8*mm, f"{match['formation']} | {match['date']}")

    events_y = py - 18*mm
    GREEN_C = HexColor("#4CAF50")
    event_items = [
        ("GOALS FOR:", match["goals_for"], GREEN_C),
        ("GOALS AGAINST:", match["goals_against"], RED_ACCENT),
        ("YELLOW CARDS:", match["yellows"], HexColor("#FFC107")),
    ]
    for label, value, color in event_items:
        c.setFillColor(CARD_BG)
        c.roundRect(15*mm, events_y - 4*mm, W - 30*mm, 10*mm, 2*mm, fill=1, stroke=0)
        c.setFont(FONT_BOLD, 8)
        c.setFillColor(color)
        c.drawString(20*mm, events_y, label)
        c.setFont(FONT, 8)
        c.setFillColor(TEXT_WHITE)
        c.drawString(55*mm, events_y, value)
        events_y -= 14*mm

    c.showPage()


def draw_radar_chart(c):
    c.setFillColor(BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    draw_header(c, "Performance Radar", "Per-Match Comparison vs Opponents Average")

    fig, ax = plt.subplots(figsize=(7, 7), subplot_kw=dict(polar=True))
    fig.patch.set_facecolor('#0D1117')
    ax.set_facecolor('#0D1117')

    N = len(RADAR_CATEGORIES)
    angles = [n / float(N) * 2 * math.pi for n in range(N)]
    angles += angles[:1]

    match_data = [
        ("vs Morocco",    RADAR_MOROCCO,    '#F44336', 'o', '-'),
        ("vs Zambia",     RADAR_ZAMBIA,     '#2196F3', 's', '-'),
        ("vs Mali",       RADAR_MALI,       '#FFC107', '^', '-'),
        ("vs Kazakhstan", RADAR_KAZAKHSTAN, '#9C27B0', 'D', '-'),
        ("Opponents Avg", RADAR_OPP_AVG,    '#8B949E', 'x', '--'),
    ]

    for label, data, color, marker, ls in match_data:
        vals = data + [data[0]]
        ax.plot(angles, vals, marker=marker, linestyle=ls, linewidth=2, color=color, label=label, markersize=5)
        if label != "Opponents Avg":
            ax.fill(angles, vals, alpha=0.06, color=color)
            for angle, val in zip(angles[:-1], data):
                ax.annotate(str(val), xy=(angle, val), fontsize=6, color=color,
                           ha='center', va='bottom', fontweight='bold',
                           xytext=(0, 5), textcoords='offset points')

    ax.set_xticks(angles[:-1])
    ax.set_xticklabels(RADAR_CATEGORIES, color='white', fontsize=10, fontweight='bold')
    ax.set_ylim(0, 100)
    ax.set_yticks([20, 40, 60, 80])
    ax.set_yticklabels(['20', '40', '60', '80'], color='#8B949E', fontsize=7)
    ax.spines['polar'].set_color('#30363D')
    ax.grid(color='#30363D', alpha=0.5)
    ax.tick_params(colors='#8B949E')
    ax.legend(loc='upper right', bbox_to_anchor=(1.4, 1.15), fontsize=8,
             facecolor='#161B22', edgecolor='#30363D', labelcolor='white')

    buf = BytesIO()
    fig.savefig(buf, format='png', dpi=150, bbox_inches='tight',
                facecolor='#0D1117', edgecolor='none')
    plt.close(fig)
    buf.seek(0)

    from reportlab.lib.utils import ImageReader
    img = ImageReader(buf)
    c.drawImage(img, 25*mm, H - 225*mm, width=160*mm, height=160*mm,
               preserveAspectRatio=True, mask='auto')
    c.showPage()


def draw_stats_table(c):
    """Stats table — 4 match columns"""
    c.setFillColor(BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    draw_header(c, "Match Statistics Comparison", "Key Performance Indicators across 4 matches")

    # 4 match columns need tighter spacing
    kpi_x = 12*mm
    col_starts = [52*mm, 88*mm, 124*mm, 160*mm]
    col_width = 32*mm
    match_labels = ["vs Morocco", "vs Zambia", "vs Mali", "vs Kazakhstan"]

    y = H - 45*mm
    c.setFillColor(CARD_BG)
    c.roundRect(10*mm, y - 6*mm, W - 20*mm, 14*mm, 2*mm, fill=1, stroke=0)
    c.setFont(FONT_BOLD, 8)
    c.setFillColor(TEXT_WHITE)
    c.drawString(kpi_x, y + 2*mm, "KPI")
    for i, label in enumerate(match_labels):
        cx = col_starts[i] + col_width/2
        c.setFont(FONT_BOLD, 7)
        c.setFillColor(TEXT_WHITE)
        c.drawCentredString(cx, y + 3*mm, label)
        c.setFont(FONT, 6)
        c.setFillColor(TEXT_GRAY)
        c.drawCentredString(col_starts[i] + col_width*0.3, y - 3*mm, "COM")
        c.drawCentredString(col_starts[i] + col_width*0.7, y - 3*mm, "OPP")

    LOWER_IS_BETTER = {"Fouls", "Yellow Cards"}
    GREEN_C = HexColor("#4CAF50")

    y -= 16*mm
    for row_idx, (kpi, values) in enumerate(STATS_TABLE):
        if row_idx % 2 == 0:
            c.setFillColor(HexColor("#0D1117"))
        else:
            c.setFillColor(HexColor("#161B22"))
        c.roundRect(10*mm, y - 4*mm, W - 20*mm, 11*mm, 1*mm, fill=1, stroke=0)

        c.setFont(FONT, 8)
        c.setFillColor(TEXT_WHITE)
        c.drawString(kpi_x, y, kpi)

        for i in range(4):
            com_val = values[i * 2]
            opp_val = values[i * 2 + 1]
            com_num = float(com_val.replace('%', ''))
            opp_num = float(opp_val.replace('%', ''))

            if kpi in LOWER_IS_BETTER:
                com_color = GREEN_C if com_num < opp_num else (RED_ACCENT if com_num > opp_num else TEXT_WHITE)
            else:
                com_color = GREEN_C if com_num > opp_num else (RED_ACCENT if com_num < opp_num else TEXT_WHITE)

            c.setFont(FONT, 8)
            c.setFillColor(com_color)
            c.drawCentredString(col_starts[i] + col_width*0.3, y, com_val)
            c.setFillColor(TEXT_GRAY)
            c.drawCentredString(col_starts[i] + col_width*0.7, y, opp_val)

        y -= 11*mm

    y -= 6*mm
    c.setFillColor(CARD_BG)
    c.roundRect(10*mm, y - 10*mm, W - 20*mm, 16*mm, 3*mm, fill=1, stroke=0)
    c.setFont(FONT_BOLD, 9)
    c.setFillColor(RED_ACCENT)
    c.drawString(16*mm, y, "TREND: 0 goals scored across 4 matches — attacking output critically low")
    c.setFont(FONT, 8)
    c.setFillColor(TEXT_GRAY)
    c.drawString(16*mm, y - 6*mm, "Defensive resilience: 2 clean sheets (Zambia, Mali), only 3 goals conceded total")

    c.showPage()


def draw_squad_usage(c):
    """Squad usage — 4 match columns"""
    c.setFillColor(BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    draw_header(c, "Squad Usage", "Minutes played across 4 matches")

    y = H - 42*mm
    c.setFillColor(CARD_BG)
    c.roundRect(8*mm, y - 3*mm, W - 16*mm, 10*mm, 2*mm, fill=1, stroke=0)
    headers = ["Player", "Pos", "Age", "M1", "M2", "M3", "M4", "Total", "Status"]
    hx = [10*mm, 48*mm, 60*mm, 72*mm, 85*mm, 98*mm, 111*mm, 124*mm, 148*mm]
    c.setFont(FONT_BOLD, 7)
    c.setFillColor(ACCENT)
    for i, h in enumerate(headers):
        c.drawString(hx[i], y, h)

    y -= 12*mm
    c.setFont(FONT, 7)
    for idx, player in enumerate(SQUAD_USAGE):
        name, pos, age, mins, status = player
        total = sum(mins)

        if idx % 2 == 0:
            c.setFillColor(HexColor("#0D1117"))
        else:
            c.setFillColor(HexColor("#161B22"))
        c.roundRect(8*mm, y - 3*mm, W - 16*mm, 9*mm, 1*mm, fill=1, stroke=0)

        c.setFillColor(TEXT_WHITE)
        c.setFont(FONT, 7)
        c.drawString(hx[0], y, name)
        c.setFillColor(TEXT_GRAY)
        c.drawString(hx[1], y, pos)
        c.drawString(hx[2], y, str(age))
        for j, m in enumerate(mins):
            c.setFillColor(TEXT_WHITE if m > 0 else TEXT_GRAY)
            c.drawString(hx[3 + j], y, str(m) if m > 0 else "-")
        c.setFillColor(TEXT_WHITE)
        c.drawString(hx[7], y, str(total))

        badge_colors = {"Regular": HexColor("#4CAF50"), "Rotation": HexColor("#FFC107"), "Bench": TEXT_GRAY}
        bc = badge_colors.get(status, TEXT_GRAY)
        c.setFillColor(bc)
        c.roundRect(hx[8] - 1*mm, y - 1.5*mm, 24*mm, 5.5*mm, 2*mm, fill=1, stroke=0)
        c.setFillColor(black if status != "Bench" else TEXT_WHITE)
        c.setFont(FONT_BOLD, 6)
        c.drawCentredString(hx[8] + 11*mm, y, status)

        y -= 10*mm

    c.showPage()


def draw_player_card(c, card, y_start):
    card_h = 105*mm if not card.get("is_gk") else 90*mm
    card_x = 18*mm
    card_w = W - 36*mm

    c.setFillColor(CARD_BG)
    c.roundRect(card_x, y_start - card_h, card_w, card_h, 4*mm, fill=1, stroke=0)

    name_y = y_start - 14*mm
    c.setFont(FONT_BOLD, 16)
    c.setFillColor(TEXT_WHITE)
    c.drawString(card_x + 8*mm, name_y, card["name"])

    c.setFont(FONT, 9)
    c.setFillColor(TEXT_GRAY)
    c.drawString(card_x + 8*mm, name_y - 7*mm, f"{card['position']} | Age: {card['age']}")

    rating_cx = card_x + card_w - 22*mm
    rating_cy = y_start - 18*mm
    r_radius = 10*mm
    rc = rating_color(card["avg_rating"])
    c.setFillColor(rc)
    c.circle(rating_cx, rating_cy, r_radius, fill=1, stroke=0)
    c.setFillColor(TEXT_WHITE)
    c.setFont(FONT_BOLD, 14)
    c.drawCentredString(rating_cx, rating_cy + 1*mm, str(card["avg_rating"]))
    c.setFont(FONT, 6)
    c.drawCentredString(rating_cx, rating_cy - 5*mm, "AVG RATING")

    table_y = y_start - 35*mm

    if card.get("is_gk"):
        cols = ["Match", "Mins", "Saves", "GA", "xGA", "Pass%"]
        col_xs = [card_x + 8*mm, card_x + 50*mm, card_x + 72*mm, card_x + 95*mm,
                  card_x + 115*mm, card_x + 138*mm]
    else:
        cols = ["Match", "Mins", "G", "A", "Shots", "xG", "Pass%", "Duels", "Rating"]
        col_xs = [
            card_x + 6*mm, card_x + 38*mm, card_x + 54*mm, card_x + 64*mm,
            card_x + 74*mm, card_x + 90*mm, card_x + 106*mm, card_x + 124*mm,
            card_x + 146*mm,
        ]

    c.setFillColor(HexColor("#21262D"))
    c.roundRect(card_x + 4*mm, table_y - 3*mm, card_w - 8*mm, 9*mm, 1*mm, fill=1, stroke=0)
    c.setFont(FONT_BOLD, 7)
    c.setFillColor(ACCENT)
    for i, col in enumerate(cols):
        c.drawString(col_xs[i], table_y, col)

    row_y = table_y - 14*mm
    for match in card["matches"]:
        c.setFillColor(HexColor("#0D1117"))
        c.roundRect(card_x + 4*mm, row_y - 4*mm, card_w - 8*mm, 12*mm, 1*mm, fill=1, stroke=0)

        c.setFont(FONT, 8)
        c.setFillColor(TEXT_WHITE)

        if card.get("is_gk"):
            c.drawString(col_xs[0], row_y, match["opp"])
            if match.get("note"):
                c.setFillColor(TEXT_GRAY)
                c.drawString(col_xs[1], row_y, match["note"])
            else:
                c.drawString(col_xs[1], row_y, str(match["mins"]))
                c.drawString(col_xs[2], row_y, str(match["saves"]))
                c.drawString(col_xs[3], row_y, str(match["ga"]))
                c.drawString(col_xs[4], row_y, str(match["xga"]))
                c.drawString(col_xs[5], row_y, match["pass_pct"])
        else:
            if match.get("note"):
                c.drawString(col_xs[0], row_y, match["opp"])
                c.setFillColor(TEXT_GRAY)
                c.drawString(col_xs[1], row_y, match["note"])
            else:
                c.drawString(col_xs[0], row_y, match["opp"])
                c.drawString(col_xs[1], row_y, str(match["mins"]))
                c.drawString(col_xs[2], row_y, str(match["g"]))
                c.drawString(col_xs[3], row_y, str(match["a"]))
                c.drawString(col_xs[4], row_y, str(match["shots"]))
                c.drawString(col_xs[5], row_y, str(match["xg"]))
                c.drawString(col_xs[6], row_y, match["pass_pct"])
                c.drawString(col_xs[7], row_y, match["duels"])

                if match.get("rating") is not None:
                    rc = rating_color(match["rating"])
                    badge_w = 12*mm
                    badge_h = 5.5*mm
                    badge_x = col_xs[8] - 1*mm
                    badge_y = row_y - 2*mm
                    c.setFillColor(rc)
                    c.roundRect(badge_x, badge_y, badge_w, badge_h, 1.5*mm, fill=1, stroke=0)
                    c.setFillColor(TEXT_WHITE)
                    c.setFont(FONT_BOLD, 7)
                    c.drawCentredString(badge_x + badge_w/2, row_y - 0.5*mm, str(match["rating"]))

        row_y -= 14*mm

    trend_y = row_y + 2*mm
    c.setFont(FONT_BOLD, 8)
    c.setFillColor(HexColor("#4CAF50"))
    trend_val = card.get("trend", "+0.0")
    c.drawString(card_x + 8*mm, trend_y, f"TREND: {trend_val} rating change across the period")

    return y_start - card_h - 10*mm


def draw_player_cards_page(c, cards, page_title="PLAYER PERFORMANCE CARDS"):
    c.setFillColor(BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    draw_header(c, page_title, "Individual Per-Match Breakdown")

    y = H - 42*mm
    for card in cards:
        y = draw_player_card(c, card, y)
    c.showPage()


def draw_takeaways(c):
    c.setFillColor(BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    draw_header(c, "AI Key Takeaways", "Strategic recommendations for coaching staff")

    y = H - 50*mm
    for i, point in enumerate(KEY_TAKEAWAYS):
        c.setFillColor(ACCENT)
        c.circle(22*mm, y + 1*mm, 3*mm, fill=1, stroke=0)
        c.setFillColor(TEXT_WHITE)
        c.setFont(FONT_BOLD, 8)
        c.drawCentredString(22*mm, y - 0.5*mm, str(i + 1))

        c.setFont(FONT, 10)
        c.setFillColor(TEXT_WHITE)
        words = point.split()
        current_line = ""
        line_y = y
        for word in words:
            test = current_line + " " + word if current_line else word
            if c.stringWidth(test, FONT, 10) < W - 55*mm:
                current_line = test
            else:
                c.drawString(30*mm, line_y, current_line)
                line_y -= 5*mm
                current_line = word
        if current_line:
            c.drawString(30*mm, line_y, current_line)
        y = line_y - 15*mm

    c.showPage()


def generate_report(output_path):
    c = ReportCanvas(output_path, pagesize=A4)

    # Page 1: Cover
    draw_cover(c)
    # Page 2: Tactical Summary
    draw_tactical_summary(c)
    # Pages 3-6: Formation diagrams (4 matches)
    for match in MATCHES:
        draw_pitch_page(c, match)
    # Page 7: Radar chart
    draw_radar_chart(c)
    # Page 8: Stats table
    draw_stats_table(c)
    # Page 9: Squad usage
    draw_squad_usage(c)
    # Pages 10-11: Player cards (2 per page)
    draw_player_cards_page(c, PLAYER_CARDS[:2])
    draw_player_cards_page(c, PLAYER_CARDS[2:])
    # Page 12: Takeaways
    draw_takeaways(c)

    c.save()
    print(f"Report saved: {output_path}")


if __name__ == "__main__":
    generate_report("/mnt/documents/Comoros_Match_Report.pdf")
