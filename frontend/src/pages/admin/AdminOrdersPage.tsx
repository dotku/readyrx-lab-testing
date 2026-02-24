import { useState, useEffect } from "react";
import type { LabOrder } from "@/types/lab";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { fetchAllOrders, patchOrder, deleteOrder, fetchLabs, fetchLabTests, fetchBiomarkers } from "@/lib/api";
import { mockOrders, mockLabs, mockLabTests, mockBiomarkers } from "@/data/mockData";

const STATUSES: LabOrder["status"][] = [
  "pending",
  "sent",
  "in_progress",
  "completed",
  "cancelled",
];

export function AdminOrdersPage() {
  const [list, setList] = useState<LabOrder[]>([]);
  const [labs, setLabs] = useState(mockLabs);
  const [labTests, setLabTests] = useState(mockLabTests);
  const [biomarkers, setBiomarkers] = useState(mockBiomarkers);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadList = async () => {
    const [orders, l, t, b] = await Promise.all([
      fetchAllOrders(),
      fetchLabs(),
      fetchLabTests(),
      fetchBiomarkers(),
    ]);
    setList(Array.isArray(orders) ? orders : []);
    setLabs(Array.isArray(l) ? l : mockLabs);
    setLabTests(Array.isArray(t) ? t : mockLabTests);
    setBiomarkers(Array.isArray(b) ? b : mockBiomarkers);
  };

  useEffect(() => {
    setLoading(true);
    loadList().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (list.length === 0 && !loading) setList(mockOrders);
  }, [list.length, loading]);

  const handleStatusChange = async (orderId: string, status: LabOrder["status"]) => {
    const updated = await patchOrder(orderId, { status });
    if (updated) {
      setList((prev) => prev.map((o) => (o.id === orderId ? updated : o)));
    } else {
      setList((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status } : o))
      );
    }
  };

  const handleDelete = async (orderId: string) => {
    if (!window.confirm("Delete this order? This cannot be undone.")) return;
    setDeletingId(orderId);
    try {
      const deleted = await deleteOrder(orderId);
      if (deleted) {
        setList((prev) => prev.filter((o) => o.id !== orderId));
      }
    } finally {
      setDeletingId(null);
    }
  };

  const displayList = list.length > 0 ? list : mockOrders;
  const getLabName = (id: string) => labs.find((l) => l.id === id)?.name ?? id;
  const getTestNames = (ids: string[]) =>
    ids.map((id) => labTests.find((t) => t.id === id)?.name ?? id).join(", ");
  const getBiomarkerNamesForOrder = (order: typeof list[number]) => {
    if (!order) return "";
    // Use explicit overrides if present
    if (Array.isArray(order.biomarkerIds) && order.biomarkerIds.length > 0) {
      return order.biomarkerIds
        .map((id) => biomarkers.find((b) => b.id === id)?.name ?? id)
        .join(", ");
    }
    // Otherwise derive from test definitions
    const ids = new Set<string>();
    for (const tid of order.testIds || []) {
      const test = labTests.find((t) => t.id === tid);
      if (test && Array.isArray(test.biomarkerIds)) {
        for (const bid of test.biomarkerIds) ids.add(bid);
      }
    }
    return Array.from(ids)
      .map((id) => biomarkers.find((b) => b.id === id)?.name ?? id)
      .join(", ");
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Orders</CardTitle>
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
                  <TableHead>Lab</TableHead>
                  <TableHead>Tests</TableHead>
                  <TableHead>Biomarkers</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="w-[80px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayList.map((order) => (
                  <TableRow key={order.id}>
                    <TableCell className="font-mono text-sm">{order.id}</TableCell>
                    <TableCell>{order.patientId}</TableCell>
                    <TableCell>{getLabName(order.labId)}</TableCell>
                    <TableCell className="max-w-[180px] truncate">
                      {getTestNames(order.testIds)}
                    </TableCell>
                    <TableCell>
                      <Select
                        value={order.status}
                        onChange={(e) =>
                          handleStatusChange(
                            order.id,
                            e.target.value as LabOrder["status"]
                          )
                        }
                        className="w-[130px] cursor-pointer"
                      >
                        {STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </Select>
                    </TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {getBiomarkerNamesForOrder(order)}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {new Date(order.createdAt).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="cursor-pointer text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleDelete(order.id)}
                        disabled={deletingId === order.id}
                      >
                        {deletingId === order.id ? "…" : "Delete"}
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
