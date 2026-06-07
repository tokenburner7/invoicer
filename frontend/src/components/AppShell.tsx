"use client";

import { Nav } from "@/components/Nav";
import { UnsavedChangesProvider } from "@/lib/unsaved-changes";

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <UnsavedChangesProvider>
      <Nav />
      <main className="flex-1">{children}</main>
    </UnsavedChangesProvider>
  );
}