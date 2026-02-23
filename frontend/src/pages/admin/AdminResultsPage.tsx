import { useState, useEffect } from "react";
import type { LabResult } from "@/types/lab";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { fetchAllResults, deleteResult, fetchLabs, fetchLabTests } from "@/lib/api";
import { mockResults, mockLabs, mockLabTests } from "@/data/mockData";

export function AdminResultsPage() {
  const [list, setList] = useState<LabResult[]>([]);
  const [labs, setLabs] = useState(mockLabs);
  const [labTests, setLabTests] = useState(mockLabTests);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadList = async () => {
    const [results, l, t] = await Promise.all([
      fetchAllResults(),
      fetchLabs(),
      fetchLabTests(),
    ]);
    setList(Array.isArray(results) ? results : []);
    setLabs(Array.isArray(l) ? l : mockLabs);
    setLabTests(Array.isArray(t) ? t : mockLabTests);
  };

  useEffect(() => {
    setLoading(true);
    loadList().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (list.length === 0 && !loading) setList(mockResults);
  }, [list.length, loading]);

  const handleDelete = async (resultId: string) => {
    if (!window.confirm("Delete this lab result? This cannot be undone.")) return;
    setDeletingId(resultId);
    try {
      const deleted = await deleteResult(resultId);
      if (deleted) {
        setList((prev) => prev.filter((r) => r.id !== resultId));
      }
    } finally {
      setDeletingId(null);
    }
  };

  const displayList = list.length > 0 ? list : mockResults;
  const getLabName = (id: string) => labs.find((l) => l.id === id)?.name ?? id;
  const getTestName = (id: string) => labTests.find((t) => t.id === id)?.name ?? id;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Lab results</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Patient</TableHead>
                  <TableHead>Order</TableHead>
                  <TableHead>Lab</TableHead>
                  <TableHead>Test</TableHead>
                  <TableHead>Reported</TableHead>
                  <TableHead>Values</TableHead>
                  <TableHead className="w-[80px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayList.map((result) => (
                  <TableRow key={result.id}>
                    <TableCell className="font-mono text-sm">{result.id}</TableCell>
                    <TableCell>{result.patientId}</TableCell>
                    <TableCell className="font-mono text-sm">{result.labOrderId}</TableCell>
                    <TableCell>{getLabName(result.labId)}</TableCell>
                    <TableCell>{getTestName(result.testId)}</TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(result.reportedAt).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      {result.values.length} biomarker{result.values.length !== 1 ? "s" : ""}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="cursor-pointer text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleDelete(result.id)}
                        disabled={deletingId === result.id}
                      >
                        {deletingId === result.id ? "…" : "Delete"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
