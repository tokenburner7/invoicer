"use client";

import type { DocumentType } from "@/lib/types";
import { Button } from "./ui/Button";

export function CreateDocumentButton({
  type,
  size = "md",
}: {
  type: DocumentType;
  size?: "sm" | "md";
}) {
  const href = type === "quote" ? "/invoices/new?type=quote" : "/invoices/new";
  const label = type === "quote" ? "New quote" : "New invoice";

  return (
    <Button
      href={href}
      size={size}
      variant={type === "invoice" ? "primary" : "secondary"}
    >
      {label}
    </Button>
  );
}