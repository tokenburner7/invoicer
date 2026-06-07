"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import type { BusinessProfile } from "@/lib/types";

export default function SettingsPage() {
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.getProfile(), api.me()])
      .then(([profileData, user]) => {
        setProfile(profileData);
        setEmail(user.email);
      })
      .catch((err) => {
        const message = err instanceof Error ? err.message : "Failed to load settings";
        setError(message);
        toast.error(message);
      })
      .finally(() => setLoading(false));
  }, []);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      const updated = await api.updateProfile(profile);
      setProfile(updated);
      toast.success("Settings saved");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  }

  if (error) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-10">
        <p className="text-sm text-red-600">{error}</p>
      </div>
    );
  }

  if (loading || !profile) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-6 py-10">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl px-6 py-10">
      <PageHeader title="Settings" subtitle="Details shown on your PDFs." />

      <Card>
        <form onSubmit={handleSubmit} className="space-y-5">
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

          <label className="block text-sm">
            <span className="mb-1.5 block font-medium text-ink">Address</span>
            <textarea
              value={profile.address}
              onChange={(e) => setProfile({ ...profile, address: e.target.value })}
              rows={3}
              className="w-full rounded-[var(--radius-sm)] border border-border bg-paper px-3 py-2"
            />
          </label>

          <div className="grid gap-4 md:grid-cols-3">
            <Input
              label="Default tax (%)"
              type="number"
              min="0"
              step="0.1"
              value={profile.tax_rate}
              onChange={(e) => setProfile({ ...profile, tax_rate: Number(e.target.value) })}
            />
            <Input
              label="Currency"
              value={profile.currency}
              onChange={(e) => setProfile({ ...profile, currency: e.target.value.toUpperCase() })}
              maxLength={3}
            />
            <Input
              label="Invoice prefix"
              value={profile.invoice_prefix}
              onChange={(e) => setProfile({ ...profile, invoice_prefix: e.target.value })}
            />
          </div>

          <Input
            label="Quote prefix"
            value={profile.quote_prefix}
            onChange={(e) => setProfile({ ...profile, quote_prefix: e.target.value })}
          />

          <label className="block text-sm">
            <span className="mb-1.5 block font-medium text-ink">Payment instructions</span>
            <textarea
              value={profile.payment_instructions}
              onChange={(e) => setProfile({ ...profile, payment_instructions: e.target.value })}
              rows={3}
              placeholder="Bank name, account number, payment link…"
              className="w-full rounded-[var(--radius-sm)] border border-border bg-paper px-3 py-2 placeholder:text-ink-faint"
            />
            <span className="mt-1 block text-xs text-ink-faint">Shown on PDFs below totals.</span>
          </label>

          <Button type="submit" disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </Button>
        </form>
      </Card>
    </div>
  );
}