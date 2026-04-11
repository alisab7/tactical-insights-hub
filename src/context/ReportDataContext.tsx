import { createContext, useContext, useState, type ReactNode } from "react";
import type { ParsedMatchData } from "@/lib/file-parser";
import {
  MATCHES,
  STATS_TABLE,
  SQUAD_USAGE,
  PLAYER_CARDS,
  RADAR_CATEGORIES,
  RADAR_DATASETS,
  TACTICAL_SUMMARY,
  KEY_TAKEAWAYS,
  type Match,
  type StatRow,
  type SquadPlayer,
  type PlayerCard,
  type RadarDataSet,
} from "@/data/match-data";
import { generateAnalysis } from "@/server/generate-analysis";

export interface ReportData {
  teamName: string;
  matches: Match[];
  stats: StatRow[];
  squadUsage: SquadPlayer[];
  playerCards: PlayerCard[];
  radarCategories: string[];
  radarDatasets: RadarDataSet[];
  tacticalSummary: string[];
  keyTakeaways: string[];
}

interface ReportDataContextType {
  reportData: ReportData;
  setReportData: (data: ReportData) => void;
  setFromParsed: (parsed: ParsedMatchData, teamName?: string) => void;
  isCustomData: boolean;
  isAnalysisLoading: boolean;
}

const defaultData: ReportData = {
  teamName: "Georgia",
  matches: MATCHES,
  stats: STATS_TABLE,
  squadUsage: SQUAD_USAGE,
  playerCards: PLAYER_CARDS,
  radarCategories: RADAR_CATEGORIES,
  radarDatasets: RADAR_DATASETS,
  tacticalSummary: TACTICAL_SUMMARY,
  keyTakeaways: KEY_TAKEAWAYS,
};

const ReportDataContext = createContext<ReportDataContextType | null>(null);

export function ReportDataProvider({ children }: { children: ReactNode }) {
  const [reportData, setReportData] = useState<ReportData>(defaultData);
  const [isCustomData, setIsCustomData] = useState(false);
  const [isAnalysisLoading, setIsAnalysisLoading] = useState(false);

  const setFromParsed = (parsed: ParsedMatchData, teamName = "Poland") => {
    const radarCategories = ["Possession", "xG", "Shots", "Pass Acc", "Duels Won", "Interceptions"];
    const radarDatasets = buildRadarDatasets(parsed, radarCategories);
    const playerCards = buildPlayerCards(parsed);

    // Compute "ever present" (constant starter) dynamically
    const matchCount = parsed.matches.length;
    const starterCounts = new Map<string, number>();
    for (const m of parsed.matches) {
      const allStarters = [...m.players.GK, ...m.players.DEF, ...m.players.MID, ...m.players.FWD];
      for (const p of allStarters) {
        starterCounts.set(p.name, (starterCounts.get(p.name) || 0) + 1);
      }
    }
    // Mark everPresent on each match's players
    for (const m of parsed.matches) {
      for (const group of [m.players.GK, m.players.DEF, m.players.MID, m.players.FWD]) {
        for (const p of group) {
          p.everPresent = (starterCounts.get(p.name) || 0) >= matchCount;
        }
      }
    }

    // Set initial data with placeholder analysis
    const initialData: ReportData = {
      teamName,
      matches: parsed.matches,
      stats: parsed.stats,
      squadUsage: parsed.squadUsage,
      playerCards,
      radarCategories,
      radarDatasets,
      tacticalSummary: ["Generating tactical analysis..."],
      keyTakeaways: ["Generating key takeaways..."],
    };

    setReportData(initialData);
    setIsCustomData(true);
    setIsAnalysisLoading(true);

    // Call AI analysis asynchronously
    const analysisInput = {
      teamName,
      matches: parsed.matches.map(m => ({
        opponent: m.opponent,
        score: m.score,
        result: m.result,
        formation: m.formation,
        date: m.date,
        competition: m.competition,
        playerCount: [...m.players.GK, ...m.players.DEF, ...m.players.MID, ...m.players.FWD].length,
      })),
      stats: parsed.stats.map(s => ({ label: s.label, values: [...s.values] })),
      squadSize: parsed.squadUsage.length || parsed.matches.reduce((acc, m) =>
        acc + [...m.players.GK, ...m.players.DEF, ...m.players.MID, ...m.players.FWD].length, 0),
    };

    generateAnalysis({ data: analysisInput })
      .then((result) => {
        setReportData(prev => ({
          ...prev,
          tacticalSummary: result.tacticalSummary,
          keyTakeaways: result.keyTakeaways,
        }));
      })
      .catch((err) => {
        console.error("Analysis generation failed:", err);
        // Keep the placeholder text but update with basic info
        setReportData(prev => ({
          ...prev,
          tacticalSummary: generateBasicSummary(parsed, teamName),
          keyTakeaways: generateBasicTakeaways(parsed, teamName),
        }));
      })
      .finally(() => {
        setIsAnalysisLoading(false);
      });
  };

  return (
    <ReportDataContext.Provider value={{ reportData, setReportData, setFromParsed, isCustomData, isAnalysisLoading }}>
      {children}
    </ReportDataContext.Provider>
  );
}

export function useReportData() {
  const ctx = useContext(ReportDataContext);
  if (!ctx) throw new Error("useReportData must be used within ReportDataProvider");
  return ctx;
}

// === Radar normalization with proper benchmarks ===

