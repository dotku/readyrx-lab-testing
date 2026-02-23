import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function EmptyTrendChartPlaceholder() {
  return (
    <Card className="md:col-span-2">
      <CardHeader>
        <CardTitle>Biomarker trends</CardTitle>
        <p className="text-sm text-muted-foreground">
          Charts will appear here when you have biomarkers and lab results.
        </p>
      </CardHeader>
      <CardContent>
        <div className="relative h-[240px] w-full rounded-md border border-dashed border-muted-foreground/25 bg-muted/30">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={[]}
              margin={{ top: 20, right: 20, left: 20, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="date" tick={{ fontSize: 12 }} tickLine={false} />
              <YAxis tick={{ fontSize: 12 }} tickLine={false} />
              <Tooltip />
              <Line
                type="monotone"
                dataKey="value"
                stroke="hsl(var(--muted-foreground) / 0.5)"
                strokeWidth={1}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <p className="text-sm text-muted-foreground">
              No biomarker trend data yet
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
