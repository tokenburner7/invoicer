"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { Paper } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { Textarea } from "@/components/ui/Textarea";
import { api, ApiError } from "@/lib/api";
import { profileFormSnapshot } from "@/lib/profile-snapshot";
import { useUnsavedChanges } from "@/lib/unsaved-changes";
import type { BusinessProfile } from "@/lib/types";

export default function SettingsPage() {
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [savedSnapshot, setSavedSnapshot] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isDirty = useMemo(
    () => Boolean(profile && profileFormSnapshot(profile) !== savedSnapshot),
    [profile, savedSnapshot],
  );

  const saveProfile = useCallback(async (): Promise<boolean> => {
    if (!profile) return false;
    try {
      const updated = await api.updateProfile(profile);
      setProfile(updated);
      setSavedSnapshot(profileFormSnapshot(updated));
      toast.success("Settings saved");
      return true;
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
      return false;
    }
  }, [profile]);

  const unsavedGuard = useMemo(
    () =>
      isDirty
        ? {
            isDirty: true,
            save: saveProfile,
          }
        : null,
    [isDirty, saveProfile],
  );

  useUnsavedChanges(unsavedGuard);

  useEffect(() => {
    Promise.all([api.getProfile(), api.me()])
      .then(([profileData, user]) => {
        setProfile(profileData);
        setSavedSnapshot(profileFormSnapshot(profileData));
        setEmail(user.email);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.status === 401) return;
        const message = err instanceof Error ? err.message : "Failed to load settings";
        setError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!profile || !isDirty || saving) return;
    setSaving(true);
    try {
      await saveProfile();
    } finally {
      setSaving(false);
    }
  }

  if (error) {
    return (
      <div className="mx-auto max-w-5xl px-6 py-10">
        <p className="text-sm text-red-600">{error}</p>
      </div>
    );
  }

  if (loading || !profile) {
    return (
      <div className="mx-auto max-w-5xl space-y-4 px-6 py-10">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-6 py-10">
      <PageHeader title="Settings" subtitle="Details shown on your PDFs." />

      <Paper className="p-6">
        <form onSubmit={handleSubmit} className="space-y-8">
          <section className="space-y-5">
            <h2 className="text-[11px] font-medium uppercase tracking-wider text-ink-faint">
              Business
            </h2>
            <Input label="Account email" type="email" value={email} disabled hint="Managed by your login." />
            <Input
              label="Business name"
              value={profile.business_name}
              onChange={(e) => setProfile({ ...profile, business_name: e.target.value })}
              required
            />
            <div className="grid gap-4 md:grid-cols-2">
              <Input
                label="Business email"
                type="email"
                value={profile.email}
                onChange={(e) => setProfile({ ...profile, email: e.target.value })}
              />
              <Input
                label="Phone"
                value={profile.phone}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              />
            </div>
            <Textarea
              label="Address"
              value={profile.address}
              onChange={(e) => setProfile({ ...profile, address: e.target.value })}
              rows={3}
            />
          </section>

          <section className="space-y-5 border-t border-border-subtle pt-8">
            <h2 className="text-[11px] font-medium uppercase tracking-wider text-ink-faint">
              Documents
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Default tax (%)"
                type="number"
                min="0"
                step="0.1"
                value={profile.tax_rate}
                onChange={(e) => {
                const raw = e.target.value;
                setProfile({
                  ...profile,
                  tax_rate: raw === "" ? 0 : Number(raw),
                });
              }}
              />
              <Input
                label="Currency"
                value={profile.currency}
                onChange={(e) => setProfile({ ...profile, currency: e.target.value.toUpperCase() })}
                maxLength={3}
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input
                label="Invoice prefix"
                value={profile.invoice_prefix}
                onChange={(e) => setProfile({ ...profile, invoice_prefix: e.target.value })}
              />
              <Input
                label="Quote prefix"
                value={profile.quote_prefix}
                onChange={(e) => setProfile({ ...profile, quote_prefix: e.target.value })}
              />
            </div>
          </section>

          <section className="space-y-5 border-t border-border-subtle pt-8">
            <h2 className="text-[11px] font-medium uppercase tracking-wider text-ink-faint">
              Payments
            </h2>
            <Textarea
              label="Payment instructions"
              value={profile.payment_instructions}
              onChange={(e) => setProfile({ ...profile, payment_instructions: e.target.value })}
              rows={3}
              placeholder="Bank name, account number, payment link…"
              hint="Shown on PDFs below totals."
            />
          </section>

          <div className="flex items-center gap-4">
            <Button type="submit" disabled={saving || !isDirty}>
              {saving ? "Saving…" : "Save"}
            </Button>
            {isDirty && (
              <p className="text-sm text-ink-muted">Unsaved changes</p>
            )}
          </div>
        </form>
      </Paper>
    </div>
  );
}