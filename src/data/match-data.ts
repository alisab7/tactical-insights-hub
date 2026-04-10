// ===== Types =====
export interface Player {
  name: string;
  num: number | null;
  x: number;
  y: number;
  pos?: string;
  everPresent?: boolean;
  subOut?: number | null;
  subBy?: string;
}

export interface PlayerGroup {
  GK: Player[];
  DEF: Player[];
  MID: Player[];
  FWD: Player[];
}

export interface Match {
  opponent: string;
  date: string;
  competition: string;
  score: string;
  result: "Win" | "Loss" | "Draw";
  formation: string;
  goalsFor: string;
  goalsAgainst: string;
  yellows: string;
  players: PlayerGroup;
}

export interface StatRow {
  label: string;
  values: [string, string, string, string, string, string]; // GEO/OPP x3
}

export interface SquadPlayer {
  name: string;
  position: string;
  age: number;
  minutes: [number, number, number];
  status: "Regular" | "Rotation" | "Bench";
}

export interface PlayerMatchStat {
  opp: string;
  mins: number | null;
  g?: number | null;
  a?: number | null;
  shots?: string | null;
  xg?: number | null;
  passPct?: string | null;
  duels?: string | null;
  rating?: number | null;
  note?: string;
  saves?: number;
  ga?: number;
  xga?: number;
}

export interface PlayerCard {
  name: string;
  position: string;
  age: number;
  isGk?: boolean;
  matches: PlayerMatchStat[];
  avgRating: number;
  trend: string;
}

export interface RadarDataSet {
  label: string;
  values: number[];
  color: string;
  dashed?: boolean;
}

