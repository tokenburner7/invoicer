"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { FirstRunChecklist } from "@/components/FirstRunChecklist";
import { InvoiceForm } from "@/components/InvoiceForm";
import { PageHeader } from "@/components/PageHeader";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import type { BusinessProfile, Client, DocumentType } from "@/lib/types";

function NewInvoiceContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const documentType = (searchParams.get("type") === "quote" ? "quote" : "invoice") as DocumentType;

  const [clients, setClients] = useState<Client[]>([]);
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.listClients(), api.getProfile()])
      .then(([clientList, profileData]) => {
        setClients(clientList);
        setProfile(profileData);
      })
      .catch((err) => {
        const message = err instanceof Error ? err.message : "Failed to load form";
        setError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  }, []);

  if (error) {
    return <p className="text-sm text-red-600">{error}</p>;
  }

  if (loading || !profile) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  return (
    <>
      <PageHeader title={`New ${documentType}`} />
      <FirstRunChecklist profile={profile} clients={clients} />
      <InvoiceForm
        clients={clients}
        profile={profile}
        documentType={documentType}
        onSubmit={async (payload) => {
          const invoice = await api.createInvoice(payload);
          router.push(`/invoices/${invoice.id}`);
        }}
      />
    </>
  );
}

export default function NewInvoicePage() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <Suspense fallback={<Skeleton className="h-96 w-full" />}>
        <NewInvoiceContent />
      </Suspense>
    </div>
  );
}