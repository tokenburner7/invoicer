"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Paper } from "@/components/ui/Card";
import { Skeleton } from "@/components/ui/Skeleton";
import { api } from "@/lib/api";
import { safeAppPath } from "@/lib/redirect";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      await api.login(email, password);
      toast.success("Welcome back");
      router.push(safeAppPath(searchParams.get("next")));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Sign in failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Paper className="mx-auto mt-16 max-w-md p-8">
      <h1 className="text-2xl font-semibold tracking-tight">Sign in</h1>
      <p className="mt-1 text-sm text-ink-muted">Continue to your invoices.</p>
      <form onSubmit={handleSubmit} className="mt-8 space-y-4">
        <Input
          label="Email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
        <Input
          label="Password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          autoComplete="current-password"
        />
        <p className="text-right text-sm">
          <Link href="/forgot-password" className="text-ink-muted hover:text-ink hover:underline">
            Forgot password?
          </Link>
        </p>
        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-ink-muted">
        No account?{" "}
        <Link href="/signup" className="font-medium text-ink hover:underline">
          Create one
        </Link>
      </p>
    </Paper>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-screen bg-surface px-6 pb-16">
      <Link href="/" className="inline-block pt-6 text-sm font-semibold text-ink">
        invoicer
      </Link>
      <Suspense fallback={<Skeleton className="mx-auto mt-16 h-80 max-w-md" />}>
        <LoginForm />
      </Suspense>
    </div>
  );
}