// ===== Match Data =====
export const MATCHES: Match[] = [
  {
    opponent: "Bulgaria",
    date: "18/11/2025",
    competition: "UEFA Nations League C - Matchday 5",
    score: "2-1",
    result: "Loss",
    formation: "4-3-3",
    goalsFor: "Mikautadze 34'",
    goalsAgainst: "Despodov 12', Kraev 55'",
    yellows: "Kvekveskiri 44', Kashia 71'",
    players: {
      GK: [{ name: "Mamardashvili", num: 1, x: 0.08, y: 0.5, everPresent: true }],
      DEF: [
        { name: "Kakabadze", num: 2, x: 0.25, y: 0.85, pos: "RB", everPresent: true },
        { name: "Kashia", num: 4, x: 0.25, y: 0.6, pos: "CB" },
        { name: "Dvali", num: 14, x: 0.25, y: 0.38, pos: "CB" },
        { name: "Tsitaishvili", num: 18, x: 0.25, y: 0.15, pos: "LB" },
      ],
      MID: [
        { name: "Kvekveskiri", num: 8, x: 0.48, y: 0.62, everPresent: true },
        { name: "Kochorashvili", num: 6, x: 0.48, y: 0.38, everPresent: true },
        { name: "Chakvetadze", num: 10, x: 0.55, y: 0.5, subOut: 68, subBy: "Altunashvili" },
      ],
      FWD: [
        { name: "Kvaratskhelia", num: 77, x: 0.75, y: 0.22, everPresent: true },
        { name: "Mikautadze", num: 22, x: 0.75, y: 0.65, everPresent: true },
        { name: "Davitashvili", num: 7, x: 0.72, y: 0.82 },
      ],
    },
  },
  {
    opponent: "Israel",
    date: "26/03/2026",
    competition: "UEFA Nations League C - Matchday 6",
    score: "2-2",
    result: "Draw",
    formation: "4-4-2",
    goalsFor: "Mikautadze 23', Kvaratskhelia 55'",
    goalsAgainst: "Solomon 18', Abada 67'",
    yellows: "Dvali 38', Lochoshvili 65'",
    players: {
      GK: [{ name: "Mamardashvili", num: 1, x: 0.08, y: 0.5, everPresent: true }],
      DEF: [
        { name: "Kakabadze", num: 2, x: 0.25, y: 0.85, pos: "RB", everPresent: true },
        { name: "Kashia", num: 4, x: 0.25, y: 0.62, pos: "CB" },
        { name: "Lochoshvili", num: 3, x: 0.25, y: 0.38, pos: "CB" },
        { name: "Dvali", num: 14, x: 0.25, y: 0.15, pos: "LB" },
      ],
      MID: [
        { name: "Kvaratskhelia", num: 77, x: 0.48, y: 0.15, everPresent: true },
        { name: "Kochorashvili", num: 6, x: 0.48, y: 0.38, everPresent: true },
        { name: "Kvekveskiri", num: 8, x: 0.48, y: 0.62, everPresent: true },
        { name: "Mikautadze", num: 22, x: 0.48, y: 0.85, everPresent: true },
      ],
      FWD: [
        { name: "Kvilitaia", num: 9, x: 0.72, y: 0.35, subOut: 62, subBy: "Zazivadze" },
        { name: "Davitashvili", num: 7, x: 0.72, y: 0.65 },
      ],
    },
  },
  {
    opponent: "Lithuania",
    date: "29/03/2026",
    competition: "Friendly",
    score: "0-2",
    result: "Win",
    formation: "3-5-2",
    goalsFor: "Mikautadze 30', Chakvetadze 52'",
    goalsAgainst: "Clean Sheet",
    yellows: "Kvekveskiri 50'",
    players: {
      GK: [{ name: "Mamardashvili", num: 1, x: 0.08, y: 0.5, everPresent: true }],
      DEF: [
        { name: "Kakabadze", num: 2, x: 0.24, y: 0.78, pos: "CB", everPresent: true },
        { name: "Dvali", num: 14, x: 0.24, y: 0.5, pos: "CB" },
        { name: "Lochoshvili", num: 3, x: 0.24, y: 0.22, pos: "CB" },
      ],
      MID: [
        { name: "Tsitaishvili", num: 18, x: 0.42, y: 0.18, subOut: 75, subBy: "Lobzhanidze" },
        { name: "Kashia", num: 4, x: 0.38, y: 0.38 },
        { name: "Kochorashvili", num: 6, x: 0.48, y: 0.5, everPresent: true },
        { name: "Kvekveskiri", num: 8, x: 0.48, y: 0.65, everPresent: true, subOut: 65, subBy: "Altunashvili" },
        { name: "Chakvetadze", num: 10, x: 0.42, y: 0.82 },
      ],
      FWD: [
        { name: "Zazivadze", num: 11, x: 0.68, y: 0.35, subOut: 75, subBy: "Shengelia" },
        { name: "Mikautadze", num: 22, x: 0.68, y: 0.65, everPresent: true },
      ],
    },
  },
];

// ===== Stats Table =====
export const STATS_TABLE: StatRow[] = [
  { label: "Possession %", values: ["48%", "52%", "55%", "45%", "58%", "42%"] },
  { label: "Total Shots", values: ["12", "15", "14", "11", "16", "8"] },
  { label: "Shots on Target", values: ["5", "7", "6", "4", "8", "3"] },
  { label: "Pass Accuracy", values: ["82%", "78%", "85%", "80%", "88%", "75%"] },
  { label: "Corners", values: ["5", "6", "7", "4", "8", "3"] },
  { label: "Fouls", values: ["14", "12", "11", "15", "9", "13"] },
  { label: "Yellow Cards", values: ["2", "1", "2", "0", "1", "2"] },
  { label: "Tackles Won", values: ["18", "15", "20", "14", "22", "12"] },
  { label: "Aerial Duels Won", values: ["12", "14", "10", "16", "8", "18"] },
  { label: "xG", values: ["1.45", "1.82", "1.65", "1.30", "2.10", "0.85"] },
];

