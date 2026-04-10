import { STATS_TABLE, MATCHES } from "@/data/match-data";

export function StatsTable() {
  const opponents = MATCHES.map((m) => m.opponent);

  return (
    <div className="bg-report-card rounded-xl overflow-hidden">
      <div className="bg-report-header px-6 py-4">
        <h3 className="text-lg font-bold text-white uppercase tracking-wide">
          Stats Comparison
        </h3>
        <p className="text-red-200 text-sm">Georgia vs Opponents across all matches</p>
      </div>

      <div className="p-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/10">
              <th className="text-left py-3 px-3 text-white/60 font-medium">Metric</th>
              {opponents.map((opp, i) => (
                <th key={opp} colSpan={2} className="text-center py-3 px-2 text-white/80 font-bold">
                  vs {opp}
                </th>
              ))}
            </tr>
            <tr className="border-b border-white/10">
              <th />
              {opponents.map((opp) => (
                <Fragment key={opp}>
                  <th className="text-center py-2 px-2 text-report-gold text-xs font-medium">GEO</th>
                  <th className="text-center py-2 px-2 text-report-gray text-xs font-medium">OPP</th>
                </Fragment>
              ))}
            </tr>
          </thead>
          <tbody>
            {STATS_TABLE.map((row) => (
              <tr key={row.label} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                <td className="py-2.5 px-3 text-white/80 font-medium">{row.label}</td>
                {[0, 1, 2].map((matchIdx) => {
                  const geo = row.values[matchIdx * 2];
                  const opp = row.values[matchIdx * 2 + 1];
                  const geoNum = parseFloat(geo);
                  const oppNum = parseFloat(opp);
                  const isReversed = row.label === "Fouls" || row.label === "Yellow Cards";
                  const geoWins = isReversed ? geoNum < oppNum : geoNum > oppNum;
                  const tie = geoNum === oppNum;

                  return (
                    <Fragment key={matchIdx}>
                      <td className={`text-center py-2.5 px-2 font-bold ${
                        tie ? "text-amber-400" : geoWins ? "text-report-green" : "text-report-accent"
                      }`}>
                        {geo}
                      </td>
                      <td className="text-center py-2.5 px-2 text-white/50">{opp}</td>
                    </Fragment>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Need Fragment for JSX
import { Fragment } from "react";
