"use client";
import { createContext, useCallback, useContext, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, Info, XCircle } from "lucide-react";

type Kind = "info" | "ok" | "bad"; type T = { id: number; msg: string; kind: Kind };
const Ctx = createContext<(msg: string, kind?: Kind) => void>(() => {});
export const useToast = () => useContext(Ctx);

/** Lightweight toasts for simple feedback (saved, copied, failed). */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [list, setList] = useState<T[]>([]);
  const push = useCallback((msg: string, kind: Kind = "info") => {
    const id = Date.now() + Math.random(); setList(l => [...l.slice(-2), { id, msg, kind }]);
    setTimeout(() => setList(l => l.filter(t => t.id !== id)), kind === "bad" ? 6000 : 3800);
  }, []);
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        <AnimatePresence>
          {list.map(t => (
            <motion.div key={t.id} className={`toast ${t.kind}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
              {t.kind === "ok" ? <CheckCircle2 size={20} color="var(--gf-success)" /> : t.kind === "bad" ? <XCircle size={20} color="var(--gf-error)" /> : <Info size={20} color="var(--gf-primary)" />}
              <span>{t.msg}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </Ctx.Provider>
  );
}
