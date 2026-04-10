import type { Match, Player } from "@/data/match-data";
import { getAllPlayers, getResultColor } from "@/data/match-data";

interface PitchDiagramProps {
  match: Match;
}

export function PitchDiagram({ match }: PitchDiagramProps) {
  const players = getAllPlayers(match);
  const pitchW = 800;
  const pitchH = 500;
  const pad = 30;
  const fieldW = pitchW - pad * 2;
  const fieldH = pitchH - pad * 2;

  const resultColorClass = getResultColor(match.result);

  return (
    <div className="bg-report-card rounded-xl overflow-hidden">
      {/* Match header */}
      <div className="bg-report-header px-6 py-4 flex items-center justify-between">
        <div>
          <h3 className="text-lg font-bold text-white uppercase tracking-wide">
            Formation: vs {match.opponent}
          </h3>
          <p className="text-red-200 text-sm">
            {match.formation} | {match.date} | {match.competition}
          </p>
        </div>
      </div>

      {/* Result */}
      <div className="text-center py-3">
        <span className={`text-lg font-bold ${resultColorClass}`}>
          vs {match.opponent} {match.score} ({match.result})
        </span>
      </div>

      {/* SVG Pitch */}
      <div className="px-4 pb-2">
        <svg viewBox={`0 0 ${pitchW} ${pitchH}`} className="w-full" style={{ maxHeight: "500px" }}>
          {/* Pitch background */}
          <rect x={pad} y={pad} width={fieldW} height={fieldH} fill="#1B5E20" rx={4} />

          {/* Pitch markings */}
          <rect x={pad} y={pad} width={fieldW} height={fieldH} fill="none" stroke="#2E7D32" strokeWidth={2} rx={4} />

          {/* Center line */}
          <line x1={pad + fieldW / 2} y1={pad} x2={pad + fieldW / 2} y2={pad + fieldH} stroke="#2E7D32" strokeWidth={1.5} />

          {/* Center circle */}
          <circle cx={pad + fieldW / 2} cy={pad + fieldH / 2} r={50} fill="none" stroke="#2E7D32" strokeWidth={1.5} />
          <circle cx={pad + fieldW / 2} cy={pad + fieldH / 2} r={3} fill="#2E7D32" />

          {/* Left penalty box */}
          <rect x={pad} y={pad + fieldH * 0.2} width={fieldW * 0.165} height={fieldH * 0.6} fill="none" stroke="#2E7D32" strokeWidth={1.5} />
          {/* Left goal area */}
          <rect x={pad} y={pad + fieldH * 0.35} width={fieldW * 0.06} height={fieldH * 0.3} fill="none" stroke="#2E7D32" strokeWidth={1.5} />
          {/* Left penalty spot */}
          <circle cx={pad + fieldW * 0.12} cy={pad + fieldH / 2} r={3} fill="#2E7D32" />

          {/* Right penalty box */}
          <rect x={pad + fieldW - fieldW * 0.165} y={pad + fieldH * 0.2} width={fieldW * 0.165} height={fieldH * 0.6} fill="none" stroke="#2E7D32" strokeWidth={1.5} />
          {/* Right goal area */}
          <rect x={pad + fieldW - fieldW * 0.06} y={pad + fieldH * 0.35} width={fieldW * 0.06} height={fieldH * 0.3} fill="none" stroke="#2E7D32" strokeWidth={1.5} />
          {/* Right penalty spot */}
          <circle cx={pad + fieldW - fieldW * 0.12} cy={pad + fieldH / 2} r={3} fill="#2E7D32" />

          {/* Corner arcs */}
          <path d={`M ${pad} ${pad + 8} A 8 8 0 0 1 ${pad + 8} ${pad}`} fill="none" stroke="#2E7D32" strokeWidth={1.5} />
          <path d={`M ${pad + fieldW - 8} ${pad} A 8 8 0 0 1 ${pad + fieldW} ${pad + 8}`} fill="none" stroke="#2E7D32" strokeWidth={1.5} />
          <path d={`M ${pad} ${pad + fieldH - 8} A 8 8 0 0 0 ${pad + 8} ${pad + fieldH}`} fill="none" stroke="#2E7D32" strokeWidth={1.5} />
          <path d={`M ${pad + fieldW - 8} ${pad + fieldH} A 8 8 0 0 0 ${pad + fieldW} ${pad + fieldH - 8}`} fill="none" stroke="#2E7D32" strokeWidth={1.5} />

          {/* Players */}
          {players.map((player) => (
            <PlayerMarker
              key={player.name}
              player={player}
              fieldX={pad}
              fieldY={pad}
              fieldW={fieldW}
              fieldH={fieldH}
            />
          ))}

          {/* Legend */}
          <Legend x={pitchW - 170} y={pitchH - 80} />
        </svg>
      </div>

      {/* Formation label */}
      <div className="text-center py-2 text-sm text-white/70">
        {match.formation} | {match.date}
      </div>

      {/* Match events */}
      <div className="px-6 pb-5 space-y-2">
        <EventRow label="GOALS FOR:" value={match.goalsFor} color="text-report-green" />
        <EventRow label="GOALS AGAINST:" value={match.goalsAgainst} color="text-report-accent" />
        <EventRow label="YELLOW CARDS:" value={match.yellows} color="text-report-gold" />
      </div>
    </div>
  );
}

