import { createServerFn } from "@tanstack/react-start";

interface AnalysisInput {
  teamName: string;
  matches: {
    opponent: string;
    score: string;
    result: string;
    formation: string;
    date: string;
    competition: string;
    playerCount: number;
  }[];
  stats: { label: string; values: string[] }[];
  squadSize: number;
}

interface AnalysisOutput {
  tacticalSummary: string[];
  keyTakeaways: string[];
}

export const generateAnalysis = createServerFn({ method: "POST" })
  .inputValidator((input: AnalysisInput) => input)
  .handler(async ({ data }: { data: AnalysisInput }): Promise<AnalysisOutput> => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) {
      console.warn("No LOVABLE_API_KEY available, falling back to template analysis");
      return fallbackAnalysis(data);
    }

    const prompt = buildPrompt(data);

    try {
      const response = await fetch("https://ai-gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "google/gemini-3-flash-preview",
          messages: [
            {
              role: "system",
              content: `You are an elite football tactical analyst writing a professional match report for coaching staff. Write in a direct, analytical tone. Focus on tactical patterns, strengths, weaknesses, and actionable insights. Be specific with numbers from the data provided.`,
            },
            { role: "user", content: prompt },
          ],
          temperature: 0.7,
          max_tokens: 2000,
          response_format: { type: "json_object" },
        }),
      });

      if (!response.ok) {
        console.error("AI API error:", response.status);
        return fallbackAnalysis(data);
      }

      const result = await response.json();
      const content = result.choices?.[0]?.message?.content;
      if (!content) return fallbackAnalysis(data);

      const parsed = JSON.parse(content);
      return {
        tacticalSummary: Array.isArray(parsed.tacticalSummary) ? parsed.tacticalSummary : fallbackAnalysis(data).tacticalSummary,
        keyTakeaways: Array.isArray(parsed.keyTakeaways) ? parsed.keyTakeaways : fallbackAnalysis(data).keyTakeaways,
      };
    } catch (err) {
      console.error("AI analysis failed:", err);
      return fallbackAnalysis(data);
    }
  });

function buildPrompt(data: AnalysisInput): string {
  const matchLines = data.matches.map(m =>
    `- vs ${m.opponent}: ${m.score} (${m.result}), formation ${m.formation}, ${m.date}, ${m.competition}, ${m.playerCount} players used`
  ).join("\n");

  const statsLines = data.stats.slice(0, 15).map(s => {
    const vals = s.values.filter(v => v !== "0").join(", ");
    return `- ${s.label}: [${vals}]`;
  }).join("\n");

  return `Analyse these ${data.matches.length} matches for ${data.teamName}:

MATCHES:
${matchLines}

KEY STATISTICS (alternating team/opponent values per match):
${statsLines}

Squad size: ${data.squadSize} players

Respond in JSON with exactly this structure:
{
  "tacticalSummary": ["point 1", "point 2", ...],
  "keyTakeaways": ["takeaway 1", "takeaway 2", ...]
}

For tacticalSummary, provide 5-7 bullet points covering:
- Formation usage and tactical shape
- Possession and passing style
- Attacking patterns (xG, shots, shooting efficiency)  
- Defensive performance (goals conceded, duels, interceptions)
- Set piece analysis
- Overall tactical identity

For keyTakeaways, provide 4-6 strategic recommendations covering:
- What worked well
- Areas for improvement
- Key tactical patterns
- Squad management observations
- Opposition analysis insights`;
}

function fallbackAnalysis(data: AnalysisInput): AnalysisOutput {
  const formations = [...new Set(data.matches.map(m => m.formation))];
  const wins = data.matches.filter(m => m.result === "Win").length;
  const draws = data.matches.filter(m => m.result === "Draw").length;
  const losses = data.matches.filter(m => m.result === "Loss").length;

  const tacticalSummary: string[] = [];
  tacticalSummary.push(`${data.teamName} played ${data.matches.length} matches using ${formations.length > 1 ? `multiple formations (${formations.join(", ")})` : `a ${formations[0]} formation`}.`);
  tacticalSummary.push(`Record: ${wins}W ${draws}D ${losses}L across the analysed period.`);

  const possRow = data.stats.find(s => s.label.includes("Possession"));
  if (possRow) {
    const vals = data.matches.map((_, i) => parseFloat(possRow.values[i * 2] || "0")).filter(v => !isNaN(v) && v > 0);
    if (vals.length > 0) {
      tacticalSummary.push(`Average possession was ${(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(0)}%.`);
    }
  }

  data.matches.forEach(m => {
    tacticalSummary.push(`vs ${m.opponent} (${m.formation}): ${m.score} — ${m.result}.`);
  });

  const keyTakeaways: string[] = [];
  if (formations.length > 1) {
    keyTakeaways.push(`Tactical flexibility demonstrated with ${formations.length} different formations: ${formations.join(", ")}.`);
  }
  if (wins > 0) {
    const winMatches = data.matches.filter(m => m.result === "Win");
    keyTakeaways.push(`${wins} win(s) recorded: ${winMatches.map(w => `vs ${w.opponent} (${w.score})`).join(", ")}.`);
  }
  keyTakeaways.push(`${data.matches.length} matches analysed with ${data.stats.length} statistical metrics tracked.`);
  if (data.squadSize > 0) {
    keyTakeaways.push(`Squad of ${data.squadSize} players utilised across the period.`);
  }

  return { tacticalSummary, keyTakeaways };
}
