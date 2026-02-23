import { useState, useEffect } from "react";
import type { TreatmentOption } from "@/types/lab";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fetchTreatmentOptions, getTreatmentOption, createTreatmentOption, updateTreatmentOption, deleteTreatmentOption } from "@/lib/api";
import { mockTreatmentOptions } from "@/data/mockData";

const emptyForm: Partial<TreatmentOption> = {
  id: "",
  name: "",
  description: "",
  category: "",
};

export function AdminTreatmentOptionsPage() {
  const [list, setList] = useState<TreatmentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState<Partial<TreatmentOption>>(emptyForm);

  const loadList = async () => {
    const data = await fetchTreatmentOptions();
    setList(Array.isArray(data) ? data : []);
  };

  useEffect(() => {
    setLoading(true);
    loadList().finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (list.length === 0 && !loading) setList(mockTreatmentOptions);
  }, [list.length, loading]);

  const handleEdit = async (id: string) => {
    const one = await getTreatmentOption(id);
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
    if (!window.confirm("Delete this treatment option? This cannot be undone.")) return;
    setDeletingId(id);
    try {
      const deleted = await deleteTreatmentOption(id);
      if (deleted) {
        setList((prev) => prev.filter((t) => t.id !== id));
        if (editingId === id) clearForm();
      }
    } finally {
      setDeletingId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.id || !form.name || !form.description || !form.category) return;
    const payload: TreatmentOption = {
      id: form.id,
      name: form.name,
      description: form.description,
      category: form.category,
    };
    if (editingId) {
      const updated = await updateTreatmentOption(editingId, payload);
      if (updated) {
        setList((prev) => prev.map((t) => (t.id === editingId ? updated : t)));
        clearForm();
      }
    } else {
      const created = await createTreatmentOption(payload);
      if (created) {
        setList((prev) => [...prev, created]);
        clearForm();
      } else {
        setList((prev) => [...prev, payload]);
        clearForm();
      }
    }
  };

  const displayList = list.length > 0 ? list : mockTreatmentOptions;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Treatment options</CardTitle>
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
                  <TableHead>Category</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="w-[120px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {displayList.map((t) => (
                  <TableRow key={t.id}>
                    <TableCell>{t.id}</TableCell>
                    <TableCell>{t.name}</TableCell>
                    <TableCell>{t.category}</TableCell>
                    <TableCell className="max-w-[200px] truncate">
                      {t.description}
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
              <Label>Category</Label>
              <Input
                value={form.category ?? ""}
                onChange={(e) =>
                  setForm((f) => ({ ...f, category: e.target.value }))
                }
              />
            </div>
            <div>
              <Label>Description</Label>
              <Textarea
                value={form.description ?? ""}
                onChange={(e) =>
                  setForm((f) => ({ ...f, description: e.target.value }))
                }
                rows={3}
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
