export async function clearToken(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
}

export function clearTokenSync(): void {
  void clearToken();
}