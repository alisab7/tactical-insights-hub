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

  // Try Wyscout TeamStats format first (single sheet with paired rows)
  const teamStatsSheet = findSheet(workbook, sheetNames, ["teamstats", "team stats", "team_stats"]);
  if (teamStatsSheet) {
    return parseWyscoutTeamStats(teamStatsSheet);
  }

  // Try multi-sheet format
  const matchSheet = findSheet(workbook, sheetNames, ["match info", "matches", "match", "info"]);
  const playerSheet = findSheet(workbook, sheetNames, ["players", "player", "lineup", "lineups", "formation"]);
  const statsSheet = findSheet(workbook, sheetNames, ["stats", "statistics", "match stats"]);
  const squadSheet = findSheet(workbook, sheetNames, ["squad usage", "squad", "usage", "minutes"]);

  if (!matchSheet && !playerSheet) {
    if (workbook.SheetNames.length === 1) {
      return parseSingleSheet(workbook.Sheets[workbook.SheetNames[0]]);
    }
    throw new Error(
      "Could not find expected sheets. Please include sheets named 'Match Info', 'Players', 'Stats', 'Squad Usage', or a Wyscout 'TeamStats' sheet."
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

// ===== Wyscout TeamStats Parser =====

function parseWyscoutTeamStats(sheet: XLSX.WorkSheet): ParsedMatchData {
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { header: 1 }) as unknown[][];

  if (rows.length < 4) {
    throw new Error("TeamStats sheet has too few rows.");
  }

  const headers = (rows[0] as (string | undefined)[]).map((h) => (h ? String(h).trim() : ""));

  // Helper to get column index by keyword search
  const colIdx = (keyword: string): number => {
    return headers.findIndex((h) => h.toLowerCase().includes(keyword.toLowerCase()));
  };

  const dateCol = colIdx("Date");
  const matchCol = colIdx("Match");
  const compCol = colIdx("Competition");
  const teamCol = colIdx("Team");
  const schemeCol = colIdx("Scheme");
  const goalsCol = colIdx("Goals");
  const xgCol = colIdx("xG");
  const shotsCol = colIdx("Shots");
  const passesCol = colIdx("Passes");
  const possCol = colIdx("Possession");
  const duelsCol = headers.findIndex((h) => h === "Duels / won");
  const cornersCol = colIdx("Corners");
  const foulsCol = colIdx("Fouls");
  const yellowCol = colIdx("Yellow");
  const redCol = colIdx("Red");
  const offsidesCol = colIdx("Offsides");
  const concededCol = colIdx("Conceded");
  const aerialCol = colIdx("Aerial");
  const interceptCol = colIdx("Interceptions");
  const crossesCol = colIdx("Crosses / accurate");
  const ppdaCol = colIdx("PPDA");

  // Skip header row (0) and label rows (1=Poland, 2=Opponents)
  // Data rows start at index 3, paired: team row then opponent row
  const dataRows = rows.slice(3).filter((r) => {
    // Skip completely empty rows
    return r.some((v) => v !== null && v !== undefined && v !== "");
  });

  // Group into match pairs: each match has a team row (with Date filled) followed by opponent row
  const matches: Match[] = [];
  const teamName = "Poland"; // from context
  let i = 0;

  while (i < dataRows.length) {
    const row = dataRows[i];
    const dateVal = row[dateCol];

    if (dateVal) {
      // This is the team row
      const teamRow = row;
      const oppRow = i + 1 < dataRows.length ? dataRows[i + 1] : null;

      // Parse match info from the "Match" column (e.g., "Sweden - Poland 3:2")
      const matchStr = String(teamRow[matchCol] || "");
      const matchParts = matchStr.match(/^(.+?)\s*-\s*(.+?)\s+(\d+):(\d+)$/);

      let opponent = "";
      let scoreStr = "";
      let goalsForCount = 0;
      let goalsAgainstCount = 0;

      if (matchParts) {
        const team1 = matchParts[1].trim();
        const team2 = matchParts[2].trim();
        const score1 = parseInt(matchParts[3]);
        const score2 = parseInt(matchParts[4]);

        if (team1.toLowerCase().includes(teamName.toLowerCase())) {
          opponent = team2;
          goalsForCount = score1;
          goalsAgainstCount = score2;
        } else {
          opponent = team1;
          goalsForCount = score2;
          goalsAgainstCount = score1;
        }
        scoreStr = `${goalsForCount}-${goalsAgainstCount}`;
      } else {
        opponent = matchStr || "Unknown";
        const g = num(teamRow[goalsCol]);
        const cg = oppRow ? num(oppRow[goalsCol]) : 0;
        goalsForCount = g;
        goalsAgainstCount = cg;
        scoreStr = `${g}-${cg}`;
      }

      const result: Match["result"] =
        goalsForCount > goalsAgainstCount ? "Win" : goalsForCount < goalsAgainstCount ? "Loss" : "Draw";

      const formation = String(teamRow[schemeCol] || "4-4-2").replace(/\s*\([\d.%]+\)\s*$/, "");
      const dateStr = formatDate(dateVal);

      matches.push({
        opponent,
        date: dateStr,
        competition: String(teamRow[compCol] || ""),
        score: scoreStr,
        result,
        formation,
        goalsFor: String(goalsForCount),
        goalsAgainst: String(goalsAgainstCount),
        yellows: String(teamRow[yellowCol] ?? "0"),
        players: { GK: [], DEF: [], MID: [], FWD: [] },
      });

      i += 2; // Skip team + opponent row
    } else {
      i++;
    }
  }

  if (matches.length === 0) {
    throw new Error("No matches found in TeamStats sheet.");
  }

  // Build stats table from paired rows
  // We need GEO/OPP values for up to 3 matches (6 columns)
  const statMetrics = [
    { label: "Possession %", extract: (r: unknown[]) => `${num(r[possCol])}%` },
    { label: "Goals", extract: (r: unknown[]) => String(num(r[goalsCol])) },
    { label: "xG", extract: (r: unknown[]) => String(numF(r[xgCol])) },
    { label: "Total Shots", extract: (r: unknown[]) => String(num(r[shotsCol])) },
    { label: "Shots on Target", extract: (r: unknown[]) => String(num(r[shotsCol + 1])) },
    { label: "Passes", extract: (r: unknown[]) => String(num(r[passesCol])) },
    { label: "Pass Accuracy", extract: (r: unknown[]) => `${numF(r[passesCol + 2])}%` },
    { label: "Duels Won", extract: (r: unknown[]) => duelsCol >= 0 ? String(num(r[duelsCol + 1])) : "0" },
    { label: "Corners", extract: (r: unknown[]) => cornersCol >= 0 ? String(num(r[cornersCol])) : "0" },
    { label: "Fouls", extract: (r: unknown[]) => foulsCol >= 0 ? String(num(r[foulsCol])) : "0" },
    { label: "Yellow Cards", extract: (r: unknown[]) => yellowCol >= 0 ? String(num(r[yellowCol])) : "0" },
    { label: "Offsides", extract: (r: unknown[]) => offsidesCol >= 0 ? String(num(r[offsidesCol])) : "0" },
    { label: "Aerial Duels Won", extract: (r: unknown[]) => aerialCol >= 0 ? String(num(r[aerialCol + 1])) : "0" },
    { label: "Interceptions", extract: (r: unknown[]) => interceptCol >= 0 ? String(num(r[interceptCol])) : "0" },
    { label: "PPDA", extract: (r: unknown[]) => ppdaCol >= 0 ? String(numF(r[ppdaCol])) : "0" },
  ];

  // Re-parse data rows to get paired rows for stats
  const matchPairs: { team: unknown[]; opp: unknown[] }[] = [];
  let j = 0;
  const filteredRows = rows.slice(3).filter((r) => r.some((v) => v !== null && v !== undefined && v !== ""));
  while (j < filteredRows.length) {
    const row = filteredRows[j];
    if (row[dateCol]) {
      matchPairs.push({
        team: row,
        opp: j + 1 < filteredRows.length ? filteredRows[j + 1] : [],
      });
      j += 2;
    } else {
      j++;
    }
  }

  // Take last 3 matches for stats (to fit the 6-column format)
  const recentPairs = matchPairs.slice(0, 3);

  const stats: StatRow[] = statMetrics.map((metric) => {
    const values: string[] = [];
    for (const pair of recentPairs) {
      values.push(metric.extract(pair.team));
      values.push(metric.extract(pair.opp));
    }
    // Pad to 6 if fewer than 3 matches
    while (values.length < 6) values.push("0");
    return {
      label: metric.label,
      values: values.slice(0, 6) as [string, string, string, string, string, string],
    };
  });

  return { matches, stats, squadUsage: [] };
}

function num(v: unknown): number {
  if (v == null) return 0;
  const n = Number(v);
  return isNaN(n) ? 0 : Math.round(n);
}

function numF(v: unknown): number {
  if (v == null) return 0;
  const n = Number(v);
  return isNaN(n) ? 0 : Math.round(n * 100) / 100;
}

function formatDate(v: unknown): string {
  if (v instanceof Date) {
    return v.toLocaleDateString("en-GB");
  }
  if (typeof v === "number") {
    // Excel serial date
    const d = new Date((v - 25569) * 86400000);
    return d.toLocaleDateString("en-GB");
  }
  return String(v || "");
}

// ===== Original parsers (kept for other formats) =====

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

  const cols = Object.keys(rows[0]).map((c) => c.toLowerCase());

  // Check for Wyscout-like format with "Match" column
  const hasMatch = cols.some((c) => c === "match");
  if (hasMatch) {
    return parseWyscoutTeamStats(sheet);
  }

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

  throw new Error("Could not determine the data format. Please use a Wyscout TeamStats export or the expected sheet structure.");
}
