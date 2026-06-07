"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import type { BusinessProfile, Client } from "@/lib/types";

const STORAGE_KEY = "invoicer_onboarding_dismissed";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getDismissedSnapshot() {
  if (typeof window === "undefined") return false;
  return localStorage.getItem(STORAGE_KEY) === "1";
}

function notify() {
  listeners.forEach((listener) => listener());
}

function useDismissed() {
  return useSyncExternalStore(subscribe, getDismissedSnapshot, () => false);
}

export function OnboardingBanner({
  profile,
  clients,
}: {
  profile: BusinessProfile;
  clients: Client[];
}) {
  const dismissed = useDismissed();

  const needsBusiness = profile.business_name === "My Business" || !profile.email;
  const needsClient = clients.length === 0;

  if (dismissed || (!needsBusiness && !needsClient)) return null;

  function dismiss() {
    localStorage.setItem(STORAGE_KEY, "1");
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
  const dismissed = useDismissed();

  if (!profile || dismissed) return false;
  const needsBusiness = profile.business_name === "My Business" || !profile.email;
  const needsClient = clients.length === 0;
  return needsBusiness || needsClient;
}