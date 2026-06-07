"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { InvoiceForm } from "@/components/InvoiceForm";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import type { BusinessProfile, Client, Invoice } from "@/lib/types";

export default function InvoiceDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const invoiceId = Number(params.id);

  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [showDelete, setShowDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    Promise.all([api.getInvoice(invoiceId), api.listClients(), api.getProfile()])
      .then(([invoiceData, clientList, profileData]) => {
        setInvoice(invoiceData);
        setClients(clientList);
        setProfile(profileData);
      })
      .catch(() => setInvoice(null))
      .finally(() => setLoading(false));
  }, [invoiceId]);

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
        <p className="text-ink-muted">Document not found.</p>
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
        }}
      />

      <Dialog
        open={showDelete}
        title={`Delete ${invoice.number}?`}
        description="This cannot be undone."
        confirmLabel={deleting ? "Deleting…" : "Delete"}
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
      />
    </div>
  );
}