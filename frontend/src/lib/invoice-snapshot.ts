import type { DocumentStatus, DocumentType, LineItem } from "./types";

export type InvoiceFormState = {
  clientId: number;
  documentType: DocumentType;
  issueDate: string;
  dueDate: string;
  notes: string;
  taxRate: string;
  status: DocumentStatus;
  lineItems: LineItem[];
};

export function invoiceFormSnapshot(state: InvoiceFormState): string {
  const items = state.lineItems
    .filter((item) => item.description.trim())
    .map((item) => ({
      description: item.description.trim(),
      quantity: item.quantity,
      unit_price: item.unit_price,
    }));
  return JSON.stringify({
    clientId: state.clientId,
    documentType: state.documentType,
    issueDate: state.issueDate,
    dueDate: state.dueDate,
    notes: state.notes,
    taxRate: state.taxRate,
    status: state.status,
    lineItems: items,
  });
}