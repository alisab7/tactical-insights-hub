import * as pdfjsLib from "pdfjs-dist";
import { normaliseFormation } from "@/lib/file-parser";
import type { Player, Match } from "@/data/match-data";
import formationLayouts from "@/data/formation-layouts.json";

// Configure worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.9.155/pdf.worker.min.mjs`;

export interface ParsedTeamSheet {
  homeTeam: string;
  awayTeam: string;
  score: string;
  date: string;
  competition: string;
  homeFormation: string;
  awayFormation: string;
  homePlayers: ParsedPlayer[];
  awayPlayers: ParsedPlayer[];
  homeBench: ParsedPlayer[];
  awayBench: ParsedPlayer[];
}

interface ParsedPlayer {
  name: string;
  number: number;
  position: string; // GKP, DEF, MID, ATT
  goals: number[];
  yellowCards: number[];
  redCards: number[];
  subIn?: number;
  subOut?: number;
}

export async function parsePdfTeamSheet(file: File): Promise<ParsedTeamSheet> {
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const page = await pdf.getPage(1);
  const content = await page.getTextContent();

  const items = content.items
    .filter((item) => "str" in item && typeof (item as Record<string, unknown>).str === "string")
    .map((item) => ((item as Record<string, unknown>).str as string).trim())
    .filter((s) => s.length > 0);

  console.log("PDF raw items:", items.slice(0, 80));

  const text = items.join(" ");

  const matchHeader = extractMatchHeader(items);
  const formations = extractFormations(items);
  console.log("[PDF] Detected formations:", formations);
  const competition = extractCompetition(text);
  const date = extractDate(file.name, text);

  const sections = extractPlayerSections(items);

  console.log("PDF parsed:", {
    header: matchHeader,
    formations,
    homeStarting: sections.homeStarting.length,
    awayStarting: sections.awayStarting.length,
    homeBench: sections.homeBench.length,
    awayBench: sections.awayBench.length,
  });

  return {
    homeTeam: matchHeader.home,
    awayTeam: matchHeader.away,
    score: matchHeader.score,
    date,
    competition,
    homeFormation: formations[0] || "4-4-2",
    awayFormation: formations[1] || "4-4-2",
    homePlayers: sections.homeStarting,
    awayPlayers: sections.awayStarting,
    homeBench: sections.homeBench,
    awayBench: sections.awayBench,
  };
}

function extractMatchHeader(items: string[]): { home: string; away: string; score: string } {
  const joined = items.join(" ");
  const match = joined.match(/([A-Z][a-zA-ZÀ-ÿ\s]+?)\s+(\d+)\s*[-–]\s*(\d+)\s+([A-Z][a-zA-ZÀ-ÿ\s]+?)(?:\s+\d+-\d+|\s+[A-Z])/);
  if (match) {
    return { home: match[1].trim(), away: match[4].trim(), score: `${match[2]}-${match[3]}` };
  }

  for (let i = 0; i < items.length - 4; i++) {
    const scoreMatch = items[i + 1]?.match(/^(\d+)$/) && items[i + 2] === "-" && items[i + 3]?.match(/^(\d+)$/);
    if (scoreMatch) {
      return { home: items[i], away: items[i + 4], score: `${items[i + 1]}-${items[i + 3]}` };
    }
  }

  return { home: "Home", away: "Away", score: "0-0" };
}

function extractFormations(items: string[]): string[] {
  const formations: string[] = [];
  const seen = new Set<string>();
  for (const item of items) {
    const match = item.match(/\b(\d[\s\-:]+\d+[\s\-:]+\d+(?:[\s\-:]+\d+)?)\b/);
    if (match) {
      const normalised = normaliseFormation(match[1]);
      const parts = normalised.split("-").map(Number);
      const sum = parts.reduce((a, b) => a + b, 0);
      if (parts.length >= 3 && parts.length <= 5 && sum >= 9 && sum <= 11 && !seen.has(normalised)) {
        formations.push(normalised);
        seen.add(normalised);
      }
    }
  }
  return formations;
}

