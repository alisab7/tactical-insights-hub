import {
  Radar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { useReportData } from "@/context/ReportDataContext";

export function RadarComparison() {
  const { reportData } = useReportData();
  const { radarCategories, radarDatasets } = reportData;

  const data = radarCategories.map((cat, i) => {
    const point: Record<string, string | number> = { category: cat };
    radarDatasets.forEach((ds) => {
      point[ds.label] = ds.values[i];
    });
    return point;
  });

  return (
    <div className="bg-report-card rounded-xl overflow-hidden">
      <div className="bg-report-header px-6 py-4">
        <h3 className="text-lg font-bold text-white uppercase tracking-wide">
          Performance Radar
        </h3>
        <p className="text-red-200 text-sm">Per-match comparison across key metrics</p>
      </div>

      <div className="p-6">
        <ResponsiveContainer width="100%" height={420}>
          <RadarChart data={data} cx="50%" cy="50%" outerRadius="75%">
            <PolarGrid stroke="#2E7D32" strokeOpacity={0.4} />
            <PolarAngleAxis
              dataKey="category"
              tick={{ fill: "#fff", fontSize: 12 }}
            />
            <PolarRadiusAxis
              angle={30}
              domain={[0, 100]}
              tick={{ fill: "#8B949E", fontSize: 10 }}
              axisLine={false}
            />
            {radarDatasets.map((ds) => (
              <Radar
                key={ds.label}
                name={ds.label}
                dataKey={ds.label}
                stroke={ds.color}
                fill={ds.color}
                fillOpacity={ds.dashed ? 0 : 0.08}
                strokeWidth={ds.dashed ? 1.5 : 2.5}
                strokeDasharray={ds.dashed ? "6 3" : undefined}
                dot={{ r: 3, fill: ds.color }}
              />
            ))}
            <Legend
              wrapperStyle={{ color: "#fff", fontSize: 12, paddingTop: 12 }}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
