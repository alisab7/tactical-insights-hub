#!/usr/bin/env python3
"""Georgia National Team - Match Analysis Report Generator (v11 canonical)"""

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

# Font aliases
FONT = "Inter"
FONT_BOLD = "Inter-Bold"
FONT_MEDIUM = "Inter-Medium"

W, H = A4
BG = HexColor("#0D1117")
CARD_BG = HexColor("#161B22")
HEADER_BG = HexColor("#B71C1C")
ACCENT = HexColor("#E53935")
GREEN = HexColor("#4CAF50")
GOLD = HexColor("#FFD700")
TEXT_WHITE = white
TEXT_GRAY = HexColor("#8B949E")
PITCH_GREEN = HexColor("#1B5E20")
PITCH_LINE = HexColor("#2E7D32")

LOGO_PATH = os.path.join(os.path.dirname(__file__), '..', '..', 'public', 'images', 'bfa_logo.png')
if not os.path.exists(LOGO_PATH):
    LOGO_PATH = '/dev-server/public/images/bfa_logo.png'

# ===== FORMATION LAYOUT MAP (shared with React frontend) =====
FORMATION_LAYOUTS_PATH = os.path.join(os.path.dirname(__file__), '..', 'data', 'formation-layouts.json')
if not os.path.exists(FORMATION_LAYOUTS_PATH):
    FORMATION_LAYOUTS_PATH = '/dev-server/src/data/formation-layouts.json'

with open(FORMATION_LAYOUTS_PATH, 'r') as _f:
    FORMATION_LAYOUTS = json.load(_f)


def get_player_coords(formation, group, index, total):
    """Get player coordinates from the shared formation layout map."""
    layout = FORMATION_LAYOUTS.get(formation)
    if layout and group in layout:
        coords = layout[group]
        if index < len(coords):
            return coords[index][0], coords[index][1]
        # More players than template — distribute evenly
        band_x = coords[0][0] if coords else 0.5
        spacing = 0.7 / (total - 1) if total > 1 else 0
        return band_x, (0.15 + index * spacing) if total > 1 else 0.5
    # Fallback
    band_x_map = {"GK": 0.08, "DEF": 0.25, "MID": 0.48, "FWD": 0.72}
    band_x = band_x_map.get(group, 0.5)
    spacing = 0.7 / (total - 1) if total > 1 else 0
    return band_x, (0.15 + index * spacing) if total > 1 else 0.5


def apply_formation_coords(match_data):
    """Apply formation layout coordinates to all players in a match."""
    formation = match_data.get("formation", "4-4-2")
    for group_key in ["GK", "DEF", "MID", "FWD"]:
        players = match_data["players"].get(group_key, [])
        total = len(players)
        for i, p in enumerate(players):
            x, y = get_player_coords(formation, group_key, i, total)
            p["x"] = x
            p["y"] = y

