import * as XLSX from "xlsx";
import type { Match, StatRow, SquadPlayer, Player } from "@/data/match-data";
import formationLayouts from "@/data/formation-layouts.json";

export interface ParsedMatchData {
  matches: Match[];
  stats: StatRow[];
  squadUsage: SquadPlayer[];
}

// ===== Public API =====

export async function parseExcelFile(file: File, teamName = ""): Promise<ParsedMatchData> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: "array" });
  const sheetNames = workbook.SheetNames.map((s) => s.toLowerCase());

  const teamStatsSheet = findSheet(workbook, sheetNames, ["teamstats", "team stats", "team_stats"]);
  if (teamStatsSheet) {
    return parseWyscoutTeamStats(teamStatsSheet, teamName);
  }

  const matchSheet = findSheet(workbook, sheetNames, ["match info", "matches", "match", "info"]);
  const playerSheet = findSheet(workbook, sheetNames, ["players", "player", "lineup", "lineups", "formation"]);
  const statsSheet = findSheet(workbook, sheetNames, ["stats", "statistics", "match stats"]);
  const squadSheet = findSheet(workbook, sheetNames, ["squad usage", "squad", "usage", "minutes"]);

  if (!matchSheet && !playerSheet) {
    if (workbook.SheetNames.length === 1) {
      return parseSingleSheet(workbook.Sheets[workbook.SheetNames[0]], teamName);
    }
    throw new Error(
      "Could not find expected sheets. Please include a Wyscout 'TeamStats' sheet, or sheets named 'Match Info', 'Players', 'Stats', 'Squad Usage'."
    );
  }

  const matches = matchSheet ? parseMatchSheet(matchSheet, playerSheet) : [];
  const stats = statsSheet ? parseStatsSheet(statsSheet) : [];
  const squadUsage = squadSheet ? parseSquadSheet(squadSheet) : [];

  if (matches.length === 0) {
    throw new Error("No match data found. Check that your sheet has Opponent, Date, Score columns.");
  }

  return { matches, stats, squadUsage };
}

// ===== Formation helpers =====

/**
 * Normalise a raw formation string from Wyscout.
 * "4-3-3 (55%)" → "4-3-3", "4 3 3" → "4-3-3"
 */
export function normaliseFormation(raw: string): string {
  return raw
    .replace(/\s*\([\d.%]+\)\s*$/, "")
    .replace(/\s+/g, "-")
    .replace(/[^\d-]/g, "")
    .replace(/^-+|-+$/g, "")
    .trim() || "4-4-2";
}

/**
 * Generate default player positions from the shared formation layout map.
 * Used so the pitch diagram is never blank — overridden when PDFs are uploaded.
 */
export function generateDefaultPlayers(formation: string): Match["players"] {
  const layouts = formationLayouts as Record<string, Record<string, number[][]>>;
  const layout = layouts[formation] || layouts["4-4-2"];

  const groups: Match["players"] = { GK: [], DEF: [], MID: [], FWD: [] };

  const positionNames: Record<string, { pos: string; label: string }[]> = {
    GK:  [{ pos: "GK",  label: "GK"  }],
    DEF: [{ pos: "RB",  label: "RB"  }, { pos: "CB",  label: "CB"  }, { pos: "CB",  label: "CB"  }, { pos: "LB",  label: "LB"  }, { pos: "CB", label: "CB" }],
    MID: [{ pos: "RM",  label: "RM"  }, { pos: "CM",  label: "CM"  }, { pos: "CM",  label: "CM"  }, { pos: "LM",  label: "LM"  }, { pos: "CAM", label: "CAM" }],
    FWD: [{ pos: "RW",  label: "RW"  }, { pos: "ST",  label: "ST"  }, { pos: "LW",  label: "LW"  }],
  };

  for (const [group, coords] of Object.entries(layout)) {
    const g = group as keyof typeof groups;
    const nameFallbacks = positionNames[group] || [];
    coords.forEach((coord, idx) => {
      const label = nameFallbacks[idx]?.label || group;
      groups[g].push({
        name: label,
        num: null,
        x: coord[0],
        y: coord[1],
        pos: nameFallbacks[idx]?.pos || group,
      });
    });
  }

  return groups;
}

