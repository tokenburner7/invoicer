import Link from "next/link";
import type { BusinessProfile, Client } from "@/lib/types";

export function FirstRunChecklist({
  profile,
  clients,
}: {
  profile: BusinessProfile;
  clients: Client[];
}) {
  const needsBusiness = profile.business_name === "My Business" || !profile.email;
  const needsClient = clients.length === 0;

  if (!needsBusiness && !needsClient) return null;

  return (
    <div className="mb-6 rounded-[var(--radius-sm)] border border-border-subtle bg-paper px-4 py-3 text-sm">
      <p className="font-medium text-ink">Getting started</p>
      <ul className="mt-2 space-y-1 text-ink-muted">
        {needsBusiness && (
          <li>
            · <Link href="/settings" className="text-ink underline-offset-2 hover:underline">Set up your business</Link>{" "}
            (name and email appear on PDFs)
          </li>
        )}
        {needsClient && (
          <li>
            · <Link href="/clients" className="text-ink underline-offset-2 hover:underline">Add a client</Link>{" "}
            before creating a document
          </li>
        )}
        <li>· Create your first invoice or quote</li>
      </ul>
    </div>
  );
}