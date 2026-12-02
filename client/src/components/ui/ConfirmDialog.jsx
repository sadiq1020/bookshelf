"use client";

import { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import Button from "@/components/ui/Button";
import Spinner from "@/components/ui/Spinner";

export default function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Delete",
  busy = false,
}) {
  const dialogRef = useRef(null);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      // showModal() traps focus inside the dialog and closes on Escape automatically
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current && !busy) {
          onClose();
        }
      }}
      className="m-auto w-full max-w-md rounded-[4px] border border-line bg-surface-2 p-0 text-text backdrop:bg-black/75"
    >
      {open && (
        <motion.div
          initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: shouldReduceMotion ? 0 : 0.18 }}
          className="space-y-4 p-6"
        >
          <div className="space-y-1.5">
            <h2 className="font-serif text-2xl text-text">{title}</h2>
            {description && (
              <p className="text-sm leading-relaxed text-muted">
                {description}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-3 border-t border-line pt-4">
            <Button variant="ghost" disabled={busy} onClick={onClose}>
              Cancel
            </Button>
            <Button variant="danger" disabled={busy} onClick={onConfirm}>
              {busy && <Spinner className="h-3.5 w-3.5" />}
              {confirmLabel}
            </Button>
          </div>
        </motion.div>
      )}
    </dialog>
  );
}
