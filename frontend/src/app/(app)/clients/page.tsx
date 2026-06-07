"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import type { Client } from "@/lib/types";

const emptyClient = { name: "", email: "", address: "", notes: "" };

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [form, setForm] = useState(emptyClient);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);

  async function loadClients() {
    const data = await api.listClients();
    setClients(data);
  }

  useEffect(() => {
    loadClients()
      .catch((err) => toast.error(err instanceof Error ? err.message : "Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await api.updateClient(editingId, form);
        toast.success("Client updated");
      } else {
        await api.createClient(form);
        toast.success("Client added");
      }
      setForm(emptyClient);
      setEditingId(null);
      await loadClients();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    try {
      await api.deleteClient(deleteTarget.id);
      toast.success("Client deleted");
      setDeleteTarget(null);
      await loadClients();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete");
      setDeleteTarget(null);
    }
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-10">
      <PageHeader title="Clients" subtitle="Who you bill." />

      <Card className="mb-10">
        <h2 className="font-medium">{editingId ? "Edit client" : "Add client"}</h2>
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Input
              label="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <Input
              label="Email"
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <label className="block text-sm">
            <span className="mb-1.5 block font-medium text-ink">Address</span>
            <textarea
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              rows={2}
              className="w-full rounded-[var(--radius-sm)] border border-border bg-paper px-3 py-2"
            />
          </label>
          <label className="block text-sm">
            <span className="mb-1.5 block font-medium text-ink">Notes</span>
            <textarea
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={2}
              className="w-full rounded-[var(--radius-sm)] border border-border bg-paper px-3 py-2"
            />
          </label>
          <div className="flex gap-3">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : editingId ? "Save changes" : "Add client"}
            </Button>
            {editingId && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setEditingId(null);
                  setForm(emptyClient);
                }}
              >
                Cancel
              </Button>
            )}
          </div>
        </form>
      </Card>

      <Card padding={false}>
        {loading ? (
          <div className="space-y-4 px-6 py-8">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        ) : clients.length === 0 ? (
          <EmptyState message="No clients yet. Add one above — you'll need at least one before creating an invoice." />
        ) : (
          <ul className="divide-y divide-border-subtle">
            {clients.map((client) => (
              <li key={client.id} className="flex items-start justify-between gap-4 px-6 py-4">
                <div>
                  <p className="font-medium">{client.name}</p>
                  {client.email && <p className="text-sm text-ink-muted">{client.email}</p>}
                </div>
                <div className="flex gap-3 text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingId(client.id);
                      setForm({
                        name: client.name,
                        email: client.email,
                        address: client.address,
                        notes: client.notes,
                      });
                    }}
                    className="font-medium text-ink hover:underline"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(client)}
                    className="text-red-600 hover:underline"
                  >
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Dialog
        open={Boolean(deleteTarget)}
        title="Delete client?"
        description={
          deleteTarget
            ? `Remove ${deleteTarget.name}? Clients with linked documents cannot be deleted.`
            : undefined
        }
        confirmLabel="Delete"
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}