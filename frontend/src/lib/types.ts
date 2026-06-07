export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: { id: number; email: string; plan: Plan };
}

export type DocumentType = "invoice" | "quote";
export type DocumentStatus = "draft" | "sent" | "paid";
export type Plan = "free" | "pro";

export interface LineItem {
  id?: number;
  description: string;
  quantity: number;
  unit_price: number;
  sort_order?: number;
}

export interface Client {
  id: number;
  name: string;
  email: string;
  address: string;
  notes: string;
  created_at: string;
}

export interface BusinessProfile {
  id: number;
  business_name: string;
  email: string;
  phone: string;
  address: string;
  tax_rate: number;
  currency: string;
  payment_instructions: string;
  invoice_prefix: string;
  quote_prefix: string;
  next_invoice_number: number;
  next_quote_number: number;
}

export interface InvoiceSummary {
  id: number;
  number: string;
  document_type: DocumentType;
  status: DocumentStatus;
  issue_date: string;
  due_date: string | null;
  client_name: string;
  total: number;
  currency: string;
  created_at: string;
}

export interface Invoice extends Omit<InvoiceSummary, "client_name"> {
  notes: string;
  tax_rate: number;
  subtotal: number;
  tax_amount: number;
  client: Client;
  line_items: LineItem[];
}

export interface Usage {
  unlimited: boolean;
}

export interface InvoiceCreatePayload {
  client_id: number;
  document_type: DocumentType;
  issue_date: string;
  due_date?: string | null;
  notes?: string;
  tax_rate?: number | null;
  line_items: LineItem[];
}