"use client";

import { GuardedLink } from "@/components/GuardedLink";

export function PageHeader({
  title,
  monoTitle,
  subtitle,
  back,
  action,
  toolbar,
}: {
  title?: string;
  monoTitle?: string;
  subtitle?: string;
  back?: { href: string; label: string };
  action?: React.ReactNode;
  toolbar?: React.ReactNode;
}) {
  const heading = monoTitle ?? title;

  return (
    <div className="mb-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          {back && (
            <GuardedLink href={back.href} className="text-sm text-ink-muted hover:text-ink">
              ← {back.label}
            </GuardedLink>
          )}
          {heading && (
            <h1
              className={`${back ? "mt-2" : ""} text-[28px] font-semibold tracking-tight text-ink ${
                monoTitle ? "font-mono tabular-nums" : ""
              }`}
            >
              {heading}
            </h1>
          )}
          {subtitle && <p className="mt-1 text-ink-muted">{subtitle}</p>}
        </div>
        {action}
      </div>
      {toolbar && <div className="mt-5 flex flex-wrap items-center gap-3">{toolbar}</div>}
    </div>
  );
}