// ===== Wyscout TeamStats Parser =====

function parseWyscoutTeamStats(sheet: XLSX.WorkSheet, hintTeamName: string): ParsedMatchData {
  const rows = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as unknown[][];

  if (rows.length < 4) {
    throw new Error("TeamStats sheet has too few rows.");
  }

  const headers = (rows[0] as (string | undefined)[]).map((h) => (h ? String(h).trim() : ""));

  const colIdx = (keyword: string): number =>
    headers.findIndex((h) => h.toLowerCase().includes(keyword.toLowerCase()));
  const exactCol = (exact: string): number =>
    headers.findIndex((h) => h === exact);

  const dateCol      = colIdx("Date");
  const matchCol     = colIdx("Match");
  const compCol      = colIdx("Competition");
  const schemeCol    = colIdx("Scheme");
  const goalsCol     = colIdx("Goals");
  const xgCol        = colIdx("xG");
  const shotsCol     = colIdx("Shots");
  const passesCol    = colIdx("Passes");
  const possCol      = colIdx("Possession");
  const duelsCol     = exactCol("Duels / won");
  const cornersCol   = colIdx("Corners");
  const foulsCol     = colIdx("Fouls");
  const yellowCol    = colIdx("Yellow");
  const offsidesCol  = colIdx("Offsides");
  const aerialCol    = colIdx("Aerial");
  const interceptCol = colIdx("Interceptions");
  const ppdaCol      = colIdx("PPDA");

  const dataRows = rows.slice(3).filter((r) =>
    r.some((v) => v !== null && v !== undefined && v !== "")
  );

  // Auto-detect team name from data if not provided
  let resolvedTeamName = hintTeamName;
  if (!resolvedTeamName) {
    const nameCounts = new Map<string, number>();
    for (const row of dataRows) {
      if (!row[dateCol]) continue;
      const matchStr = String(row[matchCol] || "");
      const mp = matchStr.match(/^(.+?)\s*[-\u2013]\s*(.+?)\s+\d+[:\-]\d+/);
      if (mp) {
        nameCounts.set(mp[1].trim(), (nameCounts.get(mp[1].trim()) || 0) + 1);
        nameCounts.set(mp[2].trim(), (nameCounts.get(mp[2].trim()) || 0) + 1);
      }
    }
    let maxCount = 0;
    for (const [name, count] of nameCounts) {
      if (count > maxCount) { maxCount = count; resolvedTeamName = name; }
    }
    resolvedTeamName = resolvedTeamName || "Team";
  }

  const matches: Match[] = [];
  let i = 0;

  while (i < dataRows.length) {
    const row = dataRows[i];
    const dateVal = row[dateCol];

    if (dateVal) {
      const teamRow = row;
      const oppRow = i + 1 < dataRows.length ? dataRows[i + 1] : null;

      const matchStr = String(teamRow[matchCol] || "");
      const matchParts = matchStr.match(/^(.+?)\s*[-\u2013]\s*(.+?)\s+(\d+)[:\-](\d+)/);

      let opponent = "";
      let goalsForCount = 0;
      let goalsAgainstCount = 0;

      if (matchParts) {
        const team1 = matchParts[1].trim();
        const team2 = matchParts[2].trim();
        const score1 = parseInt(matchParts[3]);
        const score2 = parseInt(matchParts[4]);

        const isTeam1Ours =
          team1.toLowerCase().includes(resolvedTeamName.toLowerCase()) ||
          resolvedTeamName.toLowerCase().includes(team1.toLowerCase());

        if (isTeam1Ours) {
          opponent = team2; goalsForCount = score1; goalsAgainstCount = score2;
        } else {
          opponent = team1; goalsForCount = score2; goalsAgainstCount = score1;
        }
      } else {
        opponent = matchStr || "Unknown";
        goalsForCount = num(teamRow[goalsCol]);
        goalsAgainstCount = oppRow ? num(oppRow[goalsCol]) : 0;
      }

      const result: Match["result"] =
        goalsForCount > goalsAgainstCount ? "Win" :
        goalsForCount < goalsAgainstCount ? "Loss" : "Draw";

      const formation = normaliseFormation(String(teamRow[schemeCol] || "4-4-2"));

      matches.push({
        opponent: opponent.trim(),
        date: formatDate(dateVal),
        competition: String(teamRow[compCol] || ""),
        score: `${goalsForCount}-${goalsAgainstCount}`,
        result,
        formation,
        goalsFor: String(goalsForCount),
        goalsAgainst: String(goalsAgainstCount),
        yellows: String(teamRow[yellowCol] ?? "0"),
        players: generateDefaultPlayers(formation),
      });

      i += 2;
    } else {
      i++;
    }
  }

  if (matches.length === 0) {
    throw new Error("No matches found in TeamStats sheet.");
  }

  // Build stats table
  const filteredRows = rows.slice(3).filter((r) =>
    r.some((v) => v !== null && v !== undefined && v !== "")
  );
  const matchPairs: { team: unknown[]; opp: unknown[] }[] = [];
  let j = 0;
  while (j < filteredRows.length) {
    const row = filteredRows[j];
    if (row[dateCol]) {
      matchPairs.push({ team: row, opp: j + 1 < filteredRows.length ? filteredRows[j + 1] : [] });
      j += 2;
    } else { j++; }
  }

  const recentPairs = matchPairs.slice(0, 3);

  const statMetrics = [
    { label: "Possession %",     extract: (r: unknown[]) => `${num(r[possCol])}%` },
    { label: "Goals",            extract: (r: unknown[]) => String(num(r[goalsCol])) },
    { label: "xG",               extract: (r: unknown[]) => String(numF(r[xgCol])) },
    { label: "Total Shots",      extract: (r: unknown[]) => String(num(r[shotsCol])) },
    { label: "Shots on Target",  extract: (r: unknown[]) => shotsCol >= 0 ? String(num(r[shotsCol + 1])) : "0" },
    { label: "Passes",           extract: (r: unknown[]) => String(num(r[passesCol])) },
    { label: "Pass Accuracy",    extract: (r: unknown[]) => passesCol >= 0 ? `${numF(r[passesCol + 2])}%` : "0%" },
    { label: "Duels Won",        extract: (r: unknown[]) => duelsCol >= 0 ? String(num(r[duelsCol + 1])) : "0" },
    { label: "Corners",          extract: (r: unknown[]) => cornersCol >= 0 ? String(num(r[cornersCol])) : "0" },
    { label: "Fouls",            extract: (r: unknown[]) => foulsCol >= 0 ? String(num(r[foulsCol])) : "0" },
    { label: "Yellow Cards",     extract: (r: unknown[]) => yellowCol >= 0 ? String(num(r[yellowCol])) : "0" },
    { label: "Offsides",         extract: (r: unknown[]) => offsidesCol >= 0 ? String(num(r[offsidesCol])) : "0" },
    { label: "Aerial Duels Won", extract: (r: unknown[]) => aerialCol >= 0 ? String(num(r[aerialCol + 1])) : "0" },
    { label: "Interceptions",    extract: (r: unknown[]) => interceptCol >= 0 ? String(num(r[interceptCol])) : "0" },
    { label: "PPDA",             extract: (r: unknown[]) => ppdaCol >= 0 ? String(numF(r[ppdaCol])) : "0" },
  ];

  const stats: StatRow[] = statMetrics.map((metric) => {
    const values: string[] = [];
    for (const pair of recentPairs) {
      values.push(metric.extract(pair.team));
      values.push(metric.extract(pair.opp));
    }
    while (values.length < 6) values.push("0");
    return {
      label: metric.label,
      values: values.slice(0, 6) as [string, string, string, string, string, string],
    };
  });

  return { matches, stats, squadUsage: [] };
}

