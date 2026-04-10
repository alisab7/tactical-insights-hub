import { useState } from "react";
import { useReportData } from "@/context/ReportDataContext";
import { getRatingColor, getRatingBg } from "@/data/match-data";

export function PlayerCards() {
  const { reportData } = useReportData();
  const { playerCards } = reportData;
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);

  // Get unique positions for filtering
  const positions = [...new Set(playerCards.map(c => c.position))];
  const [filterPos, setFilterPos] = useState<string | null>(null);

  const filtered = filterPos
    ? playerCards.filter(c => c.position === filterPos)
    : playerCards;

  const activeCard = selectedPlayer
    ? playerCards.find(c => c.name === selectedPlayer)
    : null;

  return (
    <div className="bg-report-card rounded-xl overflow-hidden">
      <div className="bg-report-header px-6 py-4">
        <h3 className="text-lg font-bold text-white uppercase tracking-wide">
          Player Analysis
        </h3>
        <p className="text-red-200 text-sm">Click a player to view their performance breakdown</p>
      </div>

      {/* Position filter */}
      <div className="px-4 pt-4 flex flex-wrap gap-2">
        <button
          onClick={() => { setFilterPos(null); setSelectedPlayer(null); }}
          className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
            !filterPos
              ? "bg-report-accent text-white"
              : "bg-white/5 text-white/50 hover:text-white hover:bg-white/10"
          }`}
        >
          All ({playerCards.length})
        </button>
        {positions.map(pos => {
          const count = playerCards.filter(c => c.position === pos).length;
          return (
            <button
              key={pos}
              onClick={() => { setFilterPos(pos); setSelectedPlayer(null); }}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                filterPos === pos
                  ? "bg-report-accent text-white"
                  : "bg-white/5 text-white/50 hover:text-white hover:bg-white/10"
              }`}
            >
              {pos} ({count})
            </button>
          );
        })}
      </div>

      {/* Player selector grid */}
      <div className="p-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 mb-4">
          {filtered.map((card) => (
            <button
              key={card.name}
              onClick={() => setSelectedPlayer(card.name === selectedPlayer ? null : card.name)}
              className={`rounded-lg px-3 py-2.5 text-left transition-all ${
                card.name === selectedPlayer
                  ? "bg-report-accent/30 border border-report-accent ring-1 ring-report-accent/50"
                  : "bg-report-bg/60 border border-white/5 hover:border-white/20 hover:bg-report-bg/80"
              }`}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-white font-bold text-sm">{card.name}</p>
                  <p className="text-white/40 text-xs">{card.position}{card.age ? ` · ${card.age}` : ""}</p>
                </div>
                {card.avgRating > 0 && (
                  <span className={`text-lg font-bold ${getRatingColor(card.avgRating)}`}>
                    {card.avgRating}
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex gap-1">
                {card.matches.map((m, i) => (
                  <span key={i} className={`w-2 h-2 rounded-full ${
                    m.mins ? "bg-report-green" : "bg-white/10"
                  }`} />
                ))}
              </div>
            </button>
          ))}
        </div>

        {/* Selected player detail */}
        {activeCard && (
          <div className="bg-report-bg/60 rounded-lg p-4 animate-in fade-in duration-200">
            {/* Player header */}
            <div className="flex items-center justify-between mb-3">
              <div>
                <h4 className="text-white font-bold text-lg">{activeCard.name}</h4>
                <span className="text-white/50 text-sm">{activeCard.position}{activeCard.age ? ` · Age ${activeCard.age}` : ""}</span>
              </div>
              <div className="text-right">
                {activeCard.avgRating > 0 && (
                  <div className={`text-2xl font-bold ${getRatingColor(activeCard.avgRating)}`}>
                    {activeCard.avgRating}
                  </div>
                )}
                <div className="text-report-green text-xs font-medium">{activeCard.trend}</div>
              </div>
            </div>

            {/* Match stats table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-white/10">
                    <th className="text-left py-2 px-2 text-white/50">Match</th>
                    <th className="text-center py-2 px-1 text-white/50">Mins</th>
                    {activeCard.isGk ? (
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
                  {activeCard.matches.map((m) => (
                    <tr key={m.opp} className="border-b border-white/5">
                      <td className="py-2 px-2 text-white/80 font-medium">{m.opp}</td>
                      <td className="text-center py-2 px-1 text-white/60">{m.mins ?? "—"}</td>
                      {m.note ? (
                        <td colSpan={activeCard.isGk ? 4 : 6} className="text-center py-2 px-1 text-white/30 italic">
                          {m.note}
                        </td>
                      ) : activeCard.isGk ? (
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
        )}
      </div>
    </div>
  );
}
