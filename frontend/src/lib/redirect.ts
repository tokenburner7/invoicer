const ALLOWED_PREFIXES = ["/invoices", "/clients", "/settings"];

export function safeAppPath(path: string | null): string {
  if (!path || !path.startsWith("/") || path.startsWith("//")) {
    return "/invoices";
  }
  if (ALLOWED_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`))) {
    return path;
  }
  return "/invoices";
}