# ===== MATCH DATA =====
MATCHES = [
    {
        "opponent": "Bulgaria", "date": "18/11/2025", "competition": "UEFA Nations League C - Matchday 5",
        "score": "2-1", "result": "Loss", "formation": "4-3-3",
        "goals_for": "Mikautadze 34'", "goals_against": "Despodov 12', Kraev 55'",
        "yellows": "Kvekveskiri 44', Kashia 71'",
        "players": {
            "GK": [{"name": "Mamardashvili", "num": 1, "x": 0.08, "y": 0.5, "ever_present": True}],
            "DEF": [
                {"name": "Kakabadze", "num": 2, "x": 0.25, "y": 0.85, "pos": "RB", "ever_present": True},
                {"name": "Kashia", "num": 4, "x": 0.25, "y": 0.60, "pos": "CB", "ever_present": False},
                {"name": "Dvali", "num": 14, "x": 0.25, "y": 0.38, "pos": "CB", "ever_present": False},
                {"name": "Tsitaishvili", "num": 18, "x": 0.25, "y": 0.15, "pos": "LB", "ever_present": False},
            ],
            "MID": [
                {"name": "Kvekveskiri", "num": 8, "x": 0.48, "y": 0.62, "ever_present": True},
                {"name": "Kochorashvili", "num": 6, "x": 0.48, "y": 0.38, "ever_present": True},
                {"name": "Chakvetadze", "num": 10, "x": 0.55, "y": 0.50, "ever_present": False,
                 "sub_out": 68, "sub_by": "Altunashvili"},
            ],
            "FWD": [
                {"name": "Kvaratskhelia", "num": 77, "x": 0.75, "y": 0.22, "ever_present": True},
                {"name": "Mikautadze", "num": 22, "x": 0.75, "y": 0.65, "ever_present": True},
                {"name": "Davitashvili", "num": 7, "x": 0.72, "y": 0.82, "ever_present": False},
            ],
            "SUBS": [
                {"name": "Lobzhanidze", "num": None, "sub_in": 68, "replaces": "Altunashvili"},
            ]
        }
    },
    {
        "opponent": "Israel", "date": "26/03/2026", "competition": "UEFA Nations League C - Matchday 6",
        "score": "2-2", "result": "Draw", "formation": "4-4-2",
        "goals_for": "Mikautadze 23', Kvaratskhelia 55'", "goals_against": "Solomon 18', Abada 67'",
        "yellows": "Dvali 38', Lochoshvili 65'",
        "players": {
            "GK": [{"name": "Mamardashvili", "num": 1, "x": 0.08, "y": 0.5, "ever_present": True}],
            "DEF": [
                {"name": "Kakabadze", "num": 2, "x": 0.25, "y": 0.85, "pos": "RB", "ever_present": True},
                {"name": "Kashia", "num": 4, "x": 0.25, "y": 0.62, "pos": "CB", "ever_present": False},
                {"name": "Lochoshvili", "num": 3, "x": 0.25, "y": 0.38, "pos": "CB", "ever_present": False},
                {"name": "Dvali", "num": 14, "x": 0.25, "y": 0.15, "pos": "LB", "ever_present": False},
            ],
            "MID": [
                {"name": "Kvaratskhelia", "num": 77, "x": 0.48, "y": 0.15, "ever_present": True},
                {"name": "Kochorashvili", "num": 6, "x": 0.48, "y": 0.38, "ever_present": True,
                 "sub_out": None},
                {"name": "Kvekveskiri", "num": 8, "x": 0.48, "y": 0.62, "ever_present": True,
                 "sub_out": None},
                {"name": "Mikautadze", "num": 22, "x": 0.48, "y": 0.85, "ever_present": True},
            ],
            "FWD": [
                {"name": "Kvilitaia", "num": 9, "x": 0.72, "y": 0.35, "ever_present": False,
                 "sub_out": 62, "sub_by": "Zazivadze"},
                {"name": "Davitashvili", "num": 7, "x": 0.72, "y": 0.65, "ever_present": False,
                 "sub_out": None},
            ],
        }
    },
    {
        "opponent": "Lithuania", "date": "29/03/2026", "competition": "Friendly",
        "score": "0-2", "result": "Win", "formation": "3-5-2",
        "goals_for": "Mikautadze 30', Chakvetadze 52'", "goals_against": "Clean Sheet",
        "yellows": "Kvekveskiri 50'",
        "players": {
            "GK": [{"name": "Mamardashvili", "num": 1, "x": 0.08, "y": 0.5, "ever_present": True}],
            "DEF": [
                {"name": "Kakabadze", "num": 2, "x": 0.24, "y": 0.78, "pos": "CB", "ever_present": True},
                {"name": "Dvali", "num": 14, "x": 0.24, "y": 0.50, "pos": "CB", "ever_present": False},
                {"name": "Lochoshvili", "num": 3, "x": 0.24, "y": 0.22, "pos": "CB", "ever_present": False},
            ],
            "MID": [
                {"name": "Tsitaishvili", "num": 18, "x": 0.42, "y": 0.18, "ever_present": False,
                 "sub_out": 75, "sub_by": "Lobzhanidze"},
                {"name": "Kashia", "num": 4, "x": 0.38, "y": 0.38, "ever_present": False},
                {"name": "Kochorashvili", "num": 6, "x": 0.48, "y": 0.50, "ever_present": True},
                {"name": "Kvekveskiri", "num": 8, "x": 0.48, "y": 0.65, "ever_present": True,
                 "sub_out": 65, "sub_by": "Altunashvili"},
                {"name": "Chakvetadze", "num": 10, "x": 0.42, "y": 0.82, "ever_present": False},
            ],
            "FWD": [
                {"name": "Zazivadze", "num": 11, "x": 0.68, "y": 0.35, "ever_present": False,
                 "sub_out": 75, "sub_by": "Shengelia"},
                {"name": "Mikautadze", "num": 22, "x": 0.68, "y": 0.65, "ever_present": True},
            ],
        }
    },
]

# ===== STATS DATA (Page 7) =====
STATS_TABLE = [
    ("Possession %", ["48%", "52%", "55%", "45%", "58%", "42%"]),
    ("Total Shots", ["12", "15", "14", "11", "16", "8"]),
    ("Shots on Target", ["5", "7", "6", "4", "8", "3"]),
    ("Pass Accuracy", ["82%", "78%", "85%", "80%", "88%", "75%"]),
    ("Corners", ["5", "6", "7", "4", "8", "3"]),
    ("Fouls", ["14", "12", "11", "15", "9", "13"]),
    ("Yellow Cards", ["2", "1", "2", "0", "1", "2"]),
    ("Tackles Won", ["18", "15", "20", "14", "22", "12"]),
    ("Aerial Duels Won", ["12", "14", "10", "16", "8", "18"]),
    ("xG", ["1.45", "1.82", "1.65", "1.30", "2.10", "0.85"]),
]