function extractCompetition(text: string): string {
  if (text.includes("World Cup")) return "UEFA World Cup Qualifiers";
  if (text.includes("Nations League")) return "UEFA Nations League";
  if (text.includes("Friendl")) return "Friendly";
  if (text.includes("Euro")) return "UEFA Euro Qualifiers";
  return "";
}

function extractDate(filename: string, text: string): string {
  const dateMatch = filename.match(/(\d{2})-(\d{2})-(\d{4})/);
  if (dateMatch) {
    return `${dateMatch[1]}/${dateMatch[2]}/${dateMatch[3]}`;
  }
  const textMatch = text.match(/(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4})/);
  if (textMatch) {
    const months: Record<string, string> = { Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06", Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12" };
    return `${textMatch[1].padStart(2, "0")}/${months[textMatch[2]]}/${textMatch[3]}`;
  }
  return "";
}

function extractPlayerSections(items: string[]) {
  const homeStarting: ParsedPlayer[] = [];
  const awayStarting: ParsedPlayer[] = [];
  const homeBench: ParsedPlayer[] = [];
  const awayBench: ParsedPlayer[] = [];

  let currentSection = "unknown";
  let sectionIndex = 0;
  const allSections: { name: string; players: ParsedPlayer[] }[] = [];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.includes("STARTING")) {
      currentSection = `starting_${sectionIndex}`;
      allSections.push({ name: currentSection, players: [] });
      sectionIndex++;
      continue;
    }
    if (item.includes("BENCH")) {
      currentSection = `bench_${sectionIndex}`;
      allSections.push({ name: currentSection, players: [] });
      sectionIndex++;
      continue;
    }

    const num = parseInt(item);
    if (!isNaN(num) && num >= 1 && num <= 99 && i + 2 < items.length) {
      const pos = items[i + 1];
      if (["GKP", "DEF", "MID", "ATT"].includes(pos)) {
        const nameRaw = items[i + 2] || "";
        const name = nameRaw.replace(/\s*\('\d{2}'\)\s*$/, "").trim();

        const player: ParsedPlayer = {
          name,
          number: num,
          position: pos,
          goals: [],
          yellowCards: [],
          redCards: [],
        };

        let j = i + 3;
        while (j < items.length) {
          const ev = items[j];
          if (!ev) break;

          // Check for substitution arrows (various unicode representations)
          const subOutMatch = ev.match(/[⬇️🔻↓▼]\s*(\d+)/);
          const subInMatch = ev.match(/[⬆️🔺↑▲]\s*(\d+)/);
          const goalMatch = ev.match(/⚽\s*(\d+)/);
          const yellowMatch = ev.match(/🟨\s*(\d+)/);
          const redMatch = ev.match(/🟥\s*(\d+)/);

          if (goalMatch) {
            player.goals.push(parseInt(goalMatch[1]));
          } else if (yellowMatch) {
            player.yellowCards.push(parseInt(yellowMatch[1]));
          } else if (redMatch) {
            player.redCards.push(parseInt(redMatch[1]));
          } else if (subOutMatch) {
            player.subOut = parseInt(subOutMatch[1]);
          } else if (subInMatch) {
            player.subIn = parseInt(subInMatch[1]);
          } else if (/^\d+'?$/.test(ev)) {
            // Bare minute number — check previous item for context
            // Could be a sub minute. We'll handle this below.
            break;
          } else {
            break;
          }
          j++;
        }

        if (allSections.length > 0) {
          allSections[allSections.length - 1].players.push(player);
        }

        i = j - 1;
      }
    }
  }

  // Map sections to output
  for (const sec of allSections) {
    if (sec.name.startsWith("starting_") && homeStarting.length === 0) {
      homeStarting.push(...sec.players);
    } else if (sec.name.startsWith("starting_")) {
      awayStarting.push(...sec.players);
    } else if (sec.name.startsWith("bench_") && homeBench.length === 0) {
      homeBench.push(...sec.players);
    } else if (sec.name.startsWith("bench_")) {
      awayBench.push(...sec.players);
    }
  }

  return { homeStarting, awayStarting, homeBench, awayBench };
}

/**
 * Get player coordinates from the shared formation layout map.
 * Falls back to even distribution if formation or group not found.
 */
