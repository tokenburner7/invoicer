"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CreateDocumentButton } from "@/components/CreateDocumentButton";
import { EmptyState } from "@/components/EmptyState";
import { Money } from "@/components/Money";
import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import type { InvoiceSummary } from "@/lib/types";

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<InvoiceSummary[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .listInvoices()
      .then(setInvoices)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-6 py-10">
      <PageHeader
        title="Invoices & quotes"
        subtitle="Create, edit, and download PDFs."
        action={
          <div className="flex gap-3">
            <CreateDocumentButton type="quote" />
            <CreateDocumentButton type="invoice" />
          </div>
        }
      />

      <Card padding={false}>
        {loading ? (
          <div className="space-y-4 px-6 py-8">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : invoices.length === 0 ? (
          <EmptyState
            message="No invoices or quotes yet. Add a client first, then create your first document."
            action={
              <div className="flex gap-3">
                <CreateDocumentButton type="quote" />
                <CreateDocumentButton type="invoice" />
              </div>
            }
          />
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border-subtle text-ink-faint">
              <tr>
                <th className="px-6 py-3 font-medium">Number</th>
                <th className="px-6 py-3 font-medium">Client</th>
                <th className="px-6 py-3 font-medium">Type</th>
                <th className="px-6 py-3 font-medium">Status</th>
                <th className="px-6 py-3 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((invoice) => (
                <tr key={invoice.id} className="border-b border-border-subtle last:border-0">
                  <td className="px-6 py-4">
                    <Link
                      href={`/invoices/${invoice.id}`}
                      className="font-mono tabular-nums hover:underline"
                    >
                      {invoice.number}
                    </Link>
                  </td>
                  <td className="px-6 py-4">{invoice.client_name}</td>
                  <td className="px-6 py-4 capitalize">{invoice.document_type}</td>
                  <td className="px-6 py-4">
                    <Badge status={invoice.status} />
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Money amount={invoice.total} currency={invoice.currency} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}