// ===== Utility =====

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
  if (v instanceof Date) return v.toLocaleDateString("en-GB");
  if (typeof v === "number") {
    const d = new Date((v - 25569) * 86400000);
    return d.toLocaleDateString("en-GB");
  }
  return String(v || "");
}

function findSheet(wb: XLSX.WorkBook, lowerNames: string[], candidates: string[]): XLSX.WorkSheet | null {
  for (const candidate of candidates) {
    const idx = lowerNames.indexOf(candidate);
    if (idx !== -1) return wb.Sheets[wb.SheetNames[idx]];
  }
  return null;
}

// ===== Legacy multi-sheet parsers =====

function parseMatchSheet(sheet: XLSX.WorkSheet, playerSheet: XLSX.WorkSheet | null): Match[] {
  const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);
  const playerRows = playerSheet ? XLSX.utils.sheet_to_json<Record<string, string>>(playerSheet) : [];

  return rows.map((row) => {
    const opponent = row["Opponent"] || row["opponent"] || "Unknown";
    const matchPlayers = playerRows.filter(
      (p) => (p["Match"] || p["match"] || "").toLowerCase().includes(opponent.toLowerCase())
    );
    const formation = normaliseFormation(String(row["Formation"] || row["formation"] || "4-4-2"));
    const players = matchPlayers.length > 0 ? groupPlayers(matchPlayers) : generateDefaultPlayers(formation);
    return {
      opponent, date: String(row["Date"] || row["date"] || ""),
      competition: String(row["Competition"] || row["competition"] || ""),
      score: String(row["Score"] || row["score"] || "0-0"),
      result: (row["Result"] || row["result"] || "Draw") as Match["result"],
      formation, goalsFor: String(row["Goals For"] || row["goals_for"] || ""),
      goalsAgainst: String(row["Goals Against"] || row["goals_against"] || ""),
      yellows: String(row["Yellow Cards"] || row["yellows"] || ""), players,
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
    if (groups[group]) groups[group].push(player);
    else groups.MID.push(player);
  });
  return groups;
}