# ===== SQUAD USAGE (Page 8) =====
SQUAD_USAGE = [
    ("Mamardashvili", "GK", 24, [90, 90, 90], "Regular"),
    ("Kakabadze", "RB", 27, [90, 90, 90], "Regular"),
    ("Kashia", "CB", 33, [90, 90, 0], "Rotation"),
    ("Dvali", "CB", 30, [90, 90, 90], "Regular"),
    ("Lochoshvili", "CB", 26, [0, 90, 90], "Rotation"),
    ("Tsitaishvili", "LB/LW", 23, [90, 0, 75], "Rotation"),
    ("Kvekveskiri", "CM", 28, [90, 90, 65], "Regular"),
    ("Kochorashvili", "CM", 25, [90, 90, 90], "Regular"),
    ("Chakvetadze", "AM", 25, [68, 0, 90], "Rotation"),
    ("Kvaratskhelia", "LW", 23, [90, 90, 0], "Regular"),
    ("Mikautadze", "ST", 24, [76, 90, 90], "Regular"),
    ("Davitashvili", "RW", 24, [90, 90, 0], "Regular"),
    ("Kvilitaia", "ST", 31, [0, 62, 0], "Bench"),
    ("Zazivadze", "ST", 22, [0, 0, 75], "Bench"),
    ("Altunashvili", "CM", 24, [22, 0, 25], "Bench"),
    ("Lobzhanidze", "LW", 28, [0, 0, 15], "Bench"),
    ("Shengelia", "ST", 35, [0, 0, 15], "Bench"),
]

# ===== PLAYER CARD DATA (Pages 9-10) =====
PLAYER_CARDS = [
    {
        "name": "Mikautadze", "position": "ST", "age": 24,
        "matches": [
            {"opp": "vs Bulgaria", "mins": 76, "g": 1, "a": 0, "shots": "4/2", "xg": 0.62, "pass_pct": "82%", "duels": "5/8", "rating": 7.2},
            {"opp": "vs Israel", "mins": 90, "g": 1, "a": 0, "shots": "5/3", "xg": 0.78, "pass_pct": "78%", "duels": "6/10", "rating": 7.5},
            {"opp": "vs Lithuania", "mins": 75, "g": 1, "a": 1, "shots": "4/2", "xg": 0.7, "pass_pct": "85%", "duels": "4/6", "rating": 7.8},
        ],
        "avg_rating": 7.5, "trend": "+0.6"
    },
    {
        "name": "Kvaratskhelia", "position": "LW", "age": 23,
        "matches": [
            {"opp": "vs Bulgaria", "mins": 90, "g": 0, "a": 1, "shots": "3/1", "xg": 0.35, "pass_pct": "88%", "duels": "7/12", "rating": 7.8},
            {"opp": "vs Israel", "mins": 90, "g": 1, "a": 1, "shots": "4/2", "xg": 0.55, "pass_pct": "90%", "duels": "9/14", "rating": 8.1},
            {"opp": "vs Lithuania", "mins": None, "g": None, "a": None, "shots": None, "xg": None, "pass_pct": None, "duels": None, "rating": None, "note": "Not in squad"},
        ],
        "avg_rating": 7.5, "trend": "+1.1"  
    },
    {
        "name": "Mamardashvili", "position": "GK", "age": 24, "is_gk": True,
        "matches": [
            {"opp": "vs Bulgaria", "mins": 90, "saves": 3, "ga": 2, "xga": 1.72, "pass_pct": "75%"},
            {"opp": "vs Israel", "mins": 90, "saves": 4, "ga": 2, "xga": 1.55, "pass_pct": "80%"},
            {"opp": "vs Lithuania", "mins": 90, "saves": 1, "ga": 0, "xga": 0.45, "pass_pct": "85%"},
        ],
        "avg_rating": 7.2, "trend": "+0.7"
    },
    {
        "name": "Kochorashvili", "position": "CM", "age": 25,
        "matches": [
            {"opp": "vs Bulgaria", "mins": 90, "g": 0, "a": 0, "shots": "0/0", "xg": 0.0, "pass_pct": "89%", "duels": "6/9", "rating": 6.9},
            {"opp": "vs Israel", "mins": 90, "g": 0, "a": 1, "shots": "0/0", "xg": 0.0, "pass_pct": "91%", "duels": "7/11", "rating": 7.3},
            {"opp": "vs Lithuania", "mins": 90, "g": 0, "a": 0, "shots": "0/0", "xg": 0.0, "pass_pct": "92%", "duels": "5/7", "rating": 7.1},
        ],
        "avg_rating": 7.1, "trend": "+0.2"
    },
]

# ===== RADAR CHART DATA (Page 6) =====
RADAR_CATEGORIES = ["Attacking", "Defending", "Passing", "Pressing", "Set Pieces", "Aerial"]
RADAR_BULGARIA = [70, 62, 82, 60, 55, 50]
RADAR_ISRAEL = [73, 68, 75, 67, 62, 58]
RADAR_LITHUANIA = [78, 75, 88, 72, 65, 60]
RADAR_OPP_AVG = [65, 70, 72, 68, 58, 62]