// ===== Squad Usage =====
export const SQUAD_USAGE: SquadPlayer[] = [
  { name: "Mamardashvili", position: "GK", age: 24, minutes: [90, 90, 90], status: "Regular" },
  { name: "Kakabadze", position: "RB", age: 27, minutes: [90, 90, 90], status: "Regular" },
  { name: "Kashia", position: "CB", age: 33, minutes: [90, 90, 0], status: "Rotation" },
  { name: "Dvali", position: "CB", age: 30, minutes: [90, 90, 90], status: "Regular" },
  { name: "Lochoshvili", position: "CB", age: 26, minutes: [0, 90, 90], status: "Rotation" },
  { name: "Tsitaishvili", position: "LB/LW", age: 23, minutes: [90, 0, 75], status: "Rotation" },
  { name: "Kvekveskiri", position: "CM", age: 28, minutes: [90, 90, 65], status: "Regular" },
  { name: "Kochorashvili", position: "CM", age: 25, minutes: [90, 90, 90], status: "Regular" },
  { name: "Chakvetadze", position: "AM", age: 25, minutes: [68, 0, 90], status: "Rotation" },
  { name: "Kvaratskhelia", position: "LW", age: 23, minutes: [90, 90, 0], status: "Regular" },
  { name: "Mikautadze", position: "ST", age: 24, minutes: [76, 90, 90], status: "Regular" },
  { name: "Davitashvili", position: "RW", age: 24, minutes: [90, 90, 0], status: "Regular" },
  { name: "Kvilitaia", position: "ST", age: 31, minutes: [0, 62, 0], status: "Bench" },
  { name: "Zazivadze", position: "ST", age: 22, minutes: [0, 0, 75], status: "Bench" },
  { name: "Altunashvili", position: "CM", age: 24, minutes: [22, 0, 25], status: "Bench" },
  { name: "Lobzhanidze", position: "LW", age: 28, minutes: [0, 0, 15], status: "Bench" },
  { name: "Shengelia", position: "ST", age: 35, minutes: [0, 0, 15], status: "Bench" },
];

// ===== Player Cards =====
export const PLAYER_CARDS: PlayerCard[] = [
  {
    name: "Mikautadze", position: "ST", age: 24,
    matches: [
      { opp: "vs Bulgaria", mins: 76, g: 1, a: 0, shots: "4/2", xg: 0.62, passPct: "82%", duels: "5/8", rating: 7.2 },
      { opp: "vs Israel", mins: 90, g: 1, a: 0, shots: "5/3", xg: 0.78, passPct: "78%", duels: "6/10", rating: 7.5 },
      { opp: "vs Lithuania", mins: 75, g: 1, a: 1, shots: "4/2", xg: 0.7, passPct: "85%", duels: "4/6", rating: 7.8 },
    ],
    avgRating: 7.5, trend: "+0.6",
  },
  {
    name: "Kvaratskhelia", position: "LW", age: 23,
    matches: [
      { opp: "vs Bulgaria", mins: 90, g: 0, a: 1, shots: "3/1", xg: 0.35, passPct: "88%", duels: "7/12", rating: 7.8 },
      { opp: "vs Israel", mins: 90, g: 1, a: 1, shots: "4/2", xg: 0.55, passPct: "90%", duels: "9/14", rating: 8.1 },
      { opp: "vs Lithuania", mins: null, g: null, a: null, shots: null, xg: null, passPct: null, duels: null, rating: null, note: "Not in squad" },
    ],
    avgRating: 7.5, trend: "+1.1",
  },
  {
    name: "Mamardashvili", position: "GK", age: 24, isGk: true,
    matches: [
      { opp: "vs Bulgaria", mins: 90, saves: 3, ga: 2, xga: 1.72, passPct: "75%" },
      { opp: "vs Israel", mins: 90, saves: 4, ga: 2, xga: 1.55, passPct: "80%" },
      { opp: "vs Lithuania", mins: 90, saves: 1, ga: 0, xga: 0.45, passPct: "85%" },
    ],
    avgRating: 7.2, trend: "+0.7",
  },
  {
    name: "Kochorashvili", position: "CM", age: 25,
    matches: [
      { opp: "vs Bulgaria", mins: 90, g: 0, a: 0, shots: "0/0", xg: 0.0, passPct: "89%", duels: "6/9", rating: 6.9 },
      { opp: "vs Israel", mins: 90, g: 0, a: 1, shots: "0/0", xg: 0.0, passPct: "91%", duels: "7/11", rating: 7.3 },
      { opp: "vs Lithuania", mins: 90, g: 0, a: 0, shots: "0/0", xg: 0.0, passPct: "92%", duels: "5/7", rating: 7.1 },
    ],
    avgRating: 7.1, trend: "+0.2",
  },
];

