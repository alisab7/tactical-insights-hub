import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, useCallback } from "react";
import { parseExcelFile, type ParsedMatchData } from "@/lib/file-parser";
import { parsePdfTeamSheet, teamSheetToPlayers, type ParsedTeamSheet } from "@/lib/pdf-parser";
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
  const [files, setFiles] = useState<File[]>([]);
  const [parsedData, setParsedData] = useState<ParsedMatchData | null>(null);
  const [pdfCount, setPdfCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleFiles = useCallback(async (newFiles: File[]) => {
    setFiles(newFiles);
    setError(null);
    setLoading(true);

    try {
      // Separate Excel and PDF files
      const excelFiles = newFiles.filter((f) =>
        /\.(xlsx|xls|csv)$/i.test(f.name)
      );
      const pdfFiles = newFiles.filter((f) => /\.pdf$/i.test(f.name));

      if (excelFiles.length === 0) {
        throw new Error("Please include at least one Excel file (.xlsx) with match statistics.");
      }
      if (excelFiles.length > 1) {
        throw new Error("Please upload only one Excel file. You can include multiple PDF team sheets.");
      }

      // Parse Excel first
      const data = await parseExcelFile(excelFiles[0]);

      // Parse PDFs and merge player data into matches
      if (pdfFiles.length > 0) {
        const sheets: ParsedTeamSheet[] = [];
        for (const pdf of pdfFiles) {
          try {
            const sheet = await parsePdfTeamSheet(pdf);
            sheets.push(sheet);
          } catch (err) {
            console.warn(`Failed to parse PDF ${pdf.name}:`, err);
          }
        }

        // Match PDFs to Excel matches by opponent name
        for (const sheet of sheets) {
          const isHome = sheet.homeTeam.toLowerCase().includes("poland");
          const opponent = isHome ? sheet.awayTeam : sheet.homeTeam;

          // Find matching match in parsed data
          const match = data.matches.find((m) =>
            m.opponent.toLowerCase().includes(opponent.toLowerCase()) ||
            opponent.toLowerCase().includes(m.opponent.toLowerCase())
          );

          if (match) {
            // Merge player data from PDF
            const players = teamSheetToPlayers(sheet, "Poland");
            match.players = players;
          }
        }

        setPdfCount(sheets.length);
      } else {
        setPdfCount(0);
      }

      setParsedData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to parse files");
      setParsedData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleReset = useCallback(() => {
    setFiles([]);
    setParsedData(null);
    setPdfCount(0);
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
            Upload an Excel file with match statistics and PDF team sheets to generate an interactive report.
          </p>
        </div>

        {/* Template download hint */}
        <div className="bg-report-card rounded-lg p-4 mb-6 border border-white/5">
          <h3 className="text-report-gold text-sm font-bold mb-2">📋 How to Upload</h3>
          <p className="text-white/50 text-xs leading-relaxed mb-3">
            Select all files at once — 1 Excel file (Wyscout TeamStats export) + any number of PDF team sheets:
          </p>
          <div className="grid md:grid-cols-2 gap-3 text-xs">
            <div className="bg-report-bg/60 rounded p-3">
              <span className="text-report-gold font-bold">📊 Excel File (.xlsx)</span>
              <p className="text-white/40 mt-1">Wyscout TeamStats export with match statistics (goals, xG, possession, passes, etc.)</p>
            </div>
            <div className="bg-report-bg/60 rounded p-3">
              <span className="text-report-gold font-bold">📄 PDF Team Sheets</span>
              <p className="text-white/40 mt-1">Wyscout match team sheets with player lineups, positions, goals, and cards</p>
            </div>
          </div>
        </div>

        {!parsedData ? (
          <UploadZone
            onFiles={handleFiles}
            loading={loading}
            error={error}
            fileNames={files.map((f) => f.name)}
          />
        ) : (
          <DataPreview data={parsedData} pdfCount={pdfCount} onReset={handleReset} />
        )}
      </div>
    </div>
  );
}
