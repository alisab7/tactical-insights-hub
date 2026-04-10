import { useReportData } from "@/context/ReportDataContext";

export function KeyTakeaways() {
  const { reportData, isAnalysisLoading } = useReportData();

  return (
    <div className="bg-report-card rounded-xl overflow-hidden">
      <div className="bg-report-header px-6 py-4">
        <h3 className="text-lg font-bold text-white uppercase tracking-wide">
          Key Takeaways
        </h3>
        <p className="text-red-200 text-sm">
          {isAnalysisLoading ? "Generating recommendations..." : "Strategic recommendations"}
        </p>
      </div>

      <div className="p-6 space-y-4">
        {isAnalysisLoading && (
          <div className="flex items-center gap-3 text-white/50 text-sm">
            <div className="w-4 h-4 border-2 border-report-gold border-t-transparent rounded-full animate-spin" />
            Generating strategic insights...
          </div>
        )}
        {reportData.keyTakeaways.map((point, i) => (
          <div key={i} className="flex gap-3">
            <div className="mt-0.5 text-report-gold font-bold text-sm shrink-0 w-5 text-right">
              {i + 1}.
            </div>
            <p className="text-white/85 text-sm leading-relaxed">{point}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
