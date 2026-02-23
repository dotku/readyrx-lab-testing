import { useState, useEffect } from "react";
import type { Lab } from "@/types/lab";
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
import { fetchLabs, getLab, createLab, updateLab, deleteLab } from "@/lib/api";
import { mockLabs } from "@/data/mockData";

const emptyForm: Partial<Lab> = {
  id: "",
  name: "",
  code: "",
  integrationType: "HL7",
};

export function AdminLabsPage() {
  const [list, setList] = useState<Lab[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<Lab>>(emptyForm);

  const loadList = async () => {
    const data = await fetchLabs();
    setList(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    setLoading(true);
    loadList().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (list.length === 0 && !loading) setList(mockLabs);
  }, [list.length, loading]);

  const handleEdit = async (id: string) => {
    const one = await getLab(id);
    if (one) {
      setForm(one);
      setEditingId(id);
    } else {
      const found = list.find((l) => l.id === id);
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
    if (!window.confirm("Delete this lab? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      const deleted = await deleteLab(id);
      if (deleted) {
        setList((prev) => prev.filter((l) => l.id !== id));
        if (editingId === id) clearForm();
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.id || !form.name || !form.code || !form.integrationType) return;
    const payload: Lab = {
      id: form.id,
      name: form.name,
      code: form.code,
      integrationType: form.integrationType as "HL7" | "FHIR",
      createdAt: form.createdAt ?? new Date().toISOString(),
    };
    if (editingId) {
      const updated = await updateLab(editingId, payload);
      if (updated) {
        setList((prev) => prev.map((l) => (l.id === editingId ? updated : l)));
        clearForm();
      }
    } else {
      const created = await createLab(payload);
      if (created) {
        setList((prev) => [...prev, created]);
        clearForm();
      } else {
        setList((prev) => [...prev, payload]);
        clearForm();
      }
    }
  };

  const displayList = list.length > 0 ? list : mockLabs;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Labs</CardTitle>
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
                  <TableHead>Integration</TableHead>
                  <TableHead className="w-[120px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayList.map((lab) => (
                  <TableRow key={lab.id}>
                    <TableCell>{lab.id}</TableCell>
                    <TableCell>{lab.name}</TableCell>
                    <TableCell>{lab.code}</TableCell>
                    <TableCell>{lab.integrationType}</TableCell>
                    <TableCell className="flex gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="cursor-pointer"
                        onClick={() => handleEdit(lab.id)}
                      >
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="cursor-pointer text-destructive hover:text-destructive hover:bg-destructive/10"
                        onClick={() => handleDelete(lab.id)}
                        disabled={deletingId === lab.id}
                      >
                        {deletingId === lab.id ? "…" : "Delete"}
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
              <Label>Integration type</Label>
              <Select
                value={form.integrationType ?? "HL7"}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    integrationType: e.target.value as "HL7" | "FHIR",
                  }))
                }
                className="w-full max-w-xs cursor-pointer"
              >
                <option value="HL7">HL7</option>
                <option value="FHIR">FHIR</option>
              </Select>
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