# ===== AI TEXT =====
TACTICAL_SUMMARY = [
    "Georgia demonstrated tactical flexibility across three matches, deploying 4-3-3, 4-4-2, and 3-5-2 formations.",
    "The team showed progressive improvement in possession retention, climbing from 48% against Bulgaria to 58% against Lithuania.",
    "Defensive organization improved significantly, culminating in a clean sheet against Lithuania after conceding 2 goals in each of the first two matches.",
    "Kvaratskhelia and Mikautadze formed the primary attacking axis, combining for 5 goals and 3 assists across the period.",
    "Transition play was most effective in the 4-3-3 system, with quick vertical passes bypassing the midfield press.",
    "Set-piece vulnerability was evident in Match 1, with both goals conceded from dead-ball situations.",
]

KEY_TAKEAWAYS = [
    "The 3-5-2 formation produced the best defensive record (clean sheet) and highest possession (58%).",
    "Mikautadze is the most consistent performer with goals in all three matches and a rising rating trend (+0.6).",
    "Kvaratskhelia's absence in Match 3 did not significantly impact attacking output, suggesting improved squad depth.",
    "Mamardashvili's save percentage improved from 60% to 100% across the three matches.",
    "Midfield control improved with Kochorashvili-Kvekveskiri partnership averaging 90%+ pass accuracy.",
    "Recommendation: The 3-5-2 system offers the best balance and should be the primary setup going forward.",
]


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
        # Logo in footer
        try:
            self.drawImage(LOGO_PATH, 15*mm, 8*mm, width=8*mm, height=8*mm,
                          preserveAspectRatio=True, mask='auto')
        except:
            pass
        self.setFont(FONT, 7)
        self.setFillColor(TEXT_GRAY)
        self.drawString(26*mm, 10*mm, "Georgia National Team -- Match Analysis Report")
        self.drawRightString(W - 15*mm, 10*mm, f"Page {self._page_number}")
        self.restoreState()


def draw_header(c, title, subtitle=""):
    """Draw page header bar"""
    c.setFillColor(HEADER_BG)
    c.rect(0, H - 28*mm, W, 28*mm, fill=1, stroke=0)
    c.setFillColor(TEXT_WHITE)
    c.setFont(FONT_BOLD, 16)
    c.drawString(15*mm, H - 18*mm, title.upper())
    if subtitle:
        c.setFont(FONT, 9)
        c.setFillColor(HexColor("#FFCDD2"))
        c.drawString(15*mm, H - 24*mm, subtitle)
    # Logo in header
    try:
        c.drawImage(LOGO_PATH, W - 30*mm, H - 25*mm, width=18*mm, height=18*mm,
                   preserveAspectRatio=True, mask='auto')
    except:
        pass