function parseStatsSheet(sheet: XLSX.WorkSheet): StatRow[] {
  const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);
  return rows.map((r) => ({
    label: r["Metric"] || r["metric"] || r["Stat"] || "",
    values: [
      String(r["GEO1"] || r["geo1"] || "0"), String(r["OPP1"] || r["opp1"] || "0"),
      String(r["GEO2"] || r["geo2"] || "0"), String(r["OPP2"] || r["opp2"] || "0"),
      String(r["GEO3"] || r["geo3"] || "0"), String(r["OPP3"] || r["opp3"] || "0"),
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

function parseSingleSheet(sheet: XLSX.WorkSheet, teamName: string): ParsedMatchData {
  const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);
  if (rows.length === 0) throw new Error("The uploaded file is empty.");
  const cols = Object.keys(rows[0]).map((c) => c.toLowerCase());
  if (cols.some((c) => c === "match")) return parseWyscoutTeamStats(sheet, teamName);
  if (cols.some((c) => c.includes("opponent"))) {
    const matches = rows.map((r) => {
      const formation = normaliseFormation(String(r["Formation"] || r["formation"] || "4-4-2"));
      return {
        opponent: r["Opponent"] || r["opponent"] || "Unknown",
        date: String(r["Date"] || r["date"] || ""),
        competition: String(r["Competition"] || r["competition"] || ""),
        score: String(r["Score"] || r["score"] || "0-0"),
        result: (r["Result"] || r["result"] || "Draw") as Match["result"],
        formation, goalsFor: String(r["Goals For"] || r["goals_for"] || ""),
        goalsAgainst: String(r["Goals Against"] || r["goals_against"] || ""),
        yellows: String(r["Yellow Cards"] || r["yellows"] || ""),
        players: generateDefaultPlayers(formation),
      };
    });
    return { matches, stats: [], squadUsage: [] };
  }
  throw new Error("Could not determine the data format. Please use a Wyscout TeamStats export.");
}
