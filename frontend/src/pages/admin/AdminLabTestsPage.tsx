import { useState, useEffect } from "react";
import type { LabTest, Lab, Biomarker } from "@/types/lab";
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
import { Select } from "@/components/ui/select";
import { fetchLabTests, getLabTest, createLabTest, updateLabTest, deleteLabTest, fetchLabs, fetchBiomarkers } from "@/lib/api";
import { mockLabTests, mockLabs, mockBiomarkers } from "@/data/mockData";

const emptyForm: Partial<LabTest> = {
  id: "",
  name: "",
  code: "",
  biomarkerIds: [],
  labId: "",
};

export function AdminLabTestsPage() {
  const [list, setList] = useState<LabTest[]>([]);
  const [labs, setLabs] = useState<Lab[]>([]);
  const [biomarkers, setBiomarkers] = useState<Biomarker[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<LabTest>>(emptyForm);

  const loadList = async () => {
    const [t, l, b] = await Promise.all([
      fetchLabTests(),
      fetchLabs(),
      fetchBiomarkers(),
    ]);
    setList(Array.isArray(t) ? t : []);
    setLabs(Array.isArray(l) ? l : mockLabs);
    setBiomarkers(Array.isArray(b) ? b : mockBiomarkers);
  };

  useEffect(() => {
    setLoading(true);
    loadList().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (list.length === 0 && !loading) setList(mockLabTests);
  }, [list.length, loading]);

  const handleEdit = async (id: string) => {
    const one = await getLabTest(id);
    if (one) {
      setForm(one);
      setEditingId(id);
    } else {
      const found = list.find((t) => t.id === id);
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
    if (!window.confirm("Delete this lab test? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      const deleted = await deleteLabTest(id);
      if (deleted) {
        setList((prev) => prev.filter((t) => t.id !== id));
        if (editingId === id) clearForm();
      }
    } finally {
      setDeletingId(null);
    }
  };

  const toggleBiomarker = (id: string) => {
    setForm((f) => ({
      ...f,
      biomarkerIds: (f.biomarkerIds ?? []).includes(id)
        ? (f.biomarkerIds ?? []).filter((x) => x !== id)
        : [...(f.biomarkerIds ?? []), id],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.id || !form.name || !form.code || !form.labId || !form.biomarkerIds) return;
    const payload: LabTest = {
      id: form.id,
      name: form.name,
      code: form.code,
      biomarkerIds: form.biomarkerIds,
      labId: form.labId,
      createdAt: form.createdAt ?? new Date().toISOString(),
    };
    if (editingId) {
      const updated = await updateLabTest(editingId, payload);
      if (updated) {
        setList((prev) => prev.map((t) => (t.id === editingId ? updated : t)));
        clearForm();
      }
    } else {
      const created = await createLabTest(payload);
      if (created) {
        setList((prev) => [...prev, created]);
        clearForm();
      } else {
        setList((prev) => [...prev, payload]);
        clearForm();
      }
    }
  };

  const displayList = list.length > 0 ? list : mockLabTests;
  const labsList = labs.length > 0 ? labs : mockLabs;
  const biomarkersList = biomarkers.length > 0 ? biomarkers : mockBiomarkers;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Lab tests</CardTitle>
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
                  <TableHead>Lab</TableHead>
                  <TableHead className="w-[120px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayList.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>{t.id}</TableCell>
                    <TableCell>{t.name}</TableCell>
                    <TableCell>{t.code}</TableCell>
                    <TableCell>
                      {labsList.find((l) => l.id === t.labId)?.name ?? t.labId}
                    </TableCell>
                    <TableCell className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="cursor-pointer"
                        onClick={() => handleEdit(t.id)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="cursor-pointer text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleDelete(t.id)}
                        disabled={deletingId === t.id}
                      >
                        {deletingId === t.id ? "…" : "Delete"}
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
              <Label>Lab</Label>
              <Select
                value={form.labId ?? ""}
                onChange={(e) => setForm((f) => ({ ...f, labId: e.target.value }))}
                className="w-full cursor-pointer"
              >
                {labsList.map((lab) => (
                  <option key={lab.id} value={lab.id}>
                    {lab.name}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Biomarkers</Label>
              <div className="flex flex-wrap gap-3 mt-2">
                {biomarkersList.map((b) => (
                  <label
                    key={b.id}
                    className="flex items-center gap-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={(form.biomarkerIds ?? []).includes(b.id)}
                      onChange={() => toggleBiomarker(b.id)}
                      className="cursor-pointer rounded border-input"
                    />
                    <span className="text-sm">{b.name}</span>
                  </label>
                ))}
              </div>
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
