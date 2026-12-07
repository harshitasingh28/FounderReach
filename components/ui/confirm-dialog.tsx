"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

/** A small "are you sure?" popup. Closes with the Cancel button, a click outside, or the Escape key. */
export function ConfirmDialog({
  open, title, description, confirmLabel, onConfirm, onCancel, danger = true,
}: { open: boolean; title: string; description: string; confirmLabel: string; onConfirm: () => void; onCancel: () => void; danger?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center p-4">
      <div className="absolute inset-0 bg-foreground/30" onClick={onCancel} />
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" aria-describedby="confirm-desc" className="relative w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl">
        <h2 id="confirm-title" className="text-lg font-semibold">{title}</h2>
        <p id="confirm-desc" className="mt-2 text-sm text-muted-foreground">{description}</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="outline" onClick={onCancel} autoFocus>Cancel</Button>
          <Button onClick={onConfirm} className={danger ? "bg-red-600 hover:bg-red-700" : undefined}>{confirmLabel}</Button>
        </div>
      </div>
    </div>
  );
}
