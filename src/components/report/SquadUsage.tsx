import { useReportData } from "@/context/ReportDataContext";

export function SquadUsage() {
  const { reportData } = useReportData();
  const { matches, squadUsage } = reportData;
  const opponents = matches.map((m) => m.opponent);

  return (
    <div className="bg-report-card rounded-xl overflow-hidden">
      <div className="bg-report-header px-6 py-4">
        <h3 className="text-lg font-bold text-white uppercase tracking-wide">
          Squad Usage
        </h3>
        <p className="text-red-200 text-sm">Minutes played across all matches</p>
      </div>

      <div className="p-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/10">
              <th className="text-left py-3 px-3 text-white/60 font-medium">Player</th>
              <th className="text-center py-3 px-2 text-white/60 font-medium">Pos</th>
              <th className="text-center py-3 px-2 text-white/60 font-medium">Age</th>
              {opponents.map((opp) => (
                <th key={opp} className="text-center py-3 px-2 text-white/60 font-medium">
                  vs {opp}
                </th>
              ))}
              <th className="text-center py-3 px-2 text-white/60 font-medium">Total</th>
              <th className="text-center py-3 px-2 text-white/60 font-medium">Status</th>
            </tr>
          </thead>
          <tbody>
            {squadUsage.map((p) => {
              const total = p.minutes.reduce((a, b) => a + b, 0);
              return (
                <tr key={p.name} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                  <td className="py-2.5 px-3 text-white font-medium">{p.name}</td>
                  <td className="text-center py-2.5 px-2 text-white/60">{p.position}</td>
                  <td className="text-center py-2.5 px-2 text-white/60">{p.age || "—"}</td>
                  {p.minutes.map((mins, i) => (
                    <td key={i} className="text-center py-2.5 px-2">
                      <span className={`inline-block w-10 py-0.5 rounded text-xs font-bold ${
                        mins === 90
                          ? "bg-report-green/20 text-report-green"
                          : mins > 0
                            ? "bg-report-gold/20 text-report-gold"
                            : "bg-white/5 text-white/20"
                      }`}>
                        {mins > 0 ? `${mins}'` : "—"}
                      </span>
                    </td>
                  ))}
                  <td className="text-center py-2.5 px-2 text-white font-bold">{total}'</td>
                  <td className="text-center py-2.5 px-2">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      p.status === "Regular"
                        ? "bg-report-green/20 text-report-green"
                        : p.status === "Rotation"
                          ? "bg-report-gold/20 text-report-gold"
                          : "bg-white/10 text-white/50"
                    }`}>
                      {p.status}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
