import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useCallback } from "react";
import { parseExcelFile, type ParsedMatchData } from "@/lib/file-parser";
import { UploadZone } from "@/components/upload/UploadZone";
import { DataPreview } from "@/components/upload/DataPreview";

export const Route = createFileRoute("/upload")({
  head: () => ({
    meta: [
      { title: "Upload Match Data — Match Report App" },
      { name: "description", content: "Upload Excel or CSV match data to generate professional tactical reports" },
    ],
  }),
  component: UploadPage,
});

function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [parsedData, setParsedData] = useState<ParsedMatchData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleFile = useCallback(async (f: File) => {
    setFile(f);
    setError(null);
    setLoading(true);
    try {
      const data = await parseExcelFile(f);
      setParsedData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse file");
      setParsedData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleReset = useCallback(() => {
    setFile(null);
    setParsedData(null);
    setError(null);
  }, []);

  return (
    <div className="min-h-screen bg-report-bg">
      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-report-bg/95 backdrop-blur border-b border-white/5">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-xl">⚽</span>
            <span className="text-white font-bold text-sm">Upload Match Data</span>
          </div>
          <Link to="/" className="text-white/50 hover:text-white text-sm transition-colors">
            ← Home
          </Link>
        </div>
      </nav>

      <div className="max-w-4xl mx-auto px-4 py-10">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-white mb-2">Upload Match Data</h1>
          <p className="text-white/50 text-sm">
            Upload an Excel (.xlsx) or CSV file with match statistics to generate an interactive report.
          </p>
        </div>

        {/* Template download hint */}
        <div className="bg-report-card rounded-lg p-4 mb-6 border border-white/5">
          <h3 className="text-report-gold text-sm font-bold mb-2">📋 Expected File Format</h3>
          <p className="text-white/50 text-xs leading-relaxed mb-3">
            Your Excel file should contain sheets for each match with the following structure:
          </p>
          <div className="grid md:grid-cols-2 gap-3 text-xs">
            <div className="bg-report-bg/60 rounded p-3">
              <span className="text-report-gold font-bold">Sheet: "Match Info"</span>
              <p className="text-white/40 mt-1">Opponent, Date, Competition, Score, Result, Formation</p>
            </div>
            <div className="bg-report-bg/60 rounded p-3">
              <span className="text-report-gold font-bold">Sheet: "Players"</span>
              <p className="text-white/40 mt-1">Name, Number, Position, Group (GK/DEF/MID/FWD), X, Y coordinates</p>
            </div>
            <div className="bg-report-bg/60 rounded p-3">
              <span className="text-report-gold font-bold">Sheet: "Stats"</span>
              <p className="text-white/40 mt-1">Metric, GEO values, OPP values per match</p>
            </div>
            <div className="bg-report-bg/60 rounded p-3">
              <span className="text-report-gold font-bold">Sheet: "Squad Usage"</span>
              <p className="text-white/40 mt-1">Player, Position, Age, Minutes per match, Status</p>
            </div>
          </div>
        </div>

        {!parsedData ? (
          <UploadZone
            onFile={handleFile}
            loading={loading}
            error={error}
            fileName={file?.name}
          />
        ) : (
          <DataPreview data={parsedData} onReset={handleReset} />
        )}
      </div>
    </div>
  );
}
