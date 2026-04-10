import { useReportData } from "@/context/ReportDataContext";

export function TacticalSummary() {
  const { reportData, isAnalysisLoading } = useReportData();

  return (
    <div className="bg-report-card rounded-xl overflow-hidden">
      <div className="bg-report-header px-6 py-4">
        <h3 className="text-lg font-bold text-white uppercase tracking-wide">
          Tactical Summary
        </h3>
        <p className="text-red-200 text-sm">
          {isAnalysisLoading ? "Generating AI analysis..." : "Key tactical insights across the match period"}
        </p>
      </div>

      <div className="p-6 space-y-4">
        {isAnalysisLoading && (
          <div className="flex items-center gap-3 text-white/50 text-sm">
            <div className="w-4 h-4 border-2 border-report-gold border-t-transparent rounded-full animate-spin" />
            Analysing match data with AI...
          </div>
        )}
        {reportData.tacticalSummary.map((point, i) => (
          <div key={i} className="flex gap-3">
            <div className="mt-1.5 w-2 h-2 rounded-full bg-report-gold shrink-0" />
            <p className="text-white/85 text-sm leading-relaxed">{point}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
