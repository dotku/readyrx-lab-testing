import type { Biomarker } from "@/types/lab";
import type { BiomarkerTrendPoint } from "@/types/lab";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

function formatDate(dateStr: string): string {
  try {
    return new Date(dateStr).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
      year: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

interface BiomarkerTrendChartProps {
  biomarkerId: string;
  data: BiomarkerTrendPoint[];
  biomarkers: Biomarker[];
}

export function BiomarkerTrendChart({
  biomarkerId,
  data,
  biomarkers,
}: BiomarkerTrendChartProps) {
  const list = Array.isArray(biomarkers) ? biomarkers : [];
  const biomarker = list.find((b) => b.id === biomarkerId);
  const dataList = Array.isArray(data) ? data : [];

  if (!biomarker) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Unknown biomarker</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">No trend data available.</p>
        </CardContent>
      </Card>
    );
  }

  if (dataList.length === 0) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>{biomarker.name}</CardTitle>
          {biomarker.referenceRangeText && (
            <p className="text-sm text-muted-foreground">
              {biomarker.referenceRangeText}
            </p>
          )}
        </CardHeader>
        <CardContent>
          <div className="relative h-[240px] w-full rounded-md border border-dashed border-muted-foreground/25 bg-muted/30">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={[]} margin={{ top: 20, right: 20, left: 20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis dataKey="date" tick={{ fontSize: 12 }} tickLine={false} />
                <YAxis tick={{ fontSize: 12 }} tickLine={false} />
                <Tooltip />
                <Line type="monotone" dataKey="value" stroke="hsl(var(--muted-foreground) / 0.5)" strokeWidth={1} dot={false} />
              </LineChart>
            </ResponsiveContainer>
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
              <p className="text-sm text-muted-foreground">No trend data yet</p>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  const chartData = dataList.map((p) => ({
    ...p,
    displayDate: formatDate(p.date),
  }));

  const values = chartData.map((d) => d.value);
  const minVal = Math.min(...values);
  const maxVal = Math.max(...values);
  const padding = (maxVal - minVal) * 0.1 || 1;
  const domain = [Math.floor(minVal - padding), Math.ceil(maxVal + padding)];

  return (
    <Card>
      <CardHeader>
        <CardTitle>{biomarker.name}</CardTitle>
        {biomarker.referenceRangeText && (
          <p className="text-sm text-muted-foreground">
            {biomarker.referenceRangeText}
          </p>
        )}
      </CardHeader>
      <CardContent>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 5, left: 5, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis
                dataKey="displayDate"
                tick={{ fontSize: 12 }}
                tickLine={false}
              />
              <YAxis
                domain={domain}
                tick={{ fontSize: 12 }}
                tickLine={false}
                unit={dataList[0]?.unit}
              />
              <Tooltip
                formatter={(value: number) => [`${value} ${dataList[0]?.unit ?? ""}`, "Value"]}
                labelFormatter={(label) => label}
              />
              {biomarker.referenceRange?.high != null && (
                <ReferenceLine
                  y={biomarker.referenceRange.high}
                  stroke="hsl(var(--destructive))"
                  strokeDasharray="2 2"
                />
              )}
              {biomarker.referenceRange?.low != null && (
                <ReferenceLine
                  y={biomarker.referenceRange.low}
                  stroke="hsl(var(--destructive))"
                  strokeDasharray="2 2"
                />
              )}
              <Line
                type="monotone"
                dataKey="value"
                stroke="hsl(var(--primary))"
                strokeWidth={2}
                dot={{ r: 3 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
