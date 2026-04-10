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

  const setFromParsed = (parsed: ParsedMatchData, teamName = "Poland") => {
    // Generate radar data from stats
    const radarCategories = ["Possession", "Shooting", "Passing", "Duels", "Set Pieces", "Defence"];
    const radarDatasets: RadarDataSet[] = parsed.matches.map((m, i) => {
      const colors = ["#E53935", "#42A5F5", "#66BB6A", "#FFA726", "#AB47BC"];
      // Extract values from stats for this match
      const possVal = extractNumFromStats(parsed.stats, "Possession", i * 2);
      const shotVal = extractNumFromStats(parsed.stats, "Shots", i * 2);
      const passVal = extractNumFromStats(parsed.stats, "Pass Accuracy", i * 2);
      const duelVal = extractNumFromStats(parsed.stats, "Duels", i * 2);
      const cornerVal = extractNumFromStats(parsed.stats, "Corners", i * 2);
      const interceptVal = extractNumFromStats(parsed.stats, "Interceptions", i * 2);

      return {
        label: `vs ${m.opponent}`,
        values: [possVal, shotVal, passVal, duelVal, cornerVal, interceptVal].map(v => Math.min(100, v)),
        color: colors[i % colors.length],
      };
    });

    // Generate tactical summary from match data
    const tacticalSummary = generateTacticalSummary(parsed, teamName);
    const keyTakeaways = generateKeyTakeaways(parsed, teamName);

    // Build player cards from match player data
    const playerCards = buildPlayerCards(parsed);

    setReportData({
      teamName,
      matches: parsed.matches,
      stats: parsed.stats,
      squadUsage: parsed.squadUsage,
      playerCards,
      radarCategories,
      radarDatasets,
      tacticalSummary,
      keyTakeaways,
    });
    setIsCustomData(true);
  };

  return (
    <ReportDataContext.Provider value={{ reportData, setReportData, setFromParsed, isCustomData }}>
      {children}
    </ReportDataContext.Provider>
  );
}

export function useReportData() {
  const ctx = useContext(ReportDataContext);
  if (!ctx) throw new Error("useReportData must be used within ReportDataProvider");
  return ctx;
}

// === Helpers ===

function extractNumFromStats(stats: StatRow[], keyword: string, colIdx: number): number {
  const row = stats.find(s => s.label.toLowerCase().includes(keyword.toLowerCase()));
  if (!row) return 50;
  const val = parseFloat(row.values[colIdx] || "0");
  return isNaN(val) ? 50 : val;
}

function generateTacticalSummary(parsed: ParsedMatchData, team: string): string[] {
  const formations = [...new Set(parsed.matches.map(m => m.formation))];
  const results = parsed.matches.map(m => m.result);
  const wins = results.filter(r => r === "Win").length;
  const draws = results.filter(r => r === "Draw").length;
  const losses = results.filter(r => r === "Loss").length;

  const lines: string[] = [];
  lines.push(`${team} played ${parsed.matches.length} matches using ${formations.length > 1 ? `multiple formations (${formations.join(", ")})` : `a ${formations[0]} formation`}.`);
  lines.push(`Record: ${wins}W ${draws}D ${losses}L across the analysed period.`);

  if (parsed.stats.length > 0) {
    const possRow = parsed.stats.find(s => s.label.includes("Possession"));
    if (possRow) {
      const avgPoss = parsed.matches.map((_, i) => parseFloat(possRow.values[i * 2] || "0")).filter(v => !isNaN(v));
      if (avgPoss.length > 0) {
        const avg = (avgPoss.reduce((a, b) => a + b, 0) / avgPoss.length).toFixed(0);
        lines.push(`Average possession was ${avg}% across the period.`);
      }
    }
  }

  parsed.matches.forEach(m => {
    lines.push(`vs ${m.opponent} (${m.formation}): ${m.score} — ${m.result}.`);
  });

  return lines;
}

function generateKeyTakeaways(parsed: ParsedMatchData, team: string): string[] {
  const lines: string[] = [];
  const formations = parsed.matches.map(m => m.formation);
  const uniqueFormations = [...new Set(formations)];

  if (uniqueFormations.length > 1) {
    lines.push(`Tactical flexibility demonstrated with ${uniqueFormations.length} different formations: ${uniqueFormations.join(", ")}.`);
  }

  const wins = parsed.matches.filter(m => m.result === "Win");
  if (wins.length > 0) {
    lines.push(`${wins.length} win(s) recorded: ${wins.map(w => `vs ${w.opponent} (${w.score})`).join(", ")}.`);
  }

  const cleanSheets = parsed.matches.filter(m => m.score.split("-")[1] === "0");
  if (cleanSheets.length > 0) {
    lines.push(`${cleanSheets.length} clean sheet(s) kept.`);
  }

  lines.push(`${parsed.matches.length} matches analysed with ${parsed.stats.length} statistical metrics tracked.`);

  if (parsed.squadUsage.length > 0) {
    lines.push(`Squad of ${parsed.squadUsage.length} players utilised across the period.`);
  }

  return lines;
}

function buildPlayerCards(parsed: ParsedMatchData): PlayerCard[] {
  // Collect all unique players across matches
  const playerMap = new Map<string, { position: string; matches: { opp: string; mins: number }[] }>();

  parsed.matches.forEach(m => {
    const allPlayers = [...m.players.GK, ...m.players.DEF, ...m.players.MID, ...m.players.FWD];
    allPlayers.forEach(p => {
      if (!playerMap.has(p.name)) {
        playerMap.set(p.name, {
          position: p.pos || "MID",
          matches: [],
        });
      }
      const entry = playerMap.get(p.name)!;
      entry.matches.push({ opp: `vs ${m.opponent}`, mins: p.subOut || 90 });
    });
  });

  // Convert to PlayerCard format
  const cards: PlayerCard[] = [];
  playerMap.forEach((data, name) => {
    const isGk = data.position === "GK" || data.position === "GKP";
    cards.push({
      name,
      position: data.position,
      age: 0, // Not available from parsed data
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
