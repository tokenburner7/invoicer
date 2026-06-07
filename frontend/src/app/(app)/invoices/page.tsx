"use client";

import { GuardedLink } from "@/components/GuardedLink";
import { ApiError } from "@/lib/api";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { CreateDocumentButton } from "@/components/CreateDocumentButton";
import { EmptyState } from "@/components/EmptyState";
import { GroupedList, GroupedListItem } from "@/components/GroupedList";
import { Money } from "@/components/Money";
import { OnboardingBanner, useOnboardingVisible } from "@/components/OnboardingBanner";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import type { BusinessProfile, Client, InvoiceSummary } from "@/lib/types";

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceSummary[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const onboardingVisible = useOnboardingVisible(profile, clients);

  useEffect(() => {
    Promise.all([api.listInvoices(), api.listClients(), api.getProfile()])
      .then(([invoiceList, clientList, profileData]) => {
        setInvoices(invoiceList);
        setClients(clientList);
        setProfile(profileData);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) return;
        const message = err instanceof Error ? err.message : "Failed to load invoices";
        setError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <PageHeader
        title="Invoices & quotes"
        subtitle="Create, edit, and download PDFs."
        action={
          <div className="flex items-center gap-3">
            <CreateDocumentButton type="quote" variant="ghost" />
            <CreateDocumentButton type="invoice" />
          </div>
        }
      />

      {profile && <OnboardingBanner profile={profile} clients={clients} />}

      {error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : invoices.length === 0 ? (
        <EmptyState
          message="No invoices or quotes yet."
          action={onboardingVisible ? undefined : <CreateDocumentButton type="invoice" />}
        />
      ) : (
        <GroupedList>
          {invoices.map((invoice) => (
            <GroupedListItem key={invoice.id} className="hover:bg-surface/60 transition-colors">
              <GuardedLink
                href={`/invoices/${invoice.id}`}
                className="flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <p className="font-mono font-semibold tabular-nums tracking-tight">
                    {invoice.number}
                  </p>
                  <p className="truncate text-sm text-ink-muted">{invoice.client_name}</p>
                </div>
                <div className="flex shrink-0 items-center gap-4">
                  <Badge status={invoice.status} />
                  <Money amount={invoice.total} currency={invoice.currency} className="font-medium" />
                </div>
              </GuardedLink>
            </GroupedListItem>
          ))}
        </GroupedList>
      )}
    </div>
  );
}