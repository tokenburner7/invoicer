"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { clearToken } from "@/lib/auth";
import { useUnsavedChangesNavigation } from "@/lib/unsaved-changes";

const links = [
  { href: "/invoices", label: "Invoices" },
  { href: "/clients", label: "Clients" },
  { href: "/settings", label: "Settings" },
];

export function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const { requestNavigation, requestSignOut } = useUnsavedChangesNavigation();

  function handleNavigate(event: React.MouseEvent, href: string) {
    if (pathname === href || pathname.startsWith(`${href}/`)) return;
    if (!requestNavigation(href)) {
      event.preventDefault();
    }
  }

  return (
    <header className="border-b border-border-subtle bg-paper/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-6 py-3">
        <Link
          href="/invoices"
          onClick={(e) => handleNavigate(e, "/invoices")}
          className="text-[15px] font-semibold tracking-tight text-ink"
        >
          invoicer
        </Link>
        <nav className="flex items-center gap-1" aria-label="Main">
          {links.map((link) => {
            const active =
              pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                onClick={(e) => handleNavigate(e, link.href)}
                aria-current={active ? "page" : undefined}
                className={`rounded-[var(--radius-sm)] px-3 py-2 text-sm font-medium transition-colors duration-150 ${
                  active
                    ? "bg-surface text-ink"
                    : "text-ink-muted hover:bg-surface hover:text-ink"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        <button
          type="button"
          onClick={async () => {
            if (!requestSignOut()) return;
            await clearToken();
            router.push("/login");
          }}
          className="text-sm text-ink-muted hover:text-ink"
        >
          Sign out
        </button>
      </div>
    </header>
  );
}