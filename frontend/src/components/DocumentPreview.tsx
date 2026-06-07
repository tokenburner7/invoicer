"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { centsToDollars, dollarsToCents, formatMoney, lineTotalCents } from "@/lib/money";
import type { BusinessProfile, Client, DocumentType, LineItem } from "@/lib/types";
import { Money } from "./Money";
import { Paper } from "./ui/Card";
import { Skeleton } from "./ui/Skeleton";

interface PreviewData {
  number?: string;
  documentType: DocumentType;
  issueDate: string;
  dueDate?: string;
  status?: string;
  client?: Client;
  lineItems: LineItem[];
  notes?: string;
  taxRate: number;
  subtotal: number;
  taxAmount: number;
  total: number;
  currency: string;
  profile: BusinessProfile;
}

export function DocumentPreview({
  data,
  invoiceId,
  pdfVersion = 0,
  showPdf = true,
}: {
  data: PreviewData;
  invoiceId?: number;
  pdfVersion?: number;
  showPdf?: boolean;
}) {
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [pdfError, setPdfError] = useState(false);
  const [loadingPdf, setLoadingPdf] = useState(false);

  useEffect(() => {
    if (!invoiceId || !showPdf) return;

    let cancelled = false;
    let objectUrl: string | null = null;

    setLoadingPdf(true);
    setPdfError(false);
    setPdfUrl(null);

    api
      .getPdfBlob(invoiceId, true)
      .then((blob) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setPdfUrl(objectUrl);
      })
      .catch(() => {
        if (!cancelled) setPdfError(true);
      })
      .finally(() => {
        if (!cancelled) setLoadingPdf(false);
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [invoiceId, pdfVersion, showPdf]);

  if (invoiceId && showPdf && pdfUrl) {
    return (
      <div className="sticky top-6">
        <p className="mb-3 text-xs font-medium uppercase tracking-wider text-ink-faint">
          PDF preview
        </p>
        <iframe
          src={pdfUrl}
          title="Invoice PDF preview"
          className="h-[720px] w-full rounded-[var(--radius)] border border-border-subtle bg-paper"
        />
      </div>
    );
  }

  if (invoiceId && showPdf && loadingPdf) {
    return (
      <div className="sticky top-6 space-y-3">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="h-[720px] w-full" />
      </div>
    );
  }

  if (invoiceId && showPdf && pdfError) {
    return (
      <div className="sticky top-6 rounded-[var(--radius-sm)] border border-border-subtle bg-paper px-4 py-8 text-center text-sm text-ink-muted">
        PDF preview unavailable. Save the document or download the PDF.
      </div>
    );
  }

  const label = data.documentType === "invoice" ? "Invoice" : "Quote";
  const client = data.client;

  return (
    <div className="sticky top-6">
      <p className="mb-3 text-xs font-medium uppercase tracking-wider text-ink-faint">
        {invoiceId && (pdfError || !showPdf) ? "Live preview" : "Preview"}
      </p>
      <Paper className="p-8 text-[13px] leading-relaxed text-ink">
        <div className="flex justify-between border-b border-border-subtle pb-5">
          <div>
            <p className="text-base font-semibold">{data.profile.business_name}</p>
            {data.profile.email && (
              <p className="mt-1 text-ink-muted">{data.profile.email}</p>
            )}
            {data.profile.address && (
              <p className="mt-1 whitespace-pre-line text-ink-muted">{data.profile.address}</p>
            )}
          </div>
          <div className="text-right">
            <p className="text-lg font-semibold">{label}</p>
            <p className="mt-1 font-mono text-sm tabular-nums">
              {data.number ?? "—"}
            </p>
            <p className="mt-2 text-ink-muted">Issued {data.issueDate}</p>
            {data.dueDate && <p className="text-ink-muted">Due {data.dueDate}</p>}
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-6">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-faint">
              Bill to
            </p>
            <p className="mt-2 font-medium">{client?.name ?? "—"}</p>
            {client?.email && <p className="text-ink-muted">{client.email}</p>}
          </div>
          {data.status && (
            <div>
              <p className="text-[11px] font-medium uppercase tracking-wider text-ink-faint">
                Status
              </p>
              <p className="mt-2 capitalize">{data.status}</p>
            </div>
          )}
        </div>

        <table className="mt-8 w-full">
          <thead>
            <tr className="border-b border-border-subtle text-left text-[11px] uppercase tracking-wider text-ink-faint">
              <th className="pb-2 font-medium">Description</th>
              <th className="pb-2 text-right font-medium">Qty</th>
              <th className="pb-2 text-right font-medium">Rate</th>
              <th className="pb-2 text-right font-medium">Amount</th>
            </tr>
          </thead>
          <tbody>
            {data.lineItems
              .filter((item) => item.description.trim())
              .map((item, i) => (
                <tr key={i} className="border-b border-border-subtle/60">
                  <td className="py-2.5">{item.description}</td>
                  <td className="py-2.5 text-right tabular-nums">{item.quantity}</td>
                  <td className="py-2.5 text-right tabular-nums">
                    {formatMoney(item.unit_price, data.currency)}
                  </td>
                  <td className="py-2.5 text-right tabular-nums">
                    {formatMoney(
                      centsToDollars(lineTotalCents(item.quantity, dollarsToCents(item.unit_price))),
                      data.currency,
                    )}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>

        <div className="mt-6 ml-auto w-48 space-y-1 text-right text-sm">
          <div className="flex justify-between text-ink-muted">
            <span>Subtotal</span>
            <Money amount={data.subtotal} currency={data.currency} />
          </div>
          {data.taxRate > 0 && (
            <div className="flex justify-between text-ink-muted">
              <span>Tax ({data.taxRate}%)</span>
              <Money amount={data.taxAmount} currency={data.currency} />
            </div>
          )}
          <div className="flex justify-between border-t border-border-subtle pt-2 font-semibold">
            <span>Total</span>
            <Money amount={data.total} currency={data.currency} emphasis />
          </div>
        </div>

        {data.notes && (
          <div className="mt-8 border-t border-border-subtle pt-4">
            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-faint">Notes</p>
            <p className="mt-2 whitespace-pre-line text-ink-muted">{data.notes}</p>
          </div>
        )}
      </Paper>
    </div>
  );
}