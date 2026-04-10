import { useReportData } from "@/context/ReportDataContext";
import { getResultColor } from "@/data/match-data";

export function CoverPage() {
  const { reportData } = useReportData();
  const { matches, teamName } = reportData;

  return (
    <div className="bg-report-card rounded-xl overflow-hidden">
      {/* Hero section */}
      <div className="bg-gradient-to-br from-report-header via-report-accent/80 to-report-header px-8 py-16 text-center">
        <div className="mb-6">
          <div className="w-20 h-20 rounded-full bg-white/10 mx-auto flex items-center justify-center text-3xl">
            ⚽
          </div>
        </div>
        <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">
          {teamName} National Team
        </h1>
        <h2 className="text-lg text-red-100 font-medium mb-1">
          Match Analysis Report
        </h2>
        <p className="text-red-200/80 text-sm">
          {matches.length} Match{matches.length !== 1 ? "es" : ""} Analysed
        </p>
      </div>

      {/* Match list */}
      <div className="p-6 space-y-3">
        <h3 className="text-white/50 text-xs font-bold uppercase tracking-wider mb-4">
          Matches Covered
        </h3>
        {matches.map((m) => (
          <div
            key={m.opponent}
            className="flex items-center justify-between bg-report-bg/60 rounded-lg px-4 py-3"
          >
            <div>
              <span className="text-white font-medium">vs {m.opponent}</span>
              <span className="text-white/40 text-sm ml-2">{m.formation}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className={`font-bold ${getResultColor(m.result)}`}>
                {m.score}
              </span>
              <span className={`text-xs px-2 py-0.5 rounded ${
                m.result === "Win"
                  ? "bg-report-green/20 text-report-green"
                  : m.result === "Loss"
                    ? "bg-report-accent/20 text-report-accent"
                    : "bg-report-gold/20 text-report-gold"
              }`}>
                {m.result}
              </span>
              <span className="text-white/30 text-xs">{m.date}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
