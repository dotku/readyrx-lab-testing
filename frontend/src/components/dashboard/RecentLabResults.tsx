import type { LabResult, Lab, Biomarker } from "@/types/lab";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

function getLabById(labs: Lab[], id: string): Lab | undefined {
  const list = Array.isArray(labs) ? labs : [];
  return list.find((l) => l.id === id);
}

function getBiomarkerById(biomarkers: Biomarker[], id: string): Biomarker | undefined {
  const list = Array.isArray(biomarkers) ? biomarkers : [];
  return list.find((b) => b.id === id);
}

interface RecentLabResultsProps {
  results: LabResult[];
  labs: Lab[];
  biomarkers: Biomarker[];
  maxResults?: number;
  onShowGraphs?: (result: LabResult) => void;
}

export function RecentLabResults({
  results,
  labs,
  biomarkers,
  maxResults = 5,
  onShowGraphs,
}: RecentLabResultsProps) {
  const labsList = Array.isArray(labs) ? labs : [];
  const biomarkersList = Array.isArray(biomarkers) ? biomarkers : [];
  const list = Array.isArray(results) ? results : [];
  const displayed = list.slice(0, maxResults);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Lab Results</CardTitle>
      </CardHeader>
      <CardContent>
        {displayed.length === 0 && (
          <p className="text-sm text-muted-foreground">No results yet.</p>
        )}
        <ul className="space-y-4">
          {displayed.map((result) => {
            const lab = getLabById(labsList, result.labId);
            return (
              <li
                key={result.id}
                className="rounded-md border p-3 space-y-2"
              >
                <div className="flex justify-between items-center gap-2">
                  <span className="font-medium text-sm">
                    {lab?.name ?? result.labId}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-muted-foreground text-sm">
                      {new Date(result.reportedAt).toLocaleDateString()}
                    </span>
                    {onShowGraphs && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="cursor-pointer"
                        onClick={() => onShowGraphs(result)}
                      >
                        Show Graphs
                      </Button>
                    )}
                  </div>
                </div>
                <ul className="space-y-1 text-sm">
                  {(Array.isArray(result.values) ? result.values : []).map(
                    (v) => {
                      const bio = getBiomarkerById(biomarkersList, v.biomarkerId);
                      const refText =
                        v.referenceRange != null
                          ? `Ref: ${v.referenceRange.low}–${v.referenceRange.high}`
                          : bio?.referenceRangeText;
                      return (
                        <li key={v.biomarkerId} className="flex items-center gap-2">
                          <span>{bio?.name ?? v.biomarkerId}:</span>
                          <span>
                            {v.value} {v.unit}
                          </span>
                          {v.interpretation && v.interpretation !== "normal" && (
                            <Badge
                              variant={
                                v.interpretation === "critical"
                                  ? "destructive"
                                  : "warning"
                              }
                            >
                              {v.interpretation}
                            </Badge>
                          )}
                          {refText && (
                            <span className="text-muted-foreground">
                              ({refText})
                            </span>
                          )}
                        </li>
                      );
                    }
                  )}
                </ul>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}
