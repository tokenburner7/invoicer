"use client";

import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Paper } from "@/components/ui/Card";
import { api } from "@/lib/api";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.forgotPassword(email);
      setSent(true);
      toast.success("Check your email for a reset link");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Request failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-surface px-6 pb-16">
      <Link href="/" className="inline-block pt-6 text-sm font-semibold text-ink">
        invoicer
      </Link>
      <Paper className="mx-auto mt-16 max-w-md p-8">
        <h1 className="text-2xl font-semibold tracking-tight">Reset password</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Enter your account email. If SMTP is configured, we will send a reset link.
        </p>
        {sent ? (
          <p className="mt-8 text-sm text-ink-muted">
            If an account exists for that address, a reset link has been sent. Check your inbox
            and spam folder.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
            />
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Sending…" : "Send reset link"}
            </Button>
          </form>
        )}
        <p className="mt-6 text-center text-sm text-ink-muted">
          <Link href="/login" className="font-medium text-ink hover:underline">
            Back to sign in
          </Link>
        </p>
      </Paper>
    </div>
  );
}