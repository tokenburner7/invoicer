import Link from "next/link";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-surface">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
        <Link href="/" className="text-[15px] font-semibold tracking-tight text-ink">
          invoicer
        </Link>
        <Link href="/login" className="text-sm text-ink-muted hover:text-ink">
          Sign in
        </Link>
      </header>

      <main className="mx-auto max-w-3xl px-6 py-16">
        <div className="text-center">
          <h1 className="text-[32px] font-semibold tracking-tight text-ink">Free & open source</h1>
          <p className="mt-2 text-ink-muted">
            Self-host on your machine or server. No subscriptions, no limits.
          </p>
        </div>

        <Card className="mt-12">
          <p className="text-sm font-medium text-ink-muted">Invoicer</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight">$0</p>
          <p className="mt-1 text-sm text-ink-muted">MIT licensed. Run it yourself.</p>
          <ul className="mt-6 space-y-2 text-sm text-ink">
            <li>· Unlimited invoices & quotes</li>
            <li>· PDF export</li>
            <li>· Client management</li>
            <li>· Your data stays on your infrastructure</li>
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button href="/signup">Get started</Button>
            <Button href="https://github.com" variant="secondary">
              View on GitHub
            </Button>
          </div>
        </Card>

        <p className="mt-8 text-center text-sm text-ink-muted">
          Hosted plans may come later. v0.1 is self-hosted only.
        </p>
      </main>
    </div>
  );
}