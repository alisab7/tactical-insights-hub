import { PLAYER_CARDS } from "@/data/match-data";
import { getRatingColor, getRatingBg } from "@/data/match-data";

export function PlayerCards() {
  return (
    <div className="bg-report-card rounded-xl overflow-hidden">
      <div className="bg-report-header px-6 py-4">
        <h3 className="text-lg font-bold text-white uppercase tracking-wide">
          Player Analysis
        </h3>
        <p className="text-red-200 text-sm">Individual performance breakdown</p>
      </div>

      <div className="p-4 space-y-6">
        {PLAYER_CARDS.map((card) => (
          <div key={card.name} className="bg-report-bg/60 rounded-lg p-4">
            {/* Player header */}
            <div className="flex items-center justify-between mb-3">
              <div>
                <h4 className="text-white font-bold text-lg">{card.name}</h4>
                <span className="text-white/50 text-sm">{card.position} · Age {card.age}</span>
              </div>
              <div className="text-right">
                <div className={`text-2xl font-bold ${getRatingColor(card.avgRating)}`}>
                  {card.avgRating}
                </div>
                <div className="text-report-green text-xs font-medium">{card.trend}</div>
              </div>
            </div>

            {/* Match stats table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left py-2 px-2 text-white/50">Match</th>
                    <th className="text-center py-2 px-1 text-white/50">Mins</th>
                    {card.isGk ? (
                      <>
                        <th className="text-center py-2 px-1 text-white/50">Saves</th>
                        <th className="text-center py-2 px-1 text-white/50">GA</th>
                        <th className="text-center py-2 px-1 text-white/50">xGA</th>
                        <th className="text-center py-2 px-1 text-white/50">Pass%</th>
                      </>
                    ) : (
                      <>
                        <th className="text-center py-2 px-1 text-white/50">G</th>
                        <th className="text-center py-2 px-1 text-white/50">A</th>
                        <th className="text-center py-2 px-1 text-white/50">Shots</th>
                        <th className="text-center py-2 px-1 text-white/50">xG</th>
                        <th className="text-center py-2 px-1 text-white/50">Pass%</th>
                        <th className="text-center py-2 px-1 text-white/50">Duels</th>
                        <th className="text-center py-2 px-1 text-white/50">Rating</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {card.matches.map((m) => (
                    <tr key={m.opp} className="border-b border-white/5">
                      <td className="py-2 px-2 text-white/80 font-medium">{m.opp}</td>
                      <td className="text-center py-2 px-1 text-white/60">{m.mins ?? "—"}</td>
                      {m.note ? (
                        <td colSpan={card.isGk ? 4 : 6} className="text-center py-2 px-1 text-white/30 italic">
                          {m.note}
                        </td>
                      ) : card.isGk ? (
                        <>
                          <td className="text-center py-2 px-1 text-white/80">{m.saves}</td>
                          <td className="text-center py-2 px-1 text-white/80">{m.ga}</td>
                          <td className="text-center py-2 px-1 text-white/80">{m.xga}</td>
                          <td className="text-center py-2 px-1 text-white/80">{m.passPct}</td>
                        </>
                      ) : (
                        <>
                          <td className="text-center py-2 px-1 text-white/80">{m.g}</td>
                          <td className="text-center py-2 px-1 text-white/80">{m.a}</td>
                          <td className="text-center py-2 px-1 text-white/80">{m.shots}</td>
                          <td className="text-center py-2 px-1 text-white/80">{m.xg}</td>
                          <td className="text-center py-2 px-1 text-white/80">{m.passPct}</td>
                          <td className="text-center py-2 px-1 text-white/80">{m.duels}</td>
                          <td className="text-center py-2 px-1">
                            <span className={`inline-block px-2 py-0.5 rounded ${getRatingBg(m.rating)} ${getRatingColor(m.rating)} font-bold`}>
                              {m.rating ?? "—"}
                            </span>
                          </td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
