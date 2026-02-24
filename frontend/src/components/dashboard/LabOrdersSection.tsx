import { useState, useEffect } from "react";
import type { Lab, LabTest, LabOrder, Biomarker } from "@/types/lab";
import { fetchBiomarkers } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";

function getLabById(labs: Lab[], id: string): Lab | undefined {
  const list = Array.isArray(labs) ? labs : [];
  return list.find((l) => l.id === id);
}

interface LabOrdersSectionProps {
  patientId: string;
  orders: LabOrder[];
  labs: Lab[];
  labTests: LabTest[];
  onOrdersChange: () => void;
}

export function LabOrdersSection({
  patientId,
  orders,
  labs,
  labTests,
  onOrdersChange,
}: LabOrdersSectionProps) {
  const labsList = Array.isArray(labs) ? labs : [];
  const testsList = Array.isArray(labTests) ? labTests : [];
  const [biomarkers, setBiomarkers] = useState<Biomarker[]>([]);
  const [selectedBiomarkersByTest, setSelectedBiomarkersByTest] = useState<Record<string, string[]>>({});

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const b = await fetchBiomarkers();
        if (mounted && Array.isArray(b)) setBiomarkers(b);
      } catch {
        // ignore - UI will work with ids only
      }
    })();
    return () => {
      mounted = false;
    };
  }, []);
  const [labId, setLabId] = useState(labsList[0]?.id ?? "");
  const [testIds, setTestIds] = useState<string[]>(
    testsList[0] ? [testsList[0].id] : []
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const testsForLab = testsList.filter(
    (t) => t.labId === labId || !t.labId
  );
  const testsToShow =
    testsForLab.length > 0 ? testsForLab : testsList;

  const toggleTest = (id: string) => {
    setTestIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  // Keep per-test biomarker selections in sync with selected tests
  useEffect(() => {
    setSelectedBiomarkersByTest((prev) => {
      const next: Record<string, string[]> = { ...prev };
      // Add defaults for newly selected tests
      for (const tid of testIds) {
        if (!next[tid]) {
          const test = testsList.find((t) => t.id === tid);
          next[tid] = Array.isArray(test?.biomarkerIds) ? [...test!.biomarkerIds] : [];
        }
      }
      // Remove entries for unselected tests
      for (const k of Object.keys(next)) {
        if (!testIds.includes(k)) delete next[k];
      }
      return next;
    });
  }, [testIds, testsList]);

  const toggleBiomarkerForTest = (testId: string, biomarkerId: string) => {
    setSelectedBiomarkersByTest((prev) => {
      const curr = new Set(prev[testId] ?? []);
      if (curr.has(biomarkerId)) curr.delete(biomarkerId);
      else curr.add(biomarkerId);
      return { ...prev, [testId]: Array.from(curr) };
    });
  };

  function getBiomarkerName(id: string) {
    const b = biomarkers.find((x) => x.id === id);
    return b ? b.name : id;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const { createOrder } = await import("@/lib/api");
      // Aggregate selected biomarker overrides across tests (unique)
      const biomarkerIds = Array.from(
        new Set(Object.values(selectedBiomarkersByTest).flat())
      );
      const payload = {
        patientId,
        labId: labId || labsList[0]?.id,
        testIds: testIds.length ? testIds : testsList[0] ? [testsList[0].id] : [],
        biomarkerIds: biomarkerIds.length ? biomarkerIds : undefined,
      };
      const order = await createOrder(payload);
      if (order) {
        onOrdersChange();
        setTestIds(testsList[0] ? [testsList[0].id] : []);
      } else {
        setError("Create order failed (API not connected).");
      }
    } catch (err) {
      setError(String(err));
    } finally {
      setSubmitting(false);
    }
  };

  const sortedOrders = [...(Array.isArray(orders) ? orders : [])].sort(
    (a, b) =>
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Lab Orders</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Lab</Label>
            <Select
              value={labId}
              onChange={(e) => setLabId(e.target.value)}
              className="w-full max-w-xs cursor-pointer"
            >
              {labsList.map((lab) => (
                <option key={lab.id} value={lab.id}>
                  {lab.name}
                </option>
              ))}
              {labsList.length === 0 && (
                <option value="">No labs (connect API)</option>
              )}
            </Select>
          </div>
          <div className="space-y-2">
            <Label>Tests</Label>
            <div className="flex flex-wrap gap-3">
              {testsToShow.map((test) => (
                <div key={test.id} className="w-full">
                  <label
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={testIds.includes(test.id)}
                      onChange={() => toggleTest(test.id)}
                      className="cursor-pointer rounded border-input"
                    />
                    <span className="text-sm">{test.name}</span>
                  </label>
                  {testIds.includes(test.id) && Array.isArray(test.biomarkerIds) && test.biomarkerIds.length > 0 && (
                    <div className="ml-6 mt-2 text-sm text-muted-foreground">
                      <div className="mb-1">Includes (toggle to override):</div>
                      <ul className="list-disc list-inside">
                        {test.biomarkerIds.map((bid) => {
                          const checked = (selectedBiomarkersByTest[test.id] ?? []).includes(bid);
                          return (
                            <li key={bid} className="flex items-center gap-2">
                              <label className="flex items-center gap-2 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleBiomarkerForTest(test.id, bid)}
                                  className="cursor-pointer rounded border-input"
                                />
                                <span>{getBiomarkerName(bid)}</span>
                              </label>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  )}
                </div>
              ))}
              {testsToShow.length === 0 && (
                <span className="text-sm text-muted-foreground">
                  No tests (connect API)
                </span>
              )}
            </div>
          </div>
          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}
          <Button type="submit" disabled={submitting}>
            {submitting ? "Submitting…" : "Create order"}
          </Button>
        </form>

        <div>
          <Label className="text-muted-foreground">Recent orders</Label>
          <ul className="mt-2 space-y-2">
            {sortedOrders.length === 0 && (
              <li className="text-sm text-muted-foreground">
                No orders yet.
              </li>
            )}
            {sortedOrders.map((order) => {
              const lab = getLabById(labsList, order.labId);
              return (
                <li
                  key={order.id}
                  className="flex items-center justify-between rounded-md border px-3 py-2 text-sm"
                >
                  <span>
                    {lab?.name ?? order.labId} ·{" "}
                    {new Date(order.createdAt).toLocaleDateString()}
                  </span>
                  <Badge
                    variant={
                      order.status === "completed"
                        ? "success"
                        : order.status === "cancelled"
                          ? "destructive"
                          : "secondary"
                    }
                  >
                    {order.status}
                  </Badge>
                </li>
              );
            })}
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}