function PlayerMarker({
  player,
  fieldX,
  fieldY,
  fieldW,
  fieldH,
}: {
  player: Player;
  fieldX: number;
  fieldY: number;
  fieldW: number;
  fieldH: number;
}) {
  const cx = fieldX + player.x * fieldW;
  const cy = fieldY + player.y * fieldH;
  const r = 22;
  const isEverPresent = player.everPresent;
  const hasSub = player.subOut != null;

  return (
    <g>
      {/* Ring color: gold for constant starter, red for rotated */}
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill="none"
        stroke={isEverPresent ? "#FFD700" : "#E53935"}
        strokeWidth={3}
      />
      <circle cx={cx} cy={cy} r={r - 2} fill="rgba(0,0,0,0.6)" />

      {/* Jersey number */}
      <text
        x={cx}
        y={cy + 5}
        textAnchor="middle"
        fill="white"
        fontWeight="bold"
        fontSize={14}
      >
        {player.num ?? "?"}
      </text>

      {/* Name below */}
      <text
        x={cx}
        y={cy + r + 14}
        textAnchor="middle"
        fill="white"
        fontSize={10}
      >
        {player.name}
      </text>

      {/* Substitution indicator */}
      {hasSub && (
        <g>
          {/* Red downward triangle */}
          <polygon
            points={`${cx + r + 10 - 5},${cy - 8} ${cx + r + 10 + 5},${cy - 8} ${cx + r + 10},${cy - 1}`}
            fill="#E53935"
          />
          {/* Minute in gold */}
          <text
            x={cx + r + 18}
            y={cy - 3}
            fill="#FFD700"
            fontWeight="bold"
            fontSize={10}
          >
            {player.subOut}'
          </text>
          {/* Replacement name in white */}
          <text
            x={cx + r + 18}
            y={cy + 9}
            fill="white"
            fontSize={9}
          >
            → {player.subBy}
          </text>
        </g>
      )}
    </g>
  );
}

function Legend({ x, y }: { x: number; y: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={6} fill="#FFD700" />
      <text x={x + 12} y={y + 4} fill="white" fontSize={10}>Constant Starter</text>

      <circle cx={x} cy={y + 18} r={6} fill="#E53935" />
      <text x={x + 12} y={y + 22} fill="white" fontSize={10}>Rotated</text>

      <polygon points={`${x - 4},${y + 30} ${x + 4},${y + 30} ${x},${y + 37}`} fill="#E53935" />
      <text x={x + 12} y={y + 40} fill="white" fontSize={10}>Substitution</text>
    </g>
  );
}

function EventRow({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="flex items-center gap-3 bg-report-bg/50 rounded-lg px-4 py-2">
      <span className={`text-xs font-bold ${color} uppercase w-32 shrink-0`}>{label}</span>
      <span className="text-sm text-white/90">{value}</span>
    </div>
  );
}
