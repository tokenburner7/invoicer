"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import type { BusinessProfile, Client } from "@/lib/types";

const listeners = new Set<() => void>();

function storageKey(profileId: number) {
  return `invoicer_onboarding_dismissed_${profileId}`;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function notify() {
  listeners.forEach((listener) => listener());
}

function useDismissed(profileId: number) {
  return useSyncExternalStore(
    subscribe,
    () => {
      if (typeof window === "undefined" || !profileId) return false;
      return localStorage.getItem(storageKey(profileId)) === "1";
    },
    () => false,
  );
}

export function OnboardingBanner({
  profile,
  clients,
}: {
  profile: BusinessProfile;
  clients: Client[];
}) {
  const dismissed = useDismissed(profile.id);

  const needsBusiness = profile.business_name === "My Business" || !profile.email;
  const needsClient = clients.length === 0;

  if (dismissed || (!needsBusiness && !needsClient)) return null;

  function dismiss() {
    localStorage.setItem(storageKey(profile.id), "1");
    notify();
  }

  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-sm text-ink-muted">
      <p>
        {needsBusiness && (
          <>
            <Link href="/settings" className="font-medium text-ink hover:underline">
              Set up your business
            </Link>
            {needsClient ? " → " : ""}
          </>
        )}
        {needsClient && (
          <>
            <Link href="/clients" className="font-medium text-ink hover:underline">
              Add a client
            </Link>
            {" → "}
          </>
        )}
        <Link href="/invoices/new" className="font-medium text-ink hover:underline">
          Create your first invoice
        </Link>
      </p>
      <button
        type="button"
        onClick={dismiss}
        className="shrink-0 text-ink-faint hover:text-ink"
        aria-label="Dismiss getting started tip"
      >
        Dismiss
      </button>
    </div>
  );
}

export function useOnboardingVisible(profile: BusinessProfile | null, clients: Client[]) {
  const dismissed = useDismissed(profile?.id ?? 0);

  if (!profile || dismissed) return false;
  const needsBusiness = profile.business_name === "My Business" || !profile.email;
  const needsClient = clients.length === 0;
  return needsBusiness || needsClient;
}