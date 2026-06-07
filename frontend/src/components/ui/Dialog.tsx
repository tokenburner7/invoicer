"use client";

import { useEffect, useRef } from "react";
import { Button } from "./Button";

interface DialogProps {
  open: boolean;
  title: string;
  description?: string;
  children?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "primary" | "danger";
  onConfirm?: () => void;
  onCancel: () => void;
  confirmDisabled?: boolean;
}

export function Dialog({
  open,
  title,
  description,
  children,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "primary",
  onConfirm,
  onCancel,
  confirmDisabled = false,
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  if (!open) return null;

  return (
    <dialog
      ref={dialogRef}
      className="fixed inset-0 z-50 m-auto w-full max-w-md rounded-[var(--radius)] border border-border-subtle bg-paper p-6 shadow-xl backdrop:bg-black/20"
      onClose={onCancel}
    >
      <h2 className="text-lg font-semibold tracking-tight text-ink">{title}</h2>
      {description && <p className="mt-2 text-sm text-ink-muted">{description}</p>}
      {children}
      {onConfirm && (
        <div className={`flex justify-end gap-3 ${children ? "mt-6" : "mt-6"}`}>
          <Button variant="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
          <Button
            variant={variant === "danger" ? "danger" : "primary"}
            onClick={onConfirm}
            disabled={confirmDisabled}
          >
            {confirmLabel}
          </Button>
        </div>
      )}
    </dialog>
  );
}