import * as pdfjsLib from "pdfjs-dist";
import type { Player, Match } from "@/data/match-data";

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

  const text = items.join(" ");

  // Extract match header (e.g., "Sweden 3 - 2 Poland")
  const matchHeader = extractMatchHeader(items);
  // Extract formations (e.g., "5-4-1" and "3-4-3")
  const formations = extractFormations(items);
  // Extract competition and date from filename or text
  const competition = extractCompetition(text);
  const date = extractDate(file.name, text);

  // Parse player sections from raw text items
  const sections = extractPlayerSections(items);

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
  // Look for pattern like "Sweden 3 - 2 Poland" or "Poland 2 - 1 Albania"
  const joined = items.join(" ");
  const match = joined.match(/([A-Z][a-zA-ZÀ-ÿ\s]+?)\s+(\d+)\s*[-–]\s*(\d+)\s+([A-Z][a-zA-ZÀ-ÿ\s]+?)(?:\s+\d+-\d+|\s+[A-Z])/);
  if (match) {
    return { home: match[1].trim(), away: match[4].trim(), score: `${match[2]}-${match[3]}` };
  }

  // Try from items sequence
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
  for (const item of items) {
    if (/^\d-\d+-?\d?(-\d+)?$/.test(item)) {
      formations.push(item);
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
  // Try from filename (e.g., "31-03-2026_Sweden_-_Poland_3_-_2-sheet.pdf")
  const dateMatch = filename.match(/(\d{2})-(\d{2})-(\d{4})/);
  if (dateMatch) {
    return `${dateMatch[1]}/${dateMatch[2]}/${dateMatch[3]}`;
  }
  // Try from text (e.g., "31 Mar 2026")
  const textMatch = text.match(/(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{4})/);
  if (textMatch) {
    const months: Record<string, string> = { Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06", Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12" };
    return `${textMatch[1].padStart(2, "0")}/${months[textMatch[2]]}/${textMatch[3]}`;
  }
  return "";
}

function extractPlayerSections(items: string[]) {
  // The PDF text comes as a sequence of items. We need to find section markers
  // and parse player rows between them.
  const text = items.join("\n");

  const homeStarting: ParsedPlayer[] = [];
  const awayStarting: ParsedPlayer[] = [];
  const homeBench: ParsedPlayer[] = [];
  const awayBench: ParsedPlayer[] = [];

  // Find player patterns: number + position + name + optional events
  // Pattern: "23 GKP K. Nordfeldt ('89)" or similar
  const playerRegex = /(\d{1,2})\s+(GKP|DEF|MID|ATT)\s+([A-ZÀ-ÿ][\w\s.À-ÿ'-]+?)(?:\s+\('(\d{2})'\))?(?:\s+((?:[⚽🟨🟥⬆️]+\s*\d+'?(?:\+\d+')?(?:,\s*)?)+))?/g;

  // Split text into sections based on markers
  const sections = text.split(/(STARTING|BENCH)/i);

  let currentTarget = homeStarting;
  let teamCount = 0;

  for (const section of sections) {
    if (/STARTING/i.test(section)) {
      teamCount++;
      // First STARTING = home team (in the parsed text, the team order from the PDF)
      // But we need to figure out which is which
      continue;
    }
    if (/BENCH/i.test(section)) {
      continue;
    }

    // Parse players from this section
    const sectionPlayers: ParsedPlayer[] = [];
    let match;
    const regex = /(\d{1,2})\s+(GKP|DEF|MID|ATT)\s+([A-ZÀ-ÿ][\wÀ-ÿ.'\-\s]+?)(?=\s+\d{1,2}\s+(?:GKP|DEF|MID|ATT)\s|$)/g;

    // Simpler approach: scan items for position markers
    // Actually let's use line-by-line parsing
  }

  // Simpler parsing: scan all items sequentially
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

    // Check if this item is a jersey number followed by position
    const num = parseInt(item);
    if (!isNaN(num) && num >= 1 && num <= 99 && i + 2 < items.length) {
      const pos = items[i + 1];
      if (["GKP", "DEF", "MID", "ATT"].includes(pos)) {
        const nameRaw = items[i + 2] || "";
        // Clean name: remove birth year like ('99)
        const name = nameRaw.replace(/\s*\('\d{2}'\)\s*$/, "").trim();

        const player: ParsedPlayer = {
          name,
          number: num,
          position: pos,
          goals: [],
          yellowCards: [],
          redCards: [],
        };

        // Check next items for events
        let j = i + 3;
        while (j < items.length) {
          const ev = items[j];
          if (!ev) break;

          const goalMatch = ev.match(/⚽\s*(\d+)/);
          const yellowMatch = ev.match(/🟨\s*(\d+)/);
          const redMatch = ev.match(/🟥\s*(\d+)/);
          const subUpMatch = ev.match(/⬆️\s*(\d+)/);

          if (goalMatch) {
            player.goals.push(parseInt(goalMatch[1]));
          } else if (yellowMatch) {
            player.yellowCards.push(parseInt(yellowMatch[1]));
          } else if (redMatch) {
            // Could be sub out for starting or red card
            player.subOut = parseInt(redMatch[1]);
          } else if (subUpMatch) {
            player.subIn = parseInt(subUpMatch[1]);
          } else {
            break;
          }
          j++;
        }

        if (allSections.length > 0) {
          allSections[allSections.length - 1].players.push(player);
        }

        i = j - 1; // Skip processed items
      }
    }
  }

  // Map sections to output
  // Typically: [homeStarting, awayStarting, homeBench, awayBench]
  // But the PDF might have different ordering. The sections contain team names.
  // From the parsed PDF: first STARTING section = first team listed (could be home or away)
  for (let s = 0; s < allSections.length; s++) {
    const sec = allSections[s];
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
 * Convert parsed PDF team sheet players into Match player groups,
 * matching the team name to determine which side is "ours".
 */
export function teamSheetToPlayers(
  sheet: ParsedTeamSheet,
  ourTeam: string
): Match["players"] {
  const isHome = sheet.homeTeam.toLowerCase().includes(ourTeam.toLowerCase());
  const starters = isHome ? sheet.homePlayers : sheet.awayPlayers;

  const groups: Match["players"] = { GK: [], DEF: [], MID: [], FWD: [] };

  // Default formation positions for pitch coordinates
  starters.forEach((p, idx) => {
    const posMap: Record<string, keyof typeof groups> = {
      GKP: "GK",
      DEF: "DEF",
      MID: "MID",
      ATT: "FWD",
    };
    const group = posMap[p.position] || "MID";

    // Generate approximate pitch coordinates based on position group and index within group
    const groupPlayers = starters.filter((sp) => sp.position === p.position);
    const posIdx = groupPlayers.indexOf(p);
    const total = groupPlayers.length;

    let x = 0.5;
    let y = 0.5;
    switch (group) {
      case "GK":
        x = 0.08;
        y = 0.5;
        break;
      case "DEF":
        x = 0.25;
        y = total > 1 ? 0.15 + (posIdx / (total - 1)) * 0.7 : 0.5;
        break;
      case "MID":
        x = 0.48;
        y = total > 1 ? 0.15 + (posIdx / (total - 1)) * 0.7 : 0.5;
        break;
      case "FWD":
        x = 0.72;
        y = total > 1 ? 0.25 + (posIdx / (total - 1)) * 0.5 : 0.5;
        break;
    }

    const player: Player = {
      name: p.name,
      num: p.number,
      x,
      y,
      pos: p.position === "GKP" ? "GK" : p.position,
      subOut: p.subOut || undefined,
    };

    groups[group].push(player);
  });

  return groups;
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
