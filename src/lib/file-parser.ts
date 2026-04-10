import * as XLSX from "xlsx";
import type { Match, StatRow, SquadPlayer, Player } from "@/data/match-data";

export interface ParsedMatchData {
  matches: Match[];
  stats: StatRow[];
  squadUsage: SquadPlayer[];
}

export async function parseExcelFile(file: File): Promise<ParsedMatchData> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });

  const sheetNames = workbook.SheetNames.map((s) => s.toLowerCase());

  // Try to find relevant sheets
  const matchSheet = findSheet(workbook, sheetNames, ["match info", "matches", "match", "info"]);
  const playerSheet = findSheet(workbook, sheetNames, ["players", "player", "lineup", "lineups", "formation"]);
  const statsSheet = findSheet(workbook, sheetNames, ["stats", "statistics", "match stats"]);
  const squadSheet = findSheet(workbook, sheetNames, ["squad usage", "squad", "usage", "minutes"]);

  if (!matchSheet && !playerSheet) {
    // Try single-sheet format
    if (workbook.SheetNames.length === 1) {
      return parseSingleSheet(workbook.Sheets[workbook.SheetNames[0]]);
    }
    throw new Error(
      "Could not find expected sheets. Please include sheets named 'Match Info', 'Players', 'Stats', and/or 'Squad Usage'."
    );
  }

  const matches = matchSheet ? parseMatchSheet(matchSheet, playerSheet) : [];
  const stats = statsSheet ? parseStatsSheet(statsSheet) : [];
  const squadUsage = squadSheet ? parseSquadSheet(squadSheet) : [];

  if (matches.length === 0) {
    throw new Error("No match data found. Check that your 'Match Info' sheet has Opponent, Date, Score columns.");
  }

  return { matches, stats, squadUsage };
}

function findSheet(
  wb: XLSX.WorkBook,
  lowerNames: string[],
  candidates: string[]
): XLSX.WorkSheet | null {
  for (const candidate of candidates) {
    const idx = lowerNames.indexOf(candidate);
    if (idx !== -1) return wb.Sheets[wb.SheetNames[idx]];
  }
  return null;
}

function parseMatchSheet(sheet: XLSX.WorkSheet, playerSheet: XLSX.WorkSheet | null): Match[] {
  const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);
  const playerRows = playerSheet
    ? XLSX.utils.sheet_to_json<Record<string, string>>(playerSheet)
    : [];

  return rows.map((row) => {
    const opponent = row["Opponent"] || row["opponent"] || "Unknown";
    const matchPlayers = playerRows.filter(
      (p) => (p["Match"] || p["match"] || "").toLowerCase().includes(opponent.toLowerCase())
    );

    const players = groupPlayers(matchPlayers);

    return {
      opponent,
      date: String(row["Date"] || row["date"] || ""),
      competition: String(row["Competition"] || row["competition"] || ""),
      score: String(row["Score"] || row["score"] || "0-0"),
      result: (row["Result"] || row["result"] || "Draw") as Match["result"],
      formation: String(row["Formation"] || row["formation"] || "4-4-2"),
      goalsFor: String(row["Goals For"] || row["goals_for"] || ""),
      goalsAgainst: String(row["Goals Against"] || row["goals_against"] || ""),
      yellows: String(row["Yellow Cards"] || row["yellows"] || ""),
      players,
    };
  });
}

function groupPlayers(rows: Record<string, string>[]): Match["players"] {
  const groups: Match["players"] = { GK: [], DEF: [], MID: [], FWD: [] };

  rows.forEach((r) => {
    const group = (r["Group"] || r["group"] || "MID").toUpperCase() as keyof typeof groups;
    const player: Player = {
      name: r["Name"] || r["name"] || "Unknown",
      num: parseInt(r["Number"] || r["number"] || "0") || null,
      x: parseFloat(r["X"] || r["x"] || "0.5"),
      y: parseFloat(r["Y"] || r["y"] || "0.5"),
      pos: r["Position"] || r["position"],
      everPresent: (r["Ever Present"] || r["ever_present"] || "").toLowerCase() === "true",
      subOut: r["Sub Out"] || r["sub_out"] ? parseInt(r["Sub Out"] || r["sub_out"]) : undefined,
      subBy: r["Sub By"] || r["sub_by"] || undefined,
    };
    if (groups[group]) {
      groups[group].push(player);
    } else {
      groups.MID.push(player);
    }
  });

  return groups;
}

function parseStatsSheet(sheet: XLSX.WorkSheet): StatRow[] {
  const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);
  return rows.map((r) => ({
    label: r["Metric"] || r["metric"] || r["Stat"] || "",
    values: [
      String(r["GEO1"] || r["geo1"] || "0"),
      String(r["OPP1"] || r["opp1"] || "0"),
      String(r["GEO2"] || r["geo2"] || "0"),
      String(r["OPP2"] || r["opp2"] || "0"),
      String(r["GEO3"] || r["geo3"] || "0"),
      String(r["OPP3"] || r["opp3"] || "0"),
    ] as [string, string, string, string, string, string],
  }));
}

function parseSquadSheet(sheet: XLSX.WorkSheet): SquadPlayer[] {
  const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);
  return rows.map((r) => ({
    name: r["Player"] || r["Name"] || r["player"] || r["name"] || "",
    position: r["Position"] || r["Pos"] || r["position"] || "",
    age: parseInt(r["Age"] || r["age"] || "0") || 0,
    minutes: [
      parseInt(r["Match1"] || r["match1"] || r["M1"] || "0") || 0,
      parseInt(r["Match2"] || r["match2"] || r["M2"] || "0") || 0,
      parseInt(r["Match3"] || r["match3"] || r["M3"] || "0") || 0,
    ] as [number, number, number],
    status: (r["Status"] || r["status"] || "Regular") as SquadPlayer["status"],
  }));
}

function parseSingleSheet(sheet: XLSX.WorkSheet): ParsedMatchData {
  const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);
  if (rows.length === 0) throw new Error("The uploaded file is empty.");

  // Try to detect if it's match data by looking for common column names
  const cols = Object.keys(rows[0]).map((c) => c.toLowerCase());
  const hasOpponent = cols.some((c) => c.includes("opponent"));

  if (hasOpponent) {
    const matches = rows.map((r) => ({
      opponent: r["Opponent"] || r["opponent"] || "Unknown",
      date: String(r["Date"] || r["date"] || ""),
      competition: String(r["Competition"] || r["competition"] || ""),
      score: String(r["Score"] || r["score"] || "0-0"),
      result: (r["Result"] || r["result"] || "Draw") as Match["result"],
      formation: String(r["Formation"] || r["formation"] || "4-4-2"),
      goalsFor: String(r["Goals For"] || r["goals_for"] || ""),
      goalsAgainst: String(r["Goals Against"] || r["goals_against"] || ""),
      yellows: String(r["Yellow Cards"] || r["yellows"] || ""),
      players: { GK: [], DEF: [], MID: [], FWD: [] },
    }));
    return { matches, stats: [], squadUsage: [] };
  }

  throw new Error("Could not determine the data format. Please use the expected sheet structure.");
}
