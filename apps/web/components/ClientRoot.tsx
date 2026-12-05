"use client";
import { useEffect } from "react";
import { MotionConfig } from "framer-motion";
import AppShell from "./shell/AppShell";
import { ToastProvider } from "./ui/Toast";
import { supabase } from "../lib/supabase";
import { flushQueue } from "../lib/offline";

/** Persistent client chrome: toasts, reduced-motion handling, service worker, offline-queue sync and the app shell. */
export default function ClientRoot({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) navigator.serviceWorker.register("/sw.js").catch(() => {});
    const sync = () => { if (supabase) void flushQueue(supabase); };
    sync(); window.addEventListener("online", sync); return () => window.removeEventListener("online", sync);
  }, []);
  return <MotionConfig reducedMotion="user"><ToastProvider><AppShell>{children}</AppShell></ToastProvider></MotionConfig>;
}