function getFormationCoords(
  formation: string,
  group: "GK" | "DEF" | "MID" | "FWD",
  playerIndex: number,
  totalInGroup: number
): { x: number; y: number } {
  const layouts = formationLayouts as Record<string, Record<string, number[][]>>;
  const layout = layouts[formation];

  if (layout && layout[group]) {
    const coords = layout[group];
    if (playerIndex < coords.length) {
      return { x: coords[playerIndex][0], y: coords[playerIndex][1] };
    }
    // More players than template slots — distribute evenly at the group's x band
    const bandX = coords[0]?.[0] ?? 0.5;
    const spacing = totalInGroup > 1 ? 0.7 / (totalInGroup - 1) : 0;
    return { x: bandX, y: totalInGroup > 1 ? 0.15 + playerIndex * spacing : 0.5 };
  }

  // Fallback: generic band distribution
  const bandXMap: Record<string, number> = { GK: 0.08, DEF: 0.25, MID: 0.48, FWD: 0.72 };
  const bandX = bandXMap[group] ?? 0.5;
  const spacing = totalInGroup > 1 ? 0.7 / (totalInGroup - 1) : 0;
  return { x: bandX, y: totalInGroup > 1 ? 0.15 + playerIndex * spacing : 0.5 };
}

/**
 * Convert parsed PDF team sheet players into Match player groups.
 * Uses the shared formation layout map for accurate positioning.
 * Links bench substitutes to starters via subOut/subIn minutes.
 */
export function teamSheetToPlayers(
  sheet: ParsedTeamSheet,
  ourTeam: string
): { players: Match["players"]; formation: string } {
  const isHome = sheet.homeTeam.toLowerCase().includes(ourTeam.toLowerCase());
  const starters = isHome ? sheet.homePlayers : sheet.awayPlayers;
  const bench = isHome ? sheet.homeBench : sheet.awayBench;
  const formation = isHome ? sheet.homeFormation : sheet.awayFormation;

  const groups: Match["players"] = { GK: [], DEF: [], MID: [], FWD: [] };

  // Build a map of bench subs: subIn minute -> bench player
  const benchSubMap = new Map<number, ParsedPlayer>();
  for (const bp of bench) {
    if (bp.subIn) {
      benchSubMap.set(bp.subIn, bp);
    }
  }

  // Group starters by position first to get counts
  const posMap: Record<string, keyof typeof groups> = {
    GKP: "GK", DEF: "DEF", MID: "MID", ATT: "FWD",
  };
  const startersByGroup: Record<string, ParsedPlayer[]> = { GK: [], DEF: [], MID: [], FWD: [] };
  for (const p of starters) {
    const g = posMap[p.position] || "MID";
    startersByGroup[g].push(p);
  }

  // Now assign coordinates from formation map
  for (const [groupKey, groupPlayers] of Object.entries(startersByGroup)) {
    const g = groupKey as keyof typeof groups;
    groupPlayers.forEach((p, idx) => {
      const { x, y } = getFormationCoords(formation, g, idx, groupPlayers.length);

      // Find sub replacement
      let subByName: string | undefined;
      if (p.subOut) {
        const replacement = benchSubMap.get(p.subOut);
        if (replacement) {
          subByName = replacement.name;
        } else {
          for (const [min, bp] of benchSubMap) {
            if (Math.abs(min - p.subOut) <= 1) {
              subByName = bp.name;
              break;
            }
          }
        }
      }

      const player: Player = {
        name: p.name,
        num: p.number,
        x,
        y,
        pos: p.position === "GKP" ? "GK" : p.position,
        subOut: p.subOut || undefined,
        subBy: subByName,
      };

      groups[g].push(player);
    });
  }

  return { players: groups, formation };
}

/**
 * Match a PDF team sheet to an Excel match by comparing opponent names and dates.
 */
export function matchSheetToMatch(
  sheet: ParsedTeamSheet,
  ourTeam: string
): { opponent: string; date: string } {
  const isHome = sheet.homeTeam.toLowerCase().includes(ourTeam.toLowerCase());
  const opponent = isHome ? sheet.awayTeam : sheet.homeTeam;
  return { opponent, date: sheet.date };
}
