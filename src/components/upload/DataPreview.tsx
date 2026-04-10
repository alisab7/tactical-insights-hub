import { Link } from "@tanstack/react-router";
import type { ParsedMatchData } from "@/lib/file-parser";

interface DataPreviewProps {
  data: ParsedMatchData;
  onReset: () => void;
}

export function DataPreview({ data, onReset }: DataPreviewProps) {
  return (
    <div className="space-y-6">
      {/* Success banner */}
      <div className="bg-report-green/10 border border-report-green/30 rounded-lg p-4 flex items-center justify-between">
        <div>
          <p className="text-report-green font-bold text-sm">✓ File parsed successfully</p>
          <p className="text-white/50 text-xs mt-1">
            Found {data.matches.length} match(es), {data.squadUsage.length} players in squad
          </p>
        </div>
        <button
          onClick={onReset}
          className="text-white/40 hover:text-white text-xs transition-colors"
        >
          Upload different file
        </button>
      </div>

      {/* Matches preview */}
      <div className="bg-report-card rounded-xl p-5">
        <h3 className="text-white font-bold text-sm mb-4 uppercase tracking-wider">
          Matches Found
        </h3>
        <div className="space-y-3">
          {data.matches.map((m, i) => (
            <div key={i} className="bg-report-bg/60 rounded-lg px-4 py-3 flex items-center justify-between">
              <div>
                <span className="text-white font-medium">vs {m.opponent}</span>
                <span className="text-white/40 text-sm ml-2">{m.formation}</span>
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
          ))}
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
        <Link
          to="/report"
          className="bg-report-accent hover:bg-report-accent/80 text-white px-8 py-3 rounded-lg font-bold text-sm transition-colors"
        >
          Generate Report →
        </Link>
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
