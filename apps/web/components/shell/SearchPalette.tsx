"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { FileText, BookOpen, ClipboardCheck, Languages, Compass } from "lucide-react";
import Modal from "../ui/Modal";
import { UNITS } from "../../lib/units";
import words from "@content/a0_greetings.json";
import type { Role } from "../../lib/auth";

type Item = { label: string; sub: string; href: string; kind: "page" | "unit" | "lesson" | "test" | "word" };
const COMMON: Item[] = [
  { label: "Dashboard", sub: "Page", href: "/dashboard", kind: "page" }, { label: "Classes", sub: "Page", href: "/classes", kind: "page" },
  { label: "Tests", sub: "Page", href: "/tests", kind: "page" }, { label: "Profile and settings", sub: "Page", href: "/profile", kind: "page" },
];
const STUDENT_PAGES: Item[] = [
  { label: "Journey", sub: "Page", href: "/journey", kind: "page" }, { label: "Mega Test", sub: "Page", href: "/exam", kind: "page" },
  { label: "Practice", sub: "Page", href: "/practice", kind: "page" }, { label: "Word practice", sub: "Page", href: "/learn", kind: "page" },
  { label: "Games", sub: "Page", href: "/games", kind: "page" }, { label: "Placement test", sub: "Page", href: "/placement", kind: "page" },
  { label: "Progress", sub: "Page", href: "/progress", kind: "page" }, { label: "Downloads", sub: "Page", href: "/downloads", kind: "page" },
];
const ICON = { page: Compass, unit: BookOpen, lesson: FileText, test: ClipboardCheck, word: Languages } as const;

function buildIndex(role: Role): Item[] {
  const out: Item[] = [...COMMON]; if (role === "teacher") return out;
  out.push(...STUDENT_PAGES);
  for (const u of UNITS) {
    out.push({ label: `${u.level}: ${u.title}`, sub: "Unit", href: `/unit/${u.id}`, kind: "unit" });
    u.lessons.forEach(l => out.push({ label: l.title, sub: `Lesson · ${u.level}`, href: `/unit/${u.id}`, kind: "lesson" }));
    u.tests.forEach(t => out.push({ label: t.title, sub: `Test · ${u.level}`, href: `/unit/${u.id}`, kind: "test" }));
  }
  (words.words as { en: string }[]).forEach(w => out.push({ label: w.en, sub: "Word", href: "/learn", kind: "word" }));
  return out;
}

/** Real search over the pages, units, lessons, tests and words that exist in the app. */
export default function SearchPalette({ open, onClose, role }: { open: boolean; onClose: () => void; role: Role }) {
  const router = useRouter(); const [q, setQ] = useState(""); const [i, setI] = useState(0);
  const index = useMemo(() => buildIndex(role), [role]);
  const results = useMemo(() => { const s = q.trim().toLowerCase(); return (s ? index.filter(x => (x.label + " " + x.sub).toLowerCase().includes(s)) : index.filter(x => x.kind === "page")).slice(0, 12); }, [q, index]);
  const close = () => { onClose(); setQ(""); };
  const go = (h: string) => { close(); router.push(h); };
  return (
    <Modal open={open} onClose={close} className="palette" dismissOnScrim>
      <label className="sr-only" htmlFor="gf-search">Search</label>
      <input id="gf-search" data-autofocus placeholder={role === "teacher" ? "Search pages" : "Search pages, units, lessons, tests and words"} value={q} autoComplete="off"
        onChange={e => { setQ(e.target.value); setI(0); }}
        onKeyDown={e => { if (e.key === "ArrowDown") { e.preventDefault(); setI(v => Math.min(v + 1, results.length - 1)); } else if (e.key === "ArrowUp") { e.preventDefault(); setI(v => Math.max(v - 1, 0)); } else if (e.key === "Enter" && results[i]) go(results[i].href); }}
        role="combobox" aria-expanded="true" aria-controls="gf-results" aria-activedescendant={results[i] ? `gf-r-${i}` : undefined} />
      <ul id="gf-results" role="listbox">
        {results.length === 0 && <li style={{ padding: "1rem" }}><small>No matches for &ldquo;{q}&rdquo;.</small></li>}
        {results.map((r, n) => { const I = ICON[r.kind]; return (
          <li key={r.kind + r.href + r.label} role="option" aria-selected={n === i} id={`gf-r-${n}`}>
            <a href={r.href} data-active={n === i} onMouseEnter={() => setI(n)} onClick={e => { e.preventDefault(); go(r.href); }}><I size={18} aria-hidden /><span>{r.label}</span><small>{r.sub}</small></a>
          </li>); })}
      </ul>
    </Modal>
  );
}
