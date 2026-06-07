import Link from "next/link";
import { Button } from "@/components/ui/Button";

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-surface">
      <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
        <span className="text-[15px] font-semibold tracking-tight text-ink">invoicer</span>
        <div className="flex items-center gap-4">
          <Link href="/pricing" className="text-sm text-ink-muted hover:text-ink">
            Open source
          </Link>
          <Link href="/login" className="text-sm text-ink-muted hover:text-ink">
            Sign in
          </Link>
          <Button href="/signup" size="sm">
            Get started
          </Button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-6 pb-24 pt-16 text-center">
        <h1 className="text-[40px] font-semibold leading-[1.1] tracking-tight text-ink sm:text-[56px]">
          Send a professional invoice
          <br />
          in under a minute.
        </h1>
        <p className="mx-auto mt-6 max-w-lg text-lg text-ink-muted">
          Invoices and quotes for solo freelancers. Self-hosted, MIT licensed, no limits.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Button href="/signup">Create your first invoice</Button>
          <Button href="/pricing" variant="secondary">
            Self-host for free
          </Button>
        </div>
      </main>
    </div>
  );
}