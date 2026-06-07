"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { useBeforeUnload } from "@/hooks/useBeforeUnload";
import { clearToken } from "@/lib/auth";

type PendingLeave =
  | { type: "route"; href: string }
  | { type: "signout" };

type UnsavedGuard = {
  isDirty: boolean;
  save: () => Promise<boolean>;
};

type UnsavedChangesContextValue = {
  register: (guard: UnsavedGuard | null) => void;
  requestNavigation: (href: string) => boolean;
  requestSignOut: () => boolean;
};

const UnsavedChangesContext = createContext<UnsavedChangesContextValue | null>(null);

export function useUnsavedChangesNavigation() {
  const context = useContext(UnsavedChangesContext);
  if (!context) {
    throw new Error("useUnsavedChangesNavigation must be used within UnsavedChangesProvider");
  }
  return context;
}

export function useUnsavedChanges(guard: UnsavedGuard | null) {
  const { register } = useUnsavedChangesRegistration();
  const isDirty = guard?.isDirty ?? false;

  useBeforeUnload(isDirty);

  useEffect(() => {
    register(isDirty ? guard : null);
    return () => register(null);
  }, [register, isDirty, guard]);
}

function useUnsavedChangesRegistration() {
  const context = useContext(UnsavedChangesContext);
  if (!context) {
    throw new Error("useUnsavedChanges must be used within UnsavedChangesProvider");
  }
  return context;
}

export function UnsavedChangesProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [guard, setGuard] = useState<UnsavedGuard | null>(null);
  const [pendingLeave, setPendingLeave] = useState<PendingLeave | null>(null);
  const [saving, setSaving] = useState(false);

  const register = useCallback((next: UnsavedGuard | null) => {
    setGuard(next);
  }, []);

  const requestNavigation = useCallback(
    (href: string) => {
      if (!guard?.isDirty) return true;
      setPendingLeave({ type: "route", href });
      return false;
    },
    [guard?.isDirty],
  );

  const requestSignOut = useCallback(() => {
    if (!guard?.isDirty) return true;
    setPendingLeave({ type: "signout" });
    return false;
  }, [guard?.isDirty]);

  async function completeLeave(leave: PendingLeave) {
    if (leave.type === "signout") {
      await clearToken();
      router.push("/login");
      return;
    }
    router.push(leave.href);
  }

  async function handleSave() {
    if (!guard || !pendingLeave) return;
    setSaving(true);
    try {
      const ok = await guard.save();
      if (ok) {
        const leave = pendingLeave;
        setPendingLeave(null);
        await completeLeave(leave);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleDiscard() {
    if (!pendingLeave) return;
    const leave = pendingLeave;
    setPendingLeave(null);
    await completeLeave(leave);
  }

  const value = useMemo(
    () => ({ register, requestNavigation, requestSignOut }),
    [register, requestNavigation, requestSignOut],
  );

  return (
    <UnsavedChangesContext.Provider value={value}>
      {children}
      {pendingLeave && (
        <dialog
          open
          className="fixed inset-0 z-50 m-auto w-full max-w-md rounded-[var(--radius)] border border-border-subtle bg-paper p-6 shadow-xl backdrop:bg-black/20"
        >
          <h2 className="text-lg font-semibold tracking-tight text-ink">Unsaved changes</h2>
          <p className="mt-2 text-sm text-ink-muted">
            You have changes that are not saved yet. Save before leaving, or discard them.
          </p>
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setPendingLeave(null)} disabled={saving}>
              Stay on page
            </Button>
            <Button variant="secondary" onClick={handleDiscard} disabled={saving}>
              Discard
            </Button>
            <Button onClick={handleSave} disabled={saving}>
              {saving ? "Saving…" : "Save"}
            </Button>
          </div>
        </dialog>
      )}
    </UnsavedChangesContext.Provider>
  );
}