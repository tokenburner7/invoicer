"use client";

import type { DocumentType } from "@/lib/types";
import { Button } from "./ui/Button";

export function CreateDocumentButton({
  type,
  size = "md",
  variant,
}: {
  type: DocumentType;
  size?: "sm" | "md";
  variant?: "primary" | "secondary" | "ghost";
}) {
  const href = type === "quote" ? "/invoices/new?type=quote" : "/invoices/new";
  const label = type === "quote" ? "New quote" : "New invoice";
  const resolvedVariant = variant ?? (type === "invoice" ? "primary" : "secondary");

  return (
    <Button href={href} size={size} variant={resolvedVariant}>
      {label}
    </Button>
  );
}