import { clearToken, getToken } from "./auth";
import type {
  AuthResponse,
  BusinessProfile,
  Client,
  Invoice,
  InvoiceCreatePayload,
  InvoiceSummary,
  Usage,
} from "./types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type RequestOptions = { redirectOn401?: boolean };

async function request<T>(
  path: string,
  init?: RequestInit,
  options: RequestOptions = {},
): Promise<T> {
  const { redirectOn401 = true } = options;
  const headers = new Headers(init?.headers);
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_URL}${path}`, { ...init, headers });

  if (response.status === 401) {
    if (redirectOn401) {
      clearToken();
      if (typeof window !== "undefined") window.location.href = "/login";
    }
    const error = await response.json().catch(() => ({ detail: "Not authenticated" }));
    throw new ApiError(
      typeof error.detail === "string" ? error.detail : "Not authenticated",
      401,
    );
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: response.statusText }));
    throw new ApiError(
      typeof error.detail === "string" ? error.detail : "Request failed",
      response.status,
    );
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const api = {
  register: (email: string, password: string) =>
    request<AuthResponse>(
      "/api/auth/register",
      { method: "POST", body: JSON.stringify({ email, password }) },
      { redirectOn401: false },
    ),
  login: (email: string, password: string) =>
    request<AuthResponse>(
      "/api/auth/login",
      { method: "POST", body: JSON.stringify({ email, password }) },
      { redirectOn401: false },
    ),
  me: () => request<{ id: number; email: string; plan: string }>("/api/auth/me"),
  getUsage: () => request<Usage>("/api/usage"),
  getProfile: () => request<BusinessProfile>("/api/profile"),
  updateProfile: (data: Partial<BusinessProfile>) =>
    request<BusinessProfile>("/api/profile", { method: "PUT", body: JSON.stringify(data) }),
  listClients: () => request<Client[]>("/api/clients"),
  createClient: (data: Omit<Client, "id" | "created_at">) =>
    request<Client>("/api/clients", { method: "POST", body: JSON.stringify(data) }),
  updateClient: (id: number, data: Omit<Client, "id" | "created_at">) =>
    request<Client>(`/api/clients/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteClient: (id: number) => request<void>(`/api/clients/${id}`, { method: "DELETE" }),
  listInvoices: () => request<InvoiceSummary[]>("/api/invoices"),
  getInvoice: (id: number) => request<Invoice>(`/api/invoices/${id}`),
  createInvoice: (data: InvoiceCreatePayload) =>
    request<Invoice>("/api/invoices", { method: "POST", body: JSON.stringify(data) }),
  updateInvoice: (id: number, data: Partial<InvoiceCreatePayload> & { status?: string }) =>
    request<Invoice>(`/api/invoices/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteInvoice: (id: number) => request<void>(`/api/invoices/${id}`, { method: "DELETE" }),
  getPdfBlob: async (id: number, inline = false): Promise<Blob> => {
    const token = getToken();
    const response = await fetch(
      `${API_URL}/api/invoices/${id}/pdf${inline ? "?inline=true" : ""}`,
      { headers: token ? { Authorization: `Bearer ${token}` } : {} },
    );
    if (response.status === 401) {
      clearToken();
      if (typeof window !== "undefined") window.location.href = "/login";
      throw new ApiError("Session expired", 401);
    }
    if (!response.ok) throw new ApiError("Failed to load PDF", response.status);
    return response.blob();
  },
  downloadPdf: async (id: number, filename: string) => {
    const blob = await api.getPdfBlob(id);
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    URL.revokeObjectURL(url);
  },
};