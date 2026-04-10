import type { ParsedMatchData } from "@/lib/file-parser";

interface DataPreviewProps {
  data: ParsedMatchData;
  pdfCount?: number;
  onReset: () => void;
  onGenerate: () => void;
}

export function DataPreview({ data, pdfCount = 0, onReset, onGenerate }: DataPreviewProps) {
  const matchesWithPlayers = data.matches.filter(
    (m) => m.players.GK.length > 0 || m.players.DEF.length > 0
  );

  return (
    <div className="space-y-6">
      {/* Success banner */}
      <div className="bg-report-green/10 border border-report-green/30 rounded-lg p-4 flex items-center justify-between">
        <div>
          <p className="text-report-green font-bold text-sm">✓ Files parsed successfully</p>
          <p className="text-white/50 text-xs mt-1">
            Found {data.matches.length} match(es), {data.stats.length} stat metrics
            {pdfCount > 0 && `, ${pdfCount} team sheet(s) matched`}
          </p>
          {pdfCount > 0 && matchesWithPlayers.length < data.matches.length && (
            <p className="text-report-gold/70 text-xs mt-1">
              ⚠ {data.matches.length - matchesWithPlayers.length} match(es) have no team sheet — lineup will be empty
            </p>
          )}
        </div>
        <button
          onClick={onReset}
          className="text-white/40 hover:text-white text-xs transition-colors"
        >
          Upload different files
        </button>
      </div>

      {/* Matches preview */}
      <div className="bg-report-card rounded-xl p-5">
        <h3 className="text-white font-bold text-sm mb-4 uppercase tracking-wider">
          Matches Found
        </h3>
        <div className="space-y-3">
          {data.matches.map((m, i) => {
            const hasLineup = m.players.GK.length > 0 || m.players.DEF.length > 0;
            const playerCount = m.players.GK.length + m.players.DEF.length + m.players.MID.length + m.players.FWD.length;
            return (
              <div key={i} className="bg-report-bg/60 rounded-lg px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-white font-medium">vs {m.opponent}</span>
                  <span className="text-white/40 text-sm">{m.formation}</span>
                  {hasLineup && (
                    <span className="text-report-green/60 text-xs">👥 {playerCount} players</span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className={`font-bold ${
                    m.result === "Win" ? "text-report-green" : m.result === "Loss" ? "text-report-accent" : "text-report-gold"
                  }`}>
                    {m.score}
                  </span>
                  <span className="text-white/30 text-xs">{m.date}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Stats preview */}
      {data.stats.length > 0 && (
        <div className="bg-report-card rounded-xl p-5">
          <h3 className="text-white font-bold text-sm mb-3 uppercase tracking-wider">
            Stats Preview
          </h3>
          <p className="text-white/40 text-xs">{data.stats.length} metrics loaded</p>
        </div>
      )}

      {/* Squad preview */}
      {data.squadUsage.length > 0 && (
        <div className="bg-report-card rounded-xl p-5">
          <h3 className="text-white font-bold text-sm mb-3 uppercase tracking-wider">
            Squad ({data.squadUsage.length} players)
          </h3>
          <div className="flex flex-wrap gap-2">
            {data.squadUsage.map((p) => (
              <span key={p.name} className="bg-report-bg/60 text-white/70 text-xs px-2 py-1 rounded">
                {p.name} ({p.position})
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Generate button */}
      <div className="flex gap-4">
        <button
          onClick={onGenerate}
          className="bg-report-accent hover:bg-report-accent/80 text-white px-8 py-3 rounded-lg font-bold text-sm transition-colors"
        >
          Generate Report →
        </button>
        <button
          onClick={onReset}
          className="border border-white/10 text-white/60 hover:text-white px-6 py-3 rounded-lg text-sm transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