// ===== Radar Data =====
export const RADAR_CATEGORIES = ["Attacking", "Defending", "Passing", "Pressing", "Set Pieces", "Aerial"];

export const RADAR_DATASETS: RadarDataSet[] = [
  { label: "vs Bulgaria", values: [70, 62, 82, 60, 55, 50], color: "#E53935" },
  { label: "vs Israel", values: [73, 68, 75, 67, 62, 58], color: "#42A5F5" },
  { label: "vs Lithuania", values: [78, 75, 88, 72, 65, 60], color: "#66BB6A" },
  { label: "Opponents Avg", values: [65, 70, 72, 68, 58, 62], color: "#8B949E", dashed: true },
];

// ===== Text Content =====
export const TACTICAL_SUMMARY = [
  "Georgia demonstrated tactical flexibility across three matches, deploying 4-3-3, 4-4-2, and 3-5-2 formations.",
  "The team showed progressive improvement in possession retention, climbing from 48% against Bulgaria to 58% against Lithuania.",
  "Defensive organization improved significantly, culminating in a clean sheet against Lithuania after conceding 2 goals in each of the first two matches.",
  "Kvaratskhelia and Mikautadze formed the primary attacking axis, combining for 5 goals and 3 assists across the period.",
  "Transition play was most effective in the 4-3-3 system, with quick vertical passes bypassing the midfield press.",
  "Set-piece vulnerability was evident in Match 1, with both goals conceded from dead-ball situations.",
];

export const KEY_TAKEAWAYS = [
  "The 3-5-2 formation produced the best defensive record (clean sheet) and highest possession (58%).",
  "Mikautadze is the most consistent performer with goals in all three matches and a rising rating trend (+0.6).",
  "Kvaratskhelia's absence in Match 3 did not significantly impact attacking output, suggesting improved squad depth.",
  "Mamardashvili's save percentage improved from 60% to 100% across the three matches.",
  "Midfield control improved with Kochorashvili-Kvekveskiri partnership averaging 90%+ pass accuracy.",
  "Recommendation: The 3-5-2 system offers the best balance and should be the primary setup going forward.",
];

// ===== Helpers =====
export function getRatingColor(rating: number | null | undefined): string {
  if (rating == null) return "text-report-gray";
  if (rating >= 8.0) return "text-green-500";
  if (rating >= 7.0) return "text-lime-500";
  if (rating >= 6.5) return "text-amber-400";
  if (rating >= 6.0) return "text-orange-500";
  return "text-red-500";
}

export function getRatingBg(rating: number | null | undefined): string {
  if (rating == null) return "bg-report-gray/20";
  if (rating >= 8.0) return "bg-green-500/20";
  if (rating >= 7.0) return "bg-lime-500/20";
  if (rating >= 6.5) return "bg-amber-400/20";
  if (rating >= 6.0) return "bg-orange-500/20";
  return "bg-red-500/20";
}

export function getResultColor(result: Match["result"]): string {
  if (result === "Win") return "text-report-green";
  if (result === "Loss") return "text-report-accent";
  return "text-report-gold";
}

export function getAllPlayers(match: Match): Player[] {
  const { GK, DEF, MID, FWD } = match.players;
  return [...GK, ...DEF, ...MID, ...FWD];
}
