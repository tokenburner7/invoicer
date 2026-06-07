import { clearToken } from "./auth";
import type {
  AuthResponse,
  BusinessProfile,
  Client,
  Invoice,
  InvoiceCreatePayload,
  InvoiceSummary,
} from "./types";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type RequestOptions = { redirectOn401?: boolean };

let redirectingToLogin = false;

function parseDetail(detail: unknown): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((entry) => {
        if (entry && typeof entry === "object" && "msg" in entry) {
          return String((entry as { msg: string }).msg);
        }
        return "Invalid input";
      })
      .join(". ");
  }
  return "Request failed";
}

function redirectToLogin() {
  if (typeof window === "undefined") return;
  const next = encodeURIComponent(window.location.pathname + window.location.search);
  window.location.href = `/login?next=${next}`;
}

async function handleUnauthorized() {
  if (redirectingToLogin) return;
  redirectingToLogin = true;
  try {
    await clearToken();
  } finally {
    redirectToLogin();
  }
}

async function request<T>(
  path: string,
  init?: RequestInit,
  options: RequestOptions = {},
): Promise<T> {
  const { redirectOn401 = true } = options;
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(path, {
    ...init,
    headers,
    credentials: "include",
  });

  if (response.status === 401) {
    if (redirectOn401) {
      await handleUnauthorized();
    }
    throw new ApiError("Session expired", 401);
  }

  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: response.statusText }));
    throw new ApiError(parseDetail(error.detail), response.status);
  }

  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export const api = {
  register: (email: string, password: string) =>
    request<{ user: AuthResponse["user"] }>(
      "/api/auth/register",
      { method: "POST", body: JSON.stringify({ email, password }) },
      { redirectOn401: false },
    ),
  login: (email: string, password: string) =>
    request<{ user: AuthResponse["user"] }>(
      "/api/auth/login",
      { method: "POST", body: JSON.stringify({ email, password }) },
      { redirectOn401: false },
    ),
  logout: () => request<{ ok: boolean }>("/api/auth/logout", { method: "POST" }),
  forgotPassword: (email: string) =>
    request<{ message: string }>(
      "/api/auth/forgot-password",
      { method: "POST", body: JSON.stringify({ email }) },
      { redirectOn401: false },
    ),
  resetPassword: (token: string, password: string) =>
    request<{ message: string }>(
      "/api/auth/reset-password",
      { method: "POST", body: JSON.stringify({ token, password }) },
      { redirectOn401: false },
    ),
  me: () => request<{ id: number; email: string }>("/api/auth/me"),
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
  duplicateInvoice: (id: number) =>
    request<Invoice>(`/api/invoices/${id}/duplicate`, { method: "POST" }),
  sendInvoice: (id: number, data?: { to_email?: string; subject?: string; message?: string }) =>
    request<{ message: string }>(`/api/invoices/${id}/send`, {
      method: "POST",
      body: JSON.stringify(data ?? {}),
    }),
  getPdfBlob: async (id: number, inline = false): Promise<Blob> => {
    const response = await fetch(
      `/api/invoices/${id}/pdf${inline ? "?inline=true" : ""}`,
      { credentials: "include" },
    );
    if (response.status === 401) {
      await handleUnauthorized();
      throw new ApiError("Session expired", 401);
    }
    if (!response.ok) {
      const error = await response.json().catch(() => ({ detail: "Failed to load PDF" }));
      throw new ApiError(parseDetail(error.detail), response.status);
    }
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