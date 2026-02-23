import type { TreatmentOption } from "@/types/lab";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface AITreatmentSuggestionProps {
  suggestions: TreatmentOption[];
  disclaimer: string;
}

export function AITreatmentSuggestion({
  suggestions,
  disclaimer,
}: AITreatmentSuggestionProps) {
  const list = Array.isArray(suggestions) ? suggestions : [];

  return (
    <Card>
      <CardHeader>
        <CardTitle>Potential treatment options (AI-generated)</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {list.length === 0 && (
          <p className="text-sm text-muted-foreground">No suggestions.</p>
        )}
        <ul className="space-y-3">
          {list.map((opt) => (
            <li key={opt.id} className="rounded-md border p-3">
              <div className="font-medium">{opt.name}</div>
              <div className="text-sm text-muted-foreground">{opt.category}</div>
              {opt.description && (
                <p className="mt-1 text-sm">{opt.description}</p>
              )}
            </li>
          ))}
        </ul>
        {disclaimer && (
          <p className="text-xs text-muted-foreground border-t pt-3">
            {disclaimer}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
