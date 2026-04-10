import { useCallback, useState } from "react";

interface UploadZoneProps {
  onFiles: (files: File[]) => void;
  loading: boolean;
  error: string | null;
  fileNames?: string[];
}

export function UploadZone({ onFiles, loading, error, fileNames }: UploadZoneProps) {
  const [dragActive, setDragActive] = useState(false);

  const handleDrag = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      e.stopPropagation();
      setDragActive(false);
      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0) onFiles(files);
    },
    [onFiles]
  );

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const files = Array.from(e.target.files || []);
      if (files.length > 0) onFiles(files);
    },
    [onFiles]
  );

  return (
    <div>
      <label
        className={`block border-2 border-dashed rounded-xl p-16 text-center cursor-pointer transition-all ${
          dragActive
            ? "border-report-gold bg-report-gold/5"
            : "border-white/10 hover:border-white/20 hover:bg-white/2"
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          type="file"
          accept=".xlsx,.xls,.csv,.pdf"
          multiple
          onChange={handleChange}
          className="hidden"
        />

        {loading ? (
          <div className="space-y-3">
            <div className="w-10 h-10 border-2 border-report-gold border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-white/60 text-sm">
              Parsing {fileNames?.length || 0} file(s)...
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="text-4xl">📂</div>
            <p className="text-white font-medium">
              Drop your Excel + PDF team sheets here
            </p>
            <p className="text-white/40 text-sm">
              or click to browse · 1 Excel (.xlsx) + PDF team sheets supported
            </p>
          </div>
        )}
      </label>

      {error && (
        <div className="mt-4 bg-report-accent/10 border border-report-accent/30 rounded-lg p-4">
          <p className="text-report-accent text-sm font-medium">⚠ {error}</p>
        </div>
      )}
    </div>
  );
}
