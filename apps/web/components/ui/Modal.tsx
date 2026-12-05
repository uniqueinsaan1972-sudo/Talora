"use client";
import { useEffect, useRef, useId } from "react";
import { motion, AnimatePresence } from "framer-motion";

const FOCUSABLE = 'a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';
type Props = { open: boolean; onClose: () => void; title?: string; description?: string; children: React.ReactNode; wide?: boolean; className?: string; dismissOnScrim?: boolean };

/** Accessible dialog: Escape closes, Tab is trapped, focus returns to the opener, scrim click dismisses. */
export default function Modal({ open, onClose, title, description, children, wide, className = "", dismissOnScrim = true }: Props) {
  const ref = useRef<HTMLDivElement>(null); const prev = useRef<HTMLElement | null>(null); const tid = useId(); const did = useId();
  useEffect(() => {
    if (!open) return;
    prev.current = document.activeElement as HTMLElement | null;
    const el = ref.current; const first = el?.querySelector<HTMLElement>("[data-autofocus]") ?? el?.querySelector<HTMLElement>(FOCUSABLE) ?? el; first?.focus();
    const lock = document.body.style.overflow; document.body.style.overflow = "hidden";
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); onClose(); return; }
      if (e.key !== "Tab" || !el) return;
      const f = Array.from(el.querySelectorAll<HTMLElement>(FOCUSABLE)); if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    };
    document.addEventListener("keydown", key);
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = lock; prev.current?.focus?.(); };
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <div className="modal-wrap">
          <motion.div className="modal-scrim" onClick={dismissOnScrim ? onClose : undefined} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} />
          <motion.div ref={ref} role="dialog" aria-modal="true" aria-labelledby={title ? tid : undefined} aria-describedby={description ? did : undefined} tabIndex={-1}
            className={`modal ${wide ? "wide" : ""} ${className}`} initial={{ opacity: 0, y: 12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8, scale: 0.98 }} transition={{ duration: 0.18, ease: [0.2, 0.7, 0.2, 1] }}>
            {title && <h2 id={tid}>{title}</h2>}
            {description && <p id={did} className="desc">{description}</p>}
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

/** Confirmation dialog for destructive or irreversible actions (log out, delete, submit). */
export function ConfirmModal({ open, onClose, onConfirm, title, description, confirmLabel = "Confirm", cancelLabel = "Cancel", danger, busy }: { open: boolean; onClose: () => void; onConfirm: () => void; title: string; description?: string; confirmLabel?: string; cancelLabel?: string; danger?: boolean; busy?: boolean }) {
  return (
    <Modal open={open} onClose={onClose} title={title} description={description}>
      <div className="actions">
        <button className="ghost" onClick={onClose} data-autofocus>{cancelLabel}</button>
        <button className={danger ? "danger" : ""} onClick={onConfirm} aria-busy={busy || undefined} disabled={busy}>{confirmLabel}</button>
      </div>
    </Modal>
  );
}
