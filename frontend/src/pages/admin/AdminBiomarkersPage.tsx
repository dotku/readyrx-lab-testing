import { useState, useEffect } from "react";
import type { Biomarker } from "@/types/lab";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchBiomarkers, getBiomarker, createBiomarker, updateBiomarker, deleteBiomarker } from "@/lib/api";
import { mockBiomarkers } from "@/data/mockData";

const emptyForm: Partial<Biomarker> = {
  id: "",
  name: "",
  code: "",
  unit: "",
  referenceRangeText: "",
};

export function AdminBiomarkersPage() {
  const [list, setList] = useState<Biomarker[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Biomarker>>(emptyForm);

  const loadList = async () => {
    const data = await fetchBiomarkers();
    setList(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    setLoading(true);
    loadList().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (list.length === 0 && !loading) setList(mockBiomarkers);
  }, [list.length, loading]);

  const handleEdit = async (id: string) => {
    const one = await getBiomarker(id);
    if (one) {
      setForm(one);
      setEditingId(id);
    } else {
      const found = list.find((b) => b.id === id);
      if (found) {
        setForm(found);
        setEditingId(id);
      }
    }
  };

  const clearForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm("Delete this biomarker? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      const deleted = await deleteBiomarker(id);
      if (deleted) {
        setList((prev) => prev.filter((b) => b.id !== id));
        if (editingId === id) clearForm();
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.id || !form.name || !form.code || !form.unit) return;
    const payload: Biomarker = {
      id: form.id,
      name: form.name,
      code: form.code,
      unit: form.unit,
      referenceRange: form.referenceRange,
      referenceRangeText: form.referenceRangeText,
    };
    if (editingId) {
      const updated = await updateBiomarker(editingId, payload);
      if (updated) {
        setList((prev) => prev.map((b) => (b.id === editingId ? updated : b)));
        clearForm();
      }
    } else {
      const created = await createBiomarker(payload);
      if (created) {
        setList((prev) => [...prev, created]);
        clearForm();
      } else {
        setList((prev) => [...prev, payload]);
        clearForm();
      }
    }
  };

  const displayList = list.length > 0 ? list : mockBiomarkers;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Biomarkers</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading…</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Code</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Ref range</TableHead>
                  <TableHead className="w-[120px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayList.map((b) => (
                  <TableRow key={b.id}>
                    <TableCell>{b.id}</TableCell>
                    <TableCell>{b.name}</TableCell>
                    <TableCell>{b.code}</TableCell>
                    <TableCell>{b.unit}</TableCell>
                    <TableCell>
                      {b.referenceRange
                        ? `${b.referenceRange.low}–${b.referenceRange.high}`
                        : b.referenceRangeText ?? "—"}
                    </TableCell>
                    <TableCell className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="cursor-pointer"
                        onClick={() => handleEdit(b.id)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="cursor-pointer text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleDelete(b.id)}
                        disabled={deletingId === b.id}
                      >
                        {deletingId === b.id ? "…" : "Delete"}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Create / Edit</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4 max-w-md">
            <div>
              <Label>ID</Label>
              <Input
                value={form.id ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
                disabled={!!editingId}
              />
            </div>
            <div>
              <Label>Name</Label>
              <Input
                value={form.name ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div>
              <Label>Code</Label>
              <Input
                value={form.code ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
              />
            </div>
            <div>
              <Label>Unit</Label>
              <Input
                value={form.unit ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, unit: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Ref low</Label>
                <Input
                  type="number"
                  value={form.referenceRange?.low ?? ""}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      referenceRange: {
                        ...f.referenceRange,
                        low: Number(e.target.value),
                        high: f.referenceRange?.high ?? 0,
                      },
                    }))
                  }
                />
              </div>
              <div>
                <Label>Ref high</Label>
                <Input
                  type="number"
                  value={form.referenceRange?.high ?? ""}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      referenceRange: {
                        ...f.referenceRange,
                        low: f.referenceRange?.low ?? 0,
                        high: Number(e.target.value),
                      },
                    }))
                  }
                />
              </div>
            </div>
            <div>
              <Label>Reference range text</Label>
              <Input
                value={form.referenceRangeText ?? ""}
                onChange={(e) =>
                  setForm((f) => ({ ...f, referenceRangeText: e.target.value }))
                }
              />
            </div>
            <div className="flex gap-2">
              <Button type="submit" className="cursor-pointer">
                {editingId ? "Update" : "Create"}
              </Button>
              {editingId && (
                <Button
                  type="button"
                  variant="outline"
                  className="cursor-pointer"
                  onClick={clearForm}
                >
                  Cancel
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
