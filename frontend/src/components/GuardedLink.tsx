"use client";

import Link from "next/link";
import { useUnsavedChangesNavigation } from "@/lib/unsaved-changes";

export function GuardedLink({
  href,
  className,
  children,
  ...props
}: React.ComponentProps<typeof Link>) {
  const { requestNavigation } = useUnsavedChangesNavigation();

  return (
    <Link
      href={href}
      className={className}
      onClick={(event) => {
        if (!requestNavigation(href.toString())) {
          event.preventDefault();
        }
      }}
      {...props}
    >
      {children}
    </Link>
  );
}