// Benchmarks based on typical international match ranges
const RADAR_BENCHMARKS: Record<string, { min: number; max: number }> = {
  "Possession": { min: 25, max: 75 },
  "xG": { min: 0, max: 3.5 },
  "Shots": { min: 3, max: 25 },
  "Pass Acc": { min: 60, max: 95 },
  "Duels Won": { min: 30, max: 70 },
  "Interceptions": { min: 2, max: 20 },
};

function normalizeValue(raw: number, metric: string): number {
  const bench = RADAR_BENCHMARKS[metric];
  if (!bench) return Math.min(100, raw);
  const normalized = ((raw - bench.min) / (bench.max - bench.min)) * 100;
  return Math.max(0, Math.min(100, Math.round(normalized)));
}

function buildRadarDatasets(parsed: ParsedMatchData, categories: string[]): RadarDataSet[] {
  const colors = ["#E53935", "#42A5F5", "#66BB6A", "#FFA726", "#AB47BC"];

  return parsed.matches.map((m, i) => {
    const possVal = extractNum(parsed.stats, "Possession", i * 2);
    const xgVal = extractNumFloat(parsed.stats, "xG", i * 2);
    const shotVal = extractNum(parsed.stats, "Shots", i * 2);
    const passAccVal = extractNumFloat(parsed.stats, "Pass Accuracy", i * 2);
    const duelVal = extractNum(parsed.stats, "Duels", i * 2);
    const interceptVal = extractNum(parsed.stats, "Interceptions", i * 2);

    return {
      label: `vs ${m.opponent}`,
      values: [
        normalizeValue(possVal, "Possession"),
        normalizeValue(xgVal, "xG"),
        normalizeValue(shotVal, "Shots"),
        normalizeValue(passAccVal, "Pass Acc"),
        normalizeValue(duelVal, "Duels Won"),
        normalizeValue(interceptVal, "Interceptions"),
      ],
      color: colors[i % colors.length],
    };
  });
}

function extractNum(stats: StatRow[], keyword: string, colIdx: number): number {
  const row = stats.find(s => s.label.toLowerCase().includes(keyword.toLowerCase()));
  if (!row) return 0;
  const raw = row.values[colIdx] || "0";
  const val = parseFloat(raw.replace("%", ""));
  return isNaN(val) ? 0 : val;
}

function extractNumFloat(stats: StatRow[], keyword: string, colIdx: number): number {
  const row = stats.find(s => s.label.toLowerCase().includes(keyword.toLowerCase()));
  if (!row) return 0;
  const raw = row.values[colIdx] || "0";
  const val = parseFloat(raw.replace("%", ""));
  return isNaN(val) ? 0 : val;
}

// === Player Cards Builder ===

function buildPlayerCards(parsed: ParsedMatchData): PlayerCard[] {
  const playerMap = new Map<string, { position: string; matches: { opp: string; mins: number }[] }>();

  parsed.matches.forEach(m => {
    const allPlayers = [...m.players.GK, ...m.players.DEF, ...m.players.MID, ...m.players.FWD];
    allPlayers.forEach(p => {
      if (!playerMap.has(p.name)) {
        playerMap.set(p.name, { position: p.pos || "MID", matches: [] });
      }
      const entry = playerMap.get(p.name)!;
      entry.matches.push({ opp: `vs ${m.opponent}`, mins: p.subOut || 90 });
    });
  });

  const cards: PlayerCard[] = [];
  playerMap.forEach((data, name) => {
    const isGk = data.position === "GK" || data.position === "GKP";
    cards.push({
      name,
      position: data.position,
      age: 0,
      isGk,
      matches: data.matches.map(m => ({
        opp: m.opp,
        mins: m.mins,
        ...(isGk ? { saves: 0, ga: 0, xga: 0, passPct: "—" } : { g: 0, a: 0, shots: "—", xg: 0, passPct: "—", duels: "—", rating: null }),
      })),
      avgRating: 0,
      trend: "—",
    });
  });

  return cards;
}

// === Fallback text generators ===

function generateBasicSummary(parsed: ParsedMatchData, team: string): string[] {
  const formations = [...new Set(parsed.matches.map(m => m.formation))];
  const wins = parsed.matches.filter(m => m.result === "Win").length;
  const draws = parsed.matches.filter(m => m.result === "Draw").length;
  const losses = parsed.matches.filter(m => m.result === "Loss").length;
  const lines: string[] = [];
  lines.push(`${team} played ${parsed.matches.length} matches using ${formations.length > 1 ? `multiple formations (${formations.join(", ")})` : `a ${formations[0]} formation`}.`);
  lines.push(`Record: ${wins}W ${draws}D ${losses}L.`);
  parsed.matches.forEach(m => lines.push(`vs ${m.opponent} (${m.formation}): ${m.score} — ${m.result}.`));
  return lines;
}

function generateBasicTakeaways(parsed: ParsedMatchData, team: string): string[] {
  const lines: string[] = [];
  const formations = [...new Set(parsed.matches.map(m => m.formation))];
  if (formations.length > 1) lines.push(`Tactical flexibility: ${formations.join(", ")}.`);
  const wins = parsed.matches.filter(m => m.result === "Win");
  if (wins.length > 0) lines.push(`${wins.length} win(s): ${wins.map(w => `vs ${w.opponent} (${w.score})`).join(", ")}.`);
  lines.push(`${parsed.matches.length} matches analysed.`);
  return lines;
}
