"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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
import { invoiceFormSnapshot, type InvoiceFormState } from "@/lib/invoice-snapshot";
import { useUnsavedChanges } from "@/lib/unsaved-changes";
import { GuardedLink } from "./GuardedLink";
import { DocumentPreview } from "./DocumentPreview";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { Paper } from "./ui/Card";
import { Select } from "./ui/Select";
import { Textarea } from "./ui/Textarea";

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

function buildFormState(
  clientId: number,
  documentType: DocumentType,
  issueDate: string,
  dueDate: string,
  notes: string,
  taxRate: string,
  status: DocumentStatus,
  lineItems: LineItem[],
): InvoiceFormState {
  return {
    clientId,
    documentType,
    issueDate,
    dueDate,
    notes,
    taxRate,
    status,
    lineItems,
  };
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
  const [savedSnapshot, setSavedSnapshot] = useState("");

  useEffect(() => {
    if (initial?.status) setStatus(initial.status);
  }, [initial?.status]);

  useEffect(() => {
    setSavedSnapshot(
      invoiceFormSnapshot(
        buildFormState(
          initial?.client.id ?? clients[0]?.id ?? 0,
          documentType,
          initial?.issue_date ?? localToday(),
          resolveDueDate(initial, initial?.issue_date ?? localToday()),
          initial?.notes ?? "",
          (initial?.tax_rate ?? profile.tax_rate).toString(),
          initial?.status ?? "draft",
          initial?.line_items.length ? initial.line_items : [emptyLine()],
        ),
      ),
    );
  }, [initial, clients, documentType, profile.tax_rate]);

  const formState = useMemo(
    () =>
      buildFormState(
        clientId,
        documentType,
        issueDate,
        dueDate,
        notes,
        taxRate,
        status,
        lineItems,
      ),
    [clientId, documentType, issueDate, dueDate, notes, taxRate, status, lineItems],
  );

  const isDirty = useMemo(
    () => Boolean(savedSnapshot && invoiceFormSnapshot(formState) !== savedSnapshot),
    [formState, savedSnapshot],
  );

  const filledLineItems = useMemo(
    () => lineItems.filter((item) => item.description.trim()),
    [lineItems],
  );

  const resolvedTaxRate = useMemo(() => {
    if (taxRate === "") return profile.tax_rate;
    const rate = Number(taxRate);
    return Number.isFinite(rate) ? rate : profile.tax_rate;
  }, [taxRate, profile.tax_rate]);

  const totals = useMemo(() => {
    const { subtotal, taxAmount, total } = invoiceTotals(filledLineItems, resolvedTaxRate);
    return { subtotal, taxAmount, total, rate: resolvedTaxRate };
  }, [filledLineItems, resolvedTaxRate]);

  const selectedClient = clients.find((c) => c.id === clientId);

  const persistForm = useCallback(async (): Promise<boolean> => {
    if (filledLineItems.length === 0) {
      toast.error("At least one line item is required");
      return false;
    }
    if (dueDate && dueDate < issueDate) {
      toast.error("Due date cannot be before issue date");
      return false;
    }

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
          if (!Number.isFinite(rate)) return null;
          return rate === profile.tax_rate ? null : rate;
        })(),
        line_items: filledLineItems,
        status: initial ? status : undefined,
      });
      setSavedSnapshot(invoiceFormSnapshot(formState));
      toast.success(initial ? "Document saved" : `${documentType} created`);
      if (initial) setPdfVersion((v) => v + 1);
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
      return false;
    }
  }, [
    filledLineItems,
    dueDate,
    issueDate,
    onSubmit,
    clientId,
    documentType,
    notes,
    taxRate,
    profile.tax_rate,
    initial,
    status,
    formState,
  ]);

  const unsavedGuard = useMemo(
    () => (isDirty ? { isDirty: true, save: persistForm } : null),
    [isDirty, persistForm],
  );

  useUnsavedChanges(unsavedGuard);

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
    if (saving) return;
    setSaving(true);
    try {
      await persistForm();
    } finally {
      setSaving(false);
    }
  }

  if (!clients.length) {
    return (
      <Paper className="p-12 text-center">
        <p className="text-ink-muted">Add a client before creating a {documentType}.</p>
        <GuardedLink href="/clients" className="mt-4 inline-block">
          <Button>Add client</Button>
        </GuardedLink>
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
    lineItems: filledLineItems,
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
            {isDirty && (
              <p className="text-sm text-ink-muted">Unsaved changes</p>
            )}
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <Select
              label="Client"
              value={String(clientId)}
              onChange={(e) => setClientId(Number(e.target.value))}
              required
            >
              {clients.map((client) => (
                <option key={client.id} value={client.id}>
                  {client.name}
                </option>
              ))}
            </Select>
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
              <Select
                label="Status"
                value={status}
                onChange={(e) => setStatus(e.target.value as DocumentStatus)}
              >
                <option value="draft">Draft</option>
                <option value="sent">Sent</option>
                <option value="paid">Paid</option>
              </Select>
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

            <div className="space-y-1">
              {lineItems.map((item, index) => (
                <div
                  key={index}
                  className="grid grid-cols-12 items-center gap-2 py-3"
                >
                  <input
                    placeholder="Description"
                    value={item.description}
                    onChange={(e) => updateLine(index, "description", e.target.value)}
                    className="col-span-6 bg-transparent px-1 py-1.5 placeholder:text-ink-faint focus:outline-none"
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
                    className="col-span-1 rounded-[var(--radius-sm)] px-1 py-2 text-ink-muted hover:bg-surface hover:text-red-600 disabled:opacity-30"
                    disabled={lineItems.length === 1}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-8">
            <Textarea
              label="Notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              placeholder="Payment terms, bank details..."
            />
          </div>

          <div className="mt-8 flex items-center justify-between border-t border-border-subtle pt-6">
            <Button type="submit" disabled={saving || (initial ? !isDirty : false)}>
              {saving ? "Saving…" : initial ? "Save" : `Create ${documentType}`}
            </Button>
          </div>
        </Paper>
      </form>

      <DocumentPreview
        data={previewData}
        invoiceId={initial?.id}
        pdfVersion={pdfVersion}
        showPdf={!!initial && !isDirty}
      />
    </div>
  );
}