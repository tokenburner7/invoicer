"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import type {
  BusinessProfile,
  Client,
  DocumentStatus,
  DocumentType,
  Invoice,
  LineItem,
} from "@/lib/types";
import { dueDateFromIssue, invoiceTotals, localToday, resolveDueDate } from "@/lib/money";
import { DocumentPreview } from "./DocumentPreview";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { Paper } from "./ui/Card";

const emptyLine = (): LineItem => ({ description: "", quantity: 1, unit_price: 0 });

interface InvoiceFormProps {
  clients: Client[];
  profile: BusinessProfile;
  documentType: DocumentType;
  initial?: Invoice;
  onSubmit: (payload: {
    client_id: number;
    document_type: DocumentType;
    issue_date: string;
    due_date: string | null;
    notes: string;
    tax_rate: number | null;
    line_items: LineItem[];
    status?: string;
  }) => Promise<void>;
}

export function InvoiceForm({
  clients,
  profile,
  documentType,
  initial,
  onSubmit,
}: InvoiceFormProps) {
  const [clientId, setClientId] = useState(initial?.client.id ?? clients[0]?.id ?? 0);
  const defaultIssueDate = initial?.issue_date ?? localToday();
  const [issueDate, setIssueDate] = useState(defaultIssueDate);
  const [dueDate, setDueDate] = useState(resolveDueDate(initial, defaultIssueDate));
  const [notes, setNotes] = useState(initial?.notes ?? "");
  const [taxRate, setTaxRate] = useState(
    (initial?.tax_rate ?? profile.tax_rate).toString(),
  );
  const [status, setStatus] = useState<DocumentStatus>(initial?.status ?? "draft");
  const [lineItems, setLineItems] = useState<LineItem[]>(
    initial?.line_items.length ? initial.line_items : [emptyLine()],
  );
  const [saving, setSaving] = useState(false);
  const [pdfVersion, setPdfVersion] = useState(0);

  const selectedClient = clients.find((c) => c.id === clientId);

  const totals = useMemo(() => {
    const rate = taxRate === "" ? profile.tax_rate : Number(taxRate);
    const { subtotal, taxAmount, total } = invoiceTotals(lineItems, rate);
    return { subtotal, taxAmount, total, rate };
  }, [lineItems, taxRate, profile.tax_rate]);

  function updateLine(index: number, field: keyof LineItem, value: string) {
    setLineItems((items) =>
      items.map((item, i) =>
        i === index
          ? { ...item, [field]: field === "description" ? value : Number(value) }
          : item,
      ),
    );
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const items = lineItems.filter((item) => item.description.trim());
    if (items.length === 0) {
      toast.error("At least one line item is required");
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        client_id: clientId,
        document_type: documentType,
        issue_date: issueDate,
        due_date: dueDate || null,
        notes,
        tax_rate: (() => {
          if (taxRate === "") return null;
          const rate = Number(taxRate);
          return rate === profile.tax_rate ? null : rate;
        })(),
        line_items: items,
        status: initial ? status : undefined,
      });
      toast.success(initial ? "Document saved" : `${documentType} created`);
      if (initial) setPdfVersion((v) => v + 1);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (!clients.length) {
    return (
      <Paper className="p-12 text-center">
        <p className="text-ink-muted">Add a client before creating a {documentType}.</p>
        <Link href="/clients" className="mt-4 inline-block">
          <Button>Add client</Button>
        </Link>
      </Paper>
    );
  }

  const previewData = {
    number: initial?.number,
    documentType,
    issueDate,
    dueDate: dueDate || undefined,
    status: initial ? status : undefined,
    client: selectedClient,
    lineItems,
    notes,
    taxRate: totals.rate,
    subtotal: totals.subtotal,
    taxAmount: totals.taxAmount,
    total: totals.total,
    currency: profile.currency,
    profile,
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px] xl:grid-cols-[1fr_420px]">
      <form onSubmit={handleSubmit}>
        <Paper className="p-8">
          <div className="mb-8 flex items-baseline justify-between border-b border-border-subtle pb-6">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-ink-faint">
                {documentType}
              </p>
              <h2 className="mt-1 font-mono text-xl tabular-nums">
                {initial?.number ?? "New document"}
              </h2>
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-ink">Client</span>
              <select
                value={clientId}
                onChange={(e) => setClientId(Number(e.target.value))}
                className="w-full rounded-[var(--radius-sm)] border border-border bg-paper px-3 py-2"
                required
              >
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </select>
            </label>
            <Input
              label="Issue date"
              type="date"
              value={issueDate}
              onChange={(e) => {
                const nextIssue = e.target.value;
                setIssueDate(nextIssue);
                if (!initial) setDueDate(dueDateFromIssue(nextIssue));
              }}
              required
            />
            <Input
              label="Due date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />
            <Input
              label="Tax rate (%)"
              type="number"
              min="0"
              step="0.1"
              value={taxRate}
              onChange={(e) => setTaxRate(e.target.value)}
            />
            {initial && (
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-ink">Status</span>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as DocumentStatus)}
                  className="w-full rounded-[var(--radius-sm)] border border-border bg-paper px-3 py-2"
                >
                  <option value="draft">Draft</option>
                  <option value="sent">Sent</option>
                  <option value="paid">Paid</option>
                </select>
              </label>
            )}
          </div>

          <div className="mt-10">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-[11px] font-medium uppercase tracking-wider text-ink-faint">
                Line items
              </p>
              <button
                type="button"
                onClick={() => setLineItems((items) => [...items, emptyLine()])}
                className="text-sm font-medium text-ink hover:underline"
              >
                Add line
              </button>
            </div>

            <div className="space-y-2">
              {lineItems.map((item, index) => (
                <div
                  key={index}
                  className="grid grid-cols-12 items-center gap-2 border-b border-border-subtle/60 py-2"
                >
                  <input
                    placeholder="Description"
                    value={item.description}
                    onChange={(e) => updateLine(index, "description", e.target.value)}
                    className="col-span-6 bg-transparent px-1 py-1.5 placeholder:text-ink-faint focus:outline-none"
                    required
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.quantity}
                    onChange={(e) => updateLine(index, "quantity", e.target.value)}
                    className="col-span-2 bg-transparent px-1 py-1.5 text-right tabular-nums focus:outline-none"
                  />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={item.unit_price}
                    onChange={(e) => updateLine(index, "unit_price", e.target.value)}
                    className="col-span-3 bg-transparent px-1 py-1.5 text-right tabular-nums focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label={`Remove line item ${index + 1}`}
                    onClick={() => setLineItems((items) => items.filter((_, i) => i !== index))}
                    className="col-span-1 text-ink-faint hover:text-red-600 disabled:opacity-30"
                    disabled={lineItems.length === 1}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8">
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-ink">Notes</span>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
                placeholder="Payment terms, bank details..."
                className="w-full rounded-[var(--radius-sm)] border border-border bg-paper px-3 py-2 placeholder:text-ink-faint"
              />
            </label>
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-border-subtle pt-6">
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : initial ? "Save" : `Create ${documentType}`}
            </Button>
          </div>
        </Paper>
      </form>

      <DocumentPreview
        data={previewData}
        invoiceId={initial?.id}
        pdfVersion={pdfVersion}
        pdfOnly={!!initial}
      />
    </div>
  );
}