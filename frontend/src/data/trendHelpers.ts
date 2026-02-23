import type { LabResult } from "@/types/lab";
import type { BiomarkerTrendPoint } from "@/types/lab";

export function getTrendFromResults(
  results: LabResult[],
  biomarkerId: string
): BiomarkerTrendPoint[] {
  const list = Array.isArray(results) ? results : [];
  const points: BiomarkerTrendPoint[] = [];
  for (const result of list) {
    const values = Array.isArray(result.values) ? result.values : [];
    for (const v of values) {
      if (v.biomarkerId === biomarkerId) {
        points.push({
          date: (result.reportedAt || "").slice(0, 10),
          value: v.value,
          unit: v.unit,
          resultId: result.id,
        });
      }
    }
  }
  points.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  return points;
}
