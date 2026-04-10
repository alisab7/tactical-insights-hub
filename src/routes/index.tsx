import { createFileRoute } from "@tanstack/react-router";
import { Link } from "@tanstack/react-router";
import { MATCHES } from "@/data/match-data";
import { getResultColor } from "@/data/match-data";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Match Report App — Football Analysis for Coaching Staff" },
      { name: "description", content: "Generate professional match analysis reports for coaching staff. Upload match data and get interactive tactical breakdowns." },
    ],
  }),
  component: IndexPage,
});

function IndexPage() {
  return (
    <div className="min-h-screen bg-report-bg">
      {/* Hero */}
      <div className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-report-header/40 via-report-bg to-report-bg" />
        <div className="relative max-w-5xl mx-auto px-6 pt-20 pb-16">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-full bg-report-accent/20 flex items-center justify-center text-2xl">
              ⚽
            </div>
            <span className="text-report-gold text-sm font-bold uppercase tracking-widest">
              Match Report App
            </span>
          </div>

          <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 leading-tight">
            Match Preparation<br />
            <span className="text-report-accent">Reports for Coaching Staff</span>
          </h1>

          <p className="text-white/60 text-lg max-w-xl mb-8">
            Upload match data and generate interactive tactical breakdowns —
            formations, performance radars, squad analytics, and player analysis cards.
          </p>

          <div className="flex gap-4 flex-wrap">
            <Link
              to="/upload"
              className="bg-report-gold text-black px-6 py-3 rounded-lg font-bold text-sm hover:bg-report-gold/80 transition-colors"
            >
              Upload Match Data ↑
            </Link>
            <Link
              to="/report"
              className="bg-report-accent hover:bg-report-accent/80 text-white px-6 py-3 rounded-lg font-bold text-sm transition-colors"
            >
              View Sample Report →
            </Link>
          </div>
        </div>
      </div>

      {/* Featured matches */}
      <div className="max-w-5xl mx-auto px-6 pb-16">
        <h2 className="text-white/40 text-xs font-bold uppercase tracking-widest mb-6">
          Latest Matches Analyzed
        </h2>

        <div className="grid md:grid-cols-3 gap-4">
          {MATCHES.map((m) => (
            <Link
              key={m.opponent}
              to="/report"
              className="bg-report-card rounded-xl p-5 hover:bg-report-card/80 transition-colors group"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-white font-bold">vs {m.opponent}</span>
                <span className={`text-lg font-bold ${getResultColor(m.result)}`}>
                  {m.score}
                </span>
              </div>
              <div className="flex items-center gap-2 mb-2">
                <span className={`text-xs px-2 py-0.5 rounded ${
                  m.result === "Win"
                    ? "bg-report-green/20 text-report-green"
                    : m.result === "Loss"
                      ? "bg-report-accent/20 text-report-accent"
                      : "bg-report-gold/20 text-report-gold"
                }`}>
                  {m.result}
                </span>
                <span className="text-white/30 text-xs">{m.formation}</span>
              </div>
              <p className="text-white/40 text-xs">{m.date} · {m.competition}</p>
              <div className="mt-3 text-report-accent text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                View full report →
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Features */}
      <div className="max-w-5xl mx-auto px-6 pb-20">
        <div className="grid md:grid-cols-4 gap-4">
          {[
            { icon: "📐", title: "Formation Analysis", desc: "Interactive pitch diagrams with player positions and substitutions" },
            { icon: "📊", title: "Performance Radar", desc: "Per-match comparison across attacking, defending, passing metrics" },
            { icon: "📋", title: "Squad Analytics", desc: "Minutes tracking, rotation patterns, and availability heatmaps" },
            { icon: "⭐", title: "Player Cards", desc: "Individual stats, ratings, and trend analysis per player" },
          ].map((f) => (
            <div key={f.title} className="bg-report-card/50 rounded-xl p-5">
              <div className="text-2xl mb-3">{f.icon}</div>
              <h3 className="text-white font-bold text-sm mb-1">{f.title}</h3>
              <p className="text-white/40 text-xs leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