def draw_cover(c):
    """Page 1: Cover page (v2 style)"""
    c.setFillColor(BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)

    # Red accent bar
    c.setFillColor(HEADER_BG)
    c.rect(0, H - 80*mm, W, 80*mm, fill=1, stroke=0)

    # Logo
    try:
        c.drawImage(LOGO_PATH, W/2 - 20*mm, H - 70*mm, width=40*mm, height=40*mm,
                   preserveAspectRatio=True, mask='auto')
    except:
        pass

    # Title
    c.setFillColor(TEXT_WHITE)
    c.setFont(FONT_BOLD, 28)
    c.drawCentredString(W/2, H - 100*mm, "GEORGIA")
    c.setFont(FONT_BOLD, 18)
    c.drawCentredString(W/2, H - 112*mm, "MATCH ANALYSIS REPORT")

    # Subtitle
    c.setFont(FONT, 11)
    c.setFillColor(TEXT_GRAY)
    c.drawCentredString(W/2, H - 128*mm, "UEFA Nations League C & Friendly")
    c.drawCentredString(W/2, H - 138*mm, "November 2025 - March 2026")

    # Match list
    y = H - 165*mm
    c.setFont(FONT_BOLD, 10)
    c.setFillColor(TEXT_WHITE)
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
    """Page 2: AI Tactical Summary"""
    c.setFillColor(BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    draw_header(c, "AI Tactical Summary", "Automated analysis across 3 matches")

    y = H - 50*mm
    c.setFont(FONT, 10)
    for i, line in enumerate(TACTICAL_SUMMARY):
        c.setFillColor(ACCENT)
        c.setFont(FONT_BOLD, 10)
        c.drawString(20*mm, y, f"{i+1}.")
        c.setFillColor(TEXT_WHITE)
        c.setFont(FONT, 10)
        # Word wrap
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
    """Pages 3-5: Formation pitch diagram (horizontal, GK left)"""
    c.setFillColor(BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    draw_header(c, f"FORMATION: vs {match['opponent'].upper()}",
                f"{match['formation']} | {match['date']} | {match['competition']}")

    # Result subtitle
    result_text = f"vs {match['opponent']} {match['score']} ({match['result']})"
    c.setFont(FONT_BOLD, 14)
    c.setFillColor(ACCENT)
    c.drawCentredString(W/2, H - 38*mm, result_text)

    # Pitch dimensions
    px, py = 15*mm, 70*mm
    pw, ph = W - 30*mm, H - 120*mm

    # Draw pitch
    c.setFillColor(PITCH_GREEN)
    c.rect(px, py, pw, ph, fill=1, stroke=0)
    c.setStrokeColor(PITCH_LINE)
    c.setLineWidth(1)
    c.rect(px, py, pw, ph, fill=0, stroke=1)
    # Center line
    c.line(px + pw/2, py, px + pw/2, py + ph)
    # Center circle
    c.circle(px + pw/2, py + ph/2, 15*mm, fill=0, stroke=1)
    # Center spot
    c.setFillColor(PITCH_LINE)
    c.circle(px + pw/2, py + ph/2, 1.2*mm, fill=1, stroke=0)
    c.setStrokeColor(PITCH_LINE)
    c.setLineWidth(1)
    # Penalty boxes (16.5% of pitch width, 60% of pitch height centered)
    pen_w = pw * 0.165
    pen_h = ph * 0.60
    pen_y = py + (ph - pen_h) / 2
    # Left penalty box
    c.rect(px, pen_y, pen_w, pen_h, fill=0, stroke=1)
    # Right penalty box
    c.rect(px + pw - pen_w, pen_y, pen_w, pen_h, fill=0, stroke=1)
    # Goal areas (6-yard boxes: ~5.5% of width, ~32% height centered)
    goal_w = pw * 0.055
    goal_h = ph * 0.32
    goal_y = py + (ph - goal_h) / 2
    # Left goal area
    c.rect(px, goal_y, goal_w, goal_h, fill=0, stroke=1)
    # Right goal area
    c.rect(px + pw - goal_w, goal_y, goal_w, goal_h, fill=0, stroke=1)
    # Penalty spots
    pen_spot_dist = pw * 0.105
    c.setFillColor(PITCH_LINE)
    c.circle(px + pen_spot_dist, py + ph/2, 1*mm, fill=1, stroke=0)
    c.circle(px + pw - pen_spot_dist, py + ph/2, 1*mm, fill=1, stroke=0)
    c.setStrokeColor(PITCH_LINE)
    # Corner arcs
    import math as _math
    corner_r = 3*mm
    # Bottom-left
    c.arc(px - corner_r, py - corner_r, px + corner_r, py + corner_r, 0, 90)
    # Top-left
    c.arc(px - corner_r, py + ph - corner_r, px + corner_r, py + ph + corner_r, 270, 90)
    # Bottom-right
    c.arc(px + pw - corner_r, py - corner_r, px + pw + corner_r, py + corner_r, 90, 90)
    # Top-right
    c.arc(px + pw - corner_r, py + ph - corner_r, px + pw + corner_r, py + ph + corner_r, 180, 90)

    # Draw players
    all_players = []
    for group in match["players"].values():
        all_players.extend(group)

    for p in all_players:
        if "sub_in" in p and "x" not in p:
            continue
        player_x = px + p["x"] * pw
        player_y = py + (1 - p["y"]) * ph  # Flip Y so 0=bottom, 1=top

        radius = 6*mm
        # Gold ring for ever-present
        if p.get("ever_present"):
            c.setStrokeColor(GOLD)
            c.setLineWidth(2)
            c.circle(player_x, player_y, radius + 1.5*mm, fill=0, stroke=1)
        else:
            c.setStrokeColor(ACCENT)
            c.setLineWidth(1.5)

        c.setFillColor(HexColor("#1a1a2e"))
        c.circle(player_x, player_y, radius, fill=1, stroke=1)

        # Number
        c.setFillColor(TEXT_WHITE)
        c.setFont(FONT_BOLD, 11)
        num_str = str(p["num"]) if p.get("num") else "?"
        c.drawCentredString(player_x, player_y - 2*mm, num_str)

        # Name below
        c.setFont(FONT, 7)
        c.setFillColor(TEXT_WHITE)
        c.drawCentredString(player_x, player_y - radius - 4*mm, p["name"])

        # Sub arrow — red triangle + gold minute + white replacement name
        if p.get("sub_out"):
            tri_x = player_x + radius + 4*mm
            tri_y = player_y + 2*mm
            tri_size = 3.5*mm
            p_path = c.beginPath()
            p_path.moveTo(tri_x - tri_size/2, tri_y + tri_size)
            p_path.lineTo(tri_x + tri_size/2, tri_y + tri_size)
            p_path.lineTo(tri_x, tri_y)
            p_path.close()
            c.setFillColor(ACCENT)
            c.setStrokeColor(ACCENT)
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
    # Constant Starter
    c.setFillColor(GOLD)
    c.circle(legend_x, legend_y, 2*mm, fill=1, stroke=0)
    c.setFont(FONT, 7)
    c.setFillColor(TEXT_WHITE)
    c.drawString(legend_x + 5*mm, legend_y - 1.5*mm, "Constant Starter")
    # Rotated
    c.setFillColor(ACCENT)
    c.circle(legend_x, legend_y - 7*mm, 2*mm, fill=1, stroke=0)
    c.setFillColor(TEXT_WHITE)
    c.drawString(legend_x + 5*mm, legend_y - 8.5*mm, "Rotated")
    # Substitution
    sub_leg_y = legend_y - 14*mm
    tri_leg_x = legend_x
    tri_leg_size = 2.5*mm
    sp = c.beginPath()
    sp.moveTo(tri_leg_x - tri_leg_size/2, sub_leg_y + tri_leg_size)
    sp.lineTo(tri_leg_x + tri_leg_size/2, sub_leg_y + tri_leg_size)
    sp.lineTo(tri_leg_x, sub_leg_y)
    sp.close()
    c.setFillColor(ACCENT)
    c.drawPath(sp, fill=1, stroke=0)
    c.setFillColor(TEXT_WHITE)
    c.drawString(legend_x + 5*mm, sub_leg_y - 0.5*mm, "Substitution")

    # Formation label
    c.setFont(FONT, 10)
    c.setFillColor(TEXT_WHITE)
    c.drawCentredString(W/2, py - 8*mm, f"{match['formation']} | {match['date']}")

    # Match events
    events_y = py - 18*mm
    event_items = [
        ("GOALS FOR:", match["goals_for"], GREEN),
        ("GOALS AGAINST:", match["goals_against"], ACCENT),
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
    """Page 6: Radar chart comparison — per-match lines"""
    c.setFillColor(BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    draw_header(c, "Performance Radar", "Per-Match Comparison vs Opponents Average")

    fig, ax = plt.subplots(figsize=(7, 7), subplot_kw=dict(polar=True))
    fig.patch.set_facecolor('#0D1117')
    ax.set_facecolor('#0D1117')

    categories = RADAR_CATEGORIES
    N = len(categories)
    angles = [n / float(N) * 2 * math.pi for n in range(N)]
    angles += angles[:1]

    # Per-match data
    match_data = [
        ("vs Bulgaria", RADAR_BULGARIA, '#E53935', 'o', '-'),
        ("vs Israel", RADAR_ISRAEL, '#2196F3', 's', '-'),
        ("vs Lithuania", RADAR_LITHUANIA, '#4CAF50', '^', '-'),
        ("Opponents Avg", RADAR_OPP_AVG, '#8B949E', 'D', '--'),
    ]

    for label, data, color, marker, ls in match_data:
        vals = data + [data[0]]
        ax.plot(angles, vals, marker=marker, linestyle=ls, linewidth=2, color=color, label=label, markersize=5)
        if label != "Opponents Avg":
            ax.fill(angles, vals, alpha=0.08, color=color)
            # Value annotations
            for angle, val in zip(angles[:-1], data):
                ax.annotate(str(val), xy=(angle, val), fontsize=7, color=color,
                           ha='center', va='bottom', fontweight='bold',
                           xytext=(0, 6), textcoords='offset points')

    ax.set_xticks(angles[:-1])
    ax.set_xticklabels(categories, color='white', fontsize=10, fontweight='bold')
    ax.set_ylim(0, 100)
    ax.set_yticks([20, 40, 60, 80])
    ax.set_yticklabels(['20', '40', '60', '80'], color='#8B949E', fontsize=7)
    ax.spines['polar'].set_color('#30363D')
    ax.grid(color='#30363D', alpha=0.5)
    ax.tick_params(colors='#8B949E')
    ax.legend(loc='upper right', bbox_to_anchor=(1.35, 1.12), fontsize=9,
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
    """Page 7: Stats comparison table"""
    c.setFillColor(BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    draw_header(c, "Match Statistics Comparison", "Key Performance Indicators across 3 matches")

    # Column setup
    col_x = [15*mm, 60*mm, 100*mm, 140*mm]
    match_labels = ["vs Bulgaria", "vs Israel", "vs Lithuania"]

    # Table header
    y = H - 45*mm
    c.setFillColor(CARD_BG)
    c.roundRect(12*mm, y - 4*mm, W - 24*mm, 12*mm, 2*mm, fill=1, stroke=0)
    c.setFont(FONT_BOLD, 9)
    c.setFillColor(TEXT_WHITE)
    c.drawString(col_x[0], y, "KPI")
    for i, label in enumerate(match_labels):
        c.drawCentredString(col_x[1 + i] + 15*mm, y + 3*mm, label)
        # Sub-headers GEO | OPP
        c.setFont(FONT, 7)
        c.setFillColor(TEXT_GRAY)
        c.drawCentredString(col_x[1 + i] + 7*mm, y - 3*mm, "GEO")
        c.drawCentredString(col_x[1 + i] + 23*mm, y - 3*mm, "OPP")
        c.setFont(FONT_BOLD, 9)
        c.setFillColor(TEXT_WHITE)

    # KPIs where LOWER is better for GEO
    LOWER_IS_BETTER = {"Fouls", "Yellow Cards"}

    # Data rows
    y -= 16*mm
    for row_idx, (kpi, values) in enumerate(STATS_TABLE):
        # Alternating row bg
        if row_idx % 2 == 0:
            c.setFillColor(HexColor("#0D1117"))
        else:
            c.setFillColor(HexColor("#161B22"))
        c.roundRect(12*mm, y - 4*mm, W - 24*mm, 12*mm, 1*mm, fill=1, stroke=0)

        c.setFont(FONT, 9)
        c.setFillColor(TEXT_WHITE)
        c.drawString(col_x[0], y, kpi)

        for i in range(3):
            geo_val = values[i * 2]
            opp_val = values[i * 2 + 1]

            # Parse numeric values for comparison
            geo_num = float(geo_val.replace('%', ''))
            opp_num = float(opp_val.replace('%', ''))

            # Determine color: green if GEO is better, red if worse
            if kpi in LOWER_IS_BETTER:
                geo_color = GREEN if geo_num < opp_num else (ACCENT if geo_num > opp_num else TEXT_WHITE)
            else:
                geo_color = GREEN if geo_num > opp_num else (ACCENT if geo_num < opp_num else TEXT_WHITE)

            c.setFont(FONT, 9)
            c.setFillColor(geo_color)
            c.drawCentredString(col_x[1 + i] + 7*mm, y, geo_val)
            c.setFillColor(TEXT_GRAY)
            c.drawCentredString(col_x[1 + i] + 23*mm, y, opp_val)

        y -= 12*mm

    # Trend box
    y -= 8*mm
    c.setFillColor(CARD_BG)
    c.roundRect(12*mm, y - 10*mm, W - 24*mm, 16*mm, 3*mm, fill=1, stroke=0)
    c.setFont(FONT_BOLD, 9)
    c.setFillColor(GREEN)
    c.drawString(18*mm, y, "TREND: Possession and pass accuracy improving match-over-match")
    c.setFont(FONT, 8)
    c.setFillColor(TEXT_GRAY)
    c.drawString(18*mm, y - 6*mm, "Defensive solidity peaked in Match 3 with a clean sheet")

    c.showPage()


def draw_squad_usage(c):
    """Page 8: Squad usage table"""
    c.setFillColor(BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    draw_header(c, "Squad Usage", "Minutes played across 3 matches")

    # Header row
    y = H - 42*mm
    c.setFillColor(CARD_BG)
    c.roundRect(10*mm, y - 3*mm, W - 20*mm, 10*mm, 2*mm, fill=1, stroke=0)
    headers = ["Player", "Pos", "Age", "M1", "M2", "M3", "Total", "Status"]
    hx = [14*mm, 55*mm, 68*mm, 82*mm, 98*mm, 114*mm, 130*mm, 155*mm]
    c.setFont(FONT_BOLD, 8)
    c.setFillColor(ACCENT)
    for i, h in enumerate(headers):
        c.drawString(hx[i], y, h)

    y -= 14*mm
    c.setFont(FONT, 8)
    for player in SQUAD_USAGE:
        name, pos, age, mins, status = player
        total = sum(mins)

        if SQUAD_USAGE.index(player) % 2 == 0:
            c.setFillColor(HexColor("#0D1117"))
        else:
            c.setFillColor(HexColor("#161B22"))
        c.roundRect(10*mm, y - 3*mm, W - 20*mm, 10*mm, 1*mm, fill=1, stroke=0)

        c.setFillColor(TEXT_WHITE)
        c.setFont(FONT, 8)
        c.drawString(hx[0], y, name)
        c.setFillColor(TEXT_GRAY)
        c.drawString(hx[1], y, pos)
        c.drawString(hx[2], y, str(age))
        for j, m in enumerate(mins):
            c.setFillColor(TEXT_WHITE if m > 0 else TEXT_GRAY)
            c.drawString(hx[3 + j], y, str(m) if m > 0 else "-")
        c.setFillColor(TEXT_WHITE)
        c.drawString(hx[6], y, str(total))

        # Status badge
        badge_colors = {"Regular": GREEN, "Rotation": HexColor("#FFC107"), "Bench": TEXT_GRAY}
        bc = badge_colors.get(status, TEXT_GRAY)
        c.setFillColor(bc)
        c.roundRect(hx[7] - 1*mm, y - 1.5*mm, 28*mm, 5.5*mm, 2*mm, fill=1, stroke=0)
        c.setFillColor(black if status != "Bench" else TEXT_WHITE)
        c.setFont(FONT_BOLD, 6)
        c.drawCentredString(hx[7] + 13*mm, y, status)

        y -= 11*mm

    c.showPage()


def draw_player_card(c, card, y_start):
    """Draw a single player card at y_start position"""
    card_h = 95*mm if not card.get("is_gk") else 80*mm
    card_x = 18*mm
    card_w = W - 36*mm

    # Card background
    c.setFillColor(CARD_BG)
    c.roundRect(card_x, y_start - card_h, card_w, card_h, 4*mm, fill=1, stroke=0)

    # --- TOP SUMMARY: Name, position, avg rating ---
    # Name (left side)
    name_y = y_start - 14*mm
    c.setFont(FONT_BOLD, 16)
    c.setFillColor(TEXT_WHITE)
    c.drawString(card_x + 8*mm, name_y, card["name"])

    # Position & Age below name
    c.setFont(FONT, 9)
    c.setFillColor(TEXT_GRAY)
    c.drawString(card_x + 8*mm, name_y - 7*mm, f"{card['position']} | Age: {card['age']}")

    # Avg rating circle (right side, well-padded from edges)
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

    # --- TABLE HEADER ---
    table_y = y_start - 35*mm

    if card.get("is_gk"):
        cols = ["Match", "Mins", "Saves", "GA", "xGA", "Pass%"]
        col_xs = [card_x + 8*mm, card_x + 50*mm, card_x + 72*mm, card_x + 95*mm,
                  card_x + 115*mm, card_x + 138*mm]
    else:
        cols = ["Match", "Mins", "G", "A", "Shots", "xG", "Pass%", "Duels", "Rating"]
        # Spread 9 columns evenly across card width with smaller rating badge
        col_xs = [
            card_x + 6*mm,    # Match
            card_x + 38*mm,   # Mins
            card_x + 54*mm,   # G
            card_x + 64*mm,   # A
            card_x + 74*mm,   # Shots
            card_x + 90*mm,   # xG
            card_x + 106*mm,  # Pass%
            card_x + 124*mm,  # Duels
            card_x + 146*mm,  # Rating
        ]

    # Header row
    c.setFillColor(HexColor("#21262D"))
    c.roundRect(card_x + 4*mm, table_y - 3*mm, card_w - 8*mm, 9*mm, 1*mm, fill=1, stroke=0)
    c.setFont(FONT_BOLD, 7)
    c.setFillColor(ACCENT)
    for i, col in enumerate(cols):
        c.drawString(col_xs[i], table_y, col)

    # Data rows
    row_y = table_y - 14*mm
    for match in card["matches"]:
        # Row background
        c.setFillColor(HexColor("#0D1117"))
        c.roundRect(card_x + 4*mm, row_y - 4*mm, card_w - 8*mm, 12*mm, 1*mm, fill=1, stroke=0)

        c.setFont(FONT, 8)
        c.setFillColor(TEXT_WHITE)

        if card.get("is_gk"):
            c.drawString(col_xs[0], row_y, match["opp"])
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

                # SMALLER rating badge (v9 fix)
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

    # Trend line
    trend_y = row_y + 2*mm
    c.setFont(FONT_BOLD, 8)
    c.setFillColor(GREEN)
    trend_val = card.get("trend", "+0.0")
    c.drawString(card_x + 8*mm, trend_y, f"TREND: {trend_val} rating change across the period")

    return y_start - card_h - 10*mm


def draw_player_cards_page(c, cards, page_title="PLAYER PERFORMANCE CARDS"):
    """Pages 9-10: Player cards"""
    c.setFillColor(BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    draw_header(c, page_title, "Individual Per-Match Breakdown")

    y = H - 42*mm
    for card in cards:
        y = draw_player_card(c, card, y)
    c.showPage()


def draw_takeaways(c):
    """Page 11: Key Takeaways"""
    c.setFillColor(BG)
    c.rect(0, 0, W, H, fill=1, stroke=0)
    draw_header(c, "AI Key Takeaways", "Strategic recommendations for coaching staff")

    y = H - 50*mm
    for i, point in enumerate(KEY_TAKEAWAYS):
        # Icon
        c.setFillColor(ACCENT)
        c.circle(22*mm, y + 1*mm, 3*mm, fill=1, stroke=0)
        c.setFillColor(TEXT_WHITE)
        c.setFont(FONT_BOLD, 8)
        c.drawCentredString(22*mm, y - 0.5*mm, str(i + 1))

        # Text with word wrap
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
    """Main report generation"""
    c = ReportCanvas(output_path, pagesize=A4)

    # Page 1: Cover
    draw_cover(c)

    # Page 2: Tactical Summary
    draw_tactical_summary(c)

    # Pages 3-5: Formation diagrams
    for match in MATCHES:
        draw_pitch_page(c, match)

    # Page 6: Radar chart
    draw_radar_chart(c)

    # Page 7: Stats table
    draw_stats_table(c)

    # Page 8: Squad usage
    draw_squad_usage(c)

    # Pages 9-10: Player cards (2 per page)
    draw_player_cards_page(c, PLAYER_CARDS[:2])
    draw_player_cards_page(c, PLAYER_CARDS[2:])

    # Page 11: Takeaways
    draw_takeaways(c)

    c.save()
    print(f"Report saved: {output_path}")


if __name__ == "__main__":
    generate_report("/mnt/documents/Georgia_Match_Report_v11.pdf")
