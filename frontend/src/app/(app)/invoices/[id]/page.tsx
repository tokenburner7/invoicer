"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { InvoiceForm } from "@/components/InvoiceForm";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Input } from "@/components/ui/Input";
import { Textarea } from "@/components/ui/Textarea";
import { Skeleton } from "@/components/ui/Skeleton";
import { api, ApiError } from "@/lib/api";
import type { BusinessProfile, Client, Invoice } from "@/lib/types";

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const invoiceId = Number(params.id);
  const invalidId = !Number.isInteger(invoiceId) || invoiceId <= 0;

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [loading, setLoading] = useState(!invalidId);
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
    if (invalidId) return;

    Promise.all([api.getInvoice(invoiceId), api.listClients(), api.getProfile()])
      .then(([invoiceData, clientList, profileData]) => {
        setInvoice(invoiceData);
        setClients(clientList);
        setProfile(profileData);
        setSendEmail(invoiceData.client.email ?? "");
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) return;
        const message = err instanceof Error ? err.message : "Failed to load document";
        setError(message);
        toast.error(message);
        setInvoice(null);
      })
      .finally(() => setLoading(false));
  }, [invoiceId, invalidId]);

  if (invalidId) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-10 text-center">
        <p className="text-ink-muted">Invalid document ID</p>
        <Link href="/invoices" className="mt-4 inline-block text-sm text-ink hover:underline">
          Back to invoices
        </Link>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-6 py-10">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  if (!invoice || !profile) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-10 text-center">
        <p className="text-ink-muted">{error || "Document not found."}</p>
        <Link href="/invoices" className="mt-4 inline-block text-sm text-ink hover:underline">
          Back to invoices
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <PageHeader
        back={{ href: "/invoices", label: "Invoices" }}
        monoTitle={invoice.number}
        subtitle={invoice.document_type.charAt(0).toUpperCase() + invoice.document_type.slice(1)}
        toolbar={
          <>
            <Button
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
            <Button variant="secondary" onClick={() => setShowSend(true)}>
              Send email
            </Button>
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
            <button
              type="button"
              onClick={() => setShowDelete(true)}
              className="text-sm text-red-600 hover:underline"
            >
              Delete
            </button>
          </>
        }
      />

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
          if (deleting) return;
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

      <Dialog
        open={showSend}
        title="Send by email"
        description="Requires SMTP on your server. Attaches the PDF and marks drafts as sent."
        onCancel={() => setShowSend(false)}
      >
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
                setInvoice(await api.getInvoice(invoice.id));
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
          <Textarea
            label="Message (optional)"
            value={sendMessage}
            onChange={(e) => setSendMessage(e.target.value)}
            rows={4}
            placeholder="Add a note for your client…"
          />
          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="secondary" onClick={() => setShowSend(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={sending}>
              {sending ? "Sending…" : "Send"}
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}