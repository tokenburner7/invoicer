"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { InvoiceForm } from "@/components/InvoiceForm";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import type { BusinessProfile, Client, Invoice } from "@/lib/types";

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const invoiceId = Number(params.id);
  const invalidId = !Number.isInteger(invoiceId) || invoiceId <= 0;

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [duplicating, setDuplicating] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [showSend, setShowSend] = useState(false);
  const [sendEmail, setSendEmail] = useState("");
  const [sendMessage, setSendMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (invalidId) {
      setError("Invalid document ID");
      setLoading(false);
      return;
    }

    Promise.all([api.getInvoice(invoiceId), api.listClients(), api.getProfile()])
      .then(([invoiceData, clientList, profileData]) => {
        setInvoice(invoiceData);
        setClients(clientList);
        setProfile(profileData);
        setSendEmail(invoiceData.client.email ?? "");
      })
      .catch((err) => {
        const message = err instanceof Error ? err.message : "Failed to load document";
        setError(message);
        toast.error(message);
        setInvoice(null);
      })
      .finally(() => setLoading(false));
  }, [invoiceId, invalidId]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-6 py-10">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!invoice || !profile) {
    return (
      <div className="mx-auto max-w-6xl px-6 py-10 text-center">
        <p className="text-ink-muted">{error || "Document not found."}</p>
        <Link href="/invoices" className="mt-4 inline-block text-sm text-ink hover:underline">
          Back to invoices
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/invoices" className="text-sm text-ink-muted hover:text-ink">
            ← Invoices
          </Link>
          <h1 className="mt-2 font-mono text-2xl tabular-nums tracking-tight">
            {invoice.number}
          </h1>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            disabled={duplicating}
            onClick={async () => {
              setDuplicating(true);
              try {
                const copy = await api.duplicateInvoice(invoice.id);
                toast.success("Document duplicated");
                router.push(`/invoices/${copy.id}`);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "Failed to duplicate");
              } finally {
                setDuplicating(false);
              }
            }}
          >
            {duplicating ? "Duplicating…" : "Duplicate"}
          </Button>
          <Button variant="secondary" onClick={() => setShowSend(true)}>
            Send email
          </Button>
          <Button
            variant="secondary"
            disabled={downloading}
            onClick={async () => {
              setDownloading(true);
              try {
                await api.downloadPdf(invoice.id, `${invoice.number}.pdf`);
                toast.success("PDF downloaded");
              } catch {
                toast.error("Failed to download PDF");
              } finally {
                setDownloading(false);
              }
            }}
          >
            {downloading ? "Preparing…" : "Download PDF"}
          </Button>
          <Button variant="secondary" onClick={() => setShowDelete(true)}>
            Delete
          </Button>
        </div>
      </div>

      <InvoiceForm
        clients={clients}
        profile={profile}
        documentType={invoice.document_type}
        initial={invoice}
        onSubmit={async (payload) => {
          const updated = await api.updateInvoice(invoice.id, payload);
          setInvoice(updated);
          setSendEmail(updated.client.email ?? sendEmail);
        }}
      />

      <Dialog
        open={showDelete}
        title={`Delete ${invoice.number}?`}
        description="This cannot be undone."
        confirmLabel={deleting ? "Deleting…" : "Delete"}
        variant="danger"
        onConfirm={async () => {
          setDeleting(true);
          try {
            await api.deleteInvoice(invoice.id);
            toast.success("Document deleted");
            router.push("/invoices");
          } catch (err) {
            toast.error(err instanceof Error ? err.message : "Failed to delete");
            setDeleting(false);
            setShowDelete(false);
          }
        }}
        onCancel={() => setShowDelete(false)}
        confirmDisabled={deleting}
      />

      {showSend && (
        <dialog
          open
          className="fixed inset-0 z-50 m-auto w-full max-w-md rounded-[var(--radius)] border border-border-subtle bg-paper p-6 shadow-xl backdrop:bg-black/20"
          onClose={() => setShowSend(false)}
        >
          <h2 className="text-lg font-semibold tracking-tight text-ink">Send by email</h2>
          <p className="mt-2 text-sm text-ink-muted">
            Requires SMTP in your server environment. Attaches the PDF and marks drafts as sent.
          </p>
          <form
            className="mt-6 space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              setSending(true);
              try {
                const result = await api.sendInvoice(invoice.id, {
                  to_email: sendEmail || undefined,
                  message: sendMessage || undefined,
                });
                toast.success(result.message);
                if (invoice.status === "draft") {
                  setInvoice({ ...invoice, status: "sent" });
                }
                setShowSend(false);
              } catch (err) {
                toast.error(err instanceof Error ? err.message : "Failed to send");
              } finally {
                setSending(false);
              }
            }}
          >
            <Input
              label="Recipient email"
              type="email"
              value={sendEmail}
              onChange={(e) => setSendEmail(e.target.value)}
              required
              placeholder="client@example.com"
            />
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-ink">Message (optional)</span>
              <textarea
                value={sendMessage}
                onChange={(e) => setSendMessage(e.target.value)}
                rows={4}
                className="w-full rounded-[var(--radius-sm)] border border-border bg-paper px-3 py-2 placeholder:text-ink-faint"
                placeholder="Add a note for your client…"
              />
            </label>
            <div className="flex justify-end gap-3 pt-2">
              <Button type="button" variant="secondary" onClick={() => setShowSend(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={sending}>
                {sending ? "Sending…" : "Send"}
              </Button>
            </div>
          </form>
        </dialog>
      )}
    </div>
  );
}