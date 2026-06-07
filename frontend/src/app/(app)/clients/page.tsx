"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { GroupedList, GroupedListItem } from "@/components/GroupedList";
import { EmptyState } from "@/components/EmptyState";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Paper } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { Textarea } from "@/components/ui/Textarea";
import { api, ApiError } from "@/lib/api";
import type { Client } from "@/lib/types";

const emptyClient = { name: "", email: "", address: "", notes: "" };

function clientSnapshot(form: typeof emptyClient) {
  return JSON.stringify(form);
}

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [form, setForm] = useState(emptyClient);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [savedFormSnapshot, setSavedFormSnapshot] = useState(clientSnapshot(emptyClient));

  async function loadClients() {
    const data = await api.listClients();
    setClients(data);
  }

  useEffect(() => {
    loadClients()
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) return;
        const message = err instanceof Error ? err.message : "Failed to load clients";
        setError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  }, []);

  function openAddForm() {
    setEditingId(null);
    setForm(emptyClient);
    setSavedFormSnapshot(clientSnapshot(emptyClient));
    setFormOpen(true);
  }

  function openEditForm(client: Client) {
    const next = {
      name: client.name,
      email: client.email,
      address: client.address,
      notes: client.notes,
    };
    setEditingId(client.id);
    setForm(next);
    setSavedFormSnapshot(clientSnapshot(next));
    setFormOpen(true);
  }

  function closeForm() {
    if (clientSnapshot(form) !== savedFormSnapshot) {
      const discard = window.confirm("Discard unsaved client changes?");
      if (!discard) return;
    }
    setFormOpen(false);
    setEditingId(null);
    setForm(emptyClient);
    setSavedFormSnapshot(clientSnapshot(emptyClient));
  }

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
      closeForm();
      await loadClients();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await api.deleteClient(deleteTarget.id);
      toast.success("Client deleted");
      setDeleteTarget(null);
      await loadClients();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to delete");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <PageHeader
        title="Clients"
        subtitle="Who you bill."
        action={
          !formOpen ? (
            <Button onClick={openAddForm}>Add client</Button>
          ) : (
            <Button variant="secondary" onClick={closeForm}>
              Cancel
            </Button>
          )
        }
      />

      {formOpen && (
        <Paper className="mb-8 p-6">
          <h2 className="font-medium">{editingId ? "Edit client" : "New client"}</h2>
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
            <Textarea
              label="Address"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              rows={2}
            />
            <Textarea
              label="Notes"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              rows={2}
            />
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : editingId ? "Save changes" : "Add client"}
            </Button>
          </form>
        </Paper>
      )}

      {error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : loading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-16 w-full" />
        </div>
      ) : clients.length === 0 ? (
        <EmptyState
          message="No clients yet."
          action={!formOpen ? <Button onClick={openAddForm}>Add client</Button> : undefined}
        />
      ) : (
        <GroupedList>
          {clients.map((client) => (
            <GroupedListItem key={client.id}>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="font-medium">{client.name}</p>
                  {client.email && (
                    <p className="truncate text-sm text-ink-muted">{client.email}</p>
                  )}
                </div>
                <div className="flex shrink-0 gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => openEditForm(client)}
                  >
                    Edit
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() => setDeleteTarget(client)}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </GroupedListItem>
          ))}
        </GroupedList>
      )}

      <Dialog
        open={Boolean(deleteTarget)}
        title="Delete client?"
        description={
          deleteTarget
            ? `Remove ${deleteTarget.name}? Clients with linked documents cannot be deleted.`
            : undefined
        }
        confirmLabel={deleting ? "Deleting…" : "Delete"}
        variant="danger"
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
        confirmDisabled={deleting}
      />
    </div>
  );
}