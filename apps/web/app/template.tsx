"use client";
import { motion } from "framer-motion";

/** Subtle page entrance (fade and 8px rise). The shell itself persists in the root layout. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22, ease: [0.2, 0.7, 0.2, 1] }}>{children}</motion.div>;
}
