"use client";
import { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Search, Sun, Moon, Menu, LogOut, ChevronsLeft, ChevronsRight, LogIn } from "lucide-react";
import Logo, { LogoMark } from "../Logo";
import { ConfirmModal } from "../ui/Modal";
import { useToast } from "../ui/Toast";
import { navFor, PUBLIC_PATHS } from "./nav";
import { supabase } from "../../lib/supabase";
import { loadProfile, type Role } from "../../lib/auth";
import { usePrefs, UI_NAMES, Ui } from "../../lib/prefs";
import { tr } from "../../lib/i18n";

const SearchPalette = dynamic(() => import("./SearchPalette"), { ssr: false });
type Who = { name: string; role: Role; level: string } | null | undefined; // undefined = loading, null = signed out

export default function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname() ?? "/"; const router = useRouter(); const p = usePrefs(); const toast = useToast();
  const [collapsed, setCollapsed] = useState(false); const [search, setSearch] = useState(false); const [menu, setMenu] = useState(false); const [confirm, setConfirm] = useState(false); const [out, setOut] = useState(false);
  const [who, setWho] = useState<Who>(undefined); const [role, setRole] = useState<Role>("student");
  const bare = PUBLIC_PATHS.includes(path);
  const focus = path.startsWith("/exam") && !path.includes("/report"); // distraction-free during a Mega Test

  useEffect(() => { setCollapsed(localStorage.getItem("lp_side") === "1"); if (localStorage.getItem("gf_role") === "teacher") setRole("teacher"); }, []);
  useEffect(() => { setMenu(false); }, [path]);
  useEffect(() => {
    if (!supabase) { setWho(null); return; }
    let live = true;
    const refresh = async () => {
      const r = await loadProfile(); if (!live) return;
      if (!r.profile) { setWho(null); return; }
      setRole(r.profile.account_type); setWho({ name: r.profile.full_name || r.profile.email, role: r.profile.account_type, level: r.profile.current_level });
    };
    void refresh();
    const { data: sub } = supabase.auth.onAuthStateChange(ev => { if (ev === "SIGNED_IN" || ev === "SIGNED_OUT" || ev === "USER_UPDATED") void refresh(); });
    return () => { live = false; sub.subscription.unsubscribe(); };
  }, []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setSearch(s => !s); } };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, []);
  const toggleSide = () => { const n = !collapsed; setCollapsed(n); localStorage.setItem("lp_side", n ? "1" : "0"); };
  const logout = useCallback(async () => {
    setOut(true); await supabase?.auth.signOut(); try { localStorage.removeItem("gf_role"); } catch { /* ignore */ }
    setOut(false); setConfirm(false); setMenu(false); setRole("student"); setWho(null); toast("You have been logged out.", "ok"); router.replace("/");
  }, [router, toast]);

  if (bare) return <>{children}</>;
  const ui = p.ui; const items = navFor(role); const tabs = items.filter(n => n.tab);
  const initials = who ? who.name.trim().split(/\s+/).map(w => w[0]).slice(0, 2).join("").toUpperCase() : "";
  const label = (n: (typeof items)[number], tab = false) => tr(tab && n.tabLabel ? n.tabLabel : n.label, ui);
  const roleText = who ? (who.role === "teacher" ? "Teacher" : who.level ? `Student · Level ${who.level}` : "Student") : "";

  if (focus) return (
    <>
      <header className="topbar" style={{ background: "var(--gf-surface)", borderBottom: "1px solid var(--gf-line)" }}>
        <Logo size={34} tagline={false} href="/practice" />
        <span className="spacer" /><small>Focus mode</small>
        <button className="icon-btn" onClick={p.toggleTheme} aria-label={p.theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>{p.theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}</button>
      </header>
      <div className="content">{children}</div>
    </>
  );

  const nav = (
    <nav className="nav" aria-label="Main">
      {items.map(n => { const I = n.icon, on = n.match(path); return (
        <Link key={n.key} href={n.href} aria-current={on ? "page" : undefined} title={label(n)}><I size={20} aria-hidden /><span>{label(n)}</span></Link>); })}
    </nav>
  );
  const userChip = (
    <div className="user-chip">
      <div className="avatar" aria-hidden>{who === undefined ? "" : who ? initials : <LogIn size={18} />}</div>
      <div className="who">{who ? (<><b>{who.name}</b><small>{roleText}</small></>) : who === null ? (<><b>Guest</b><small>Not signed in</small></>) : <b>&nbsp;</b>}</div>
    </div>
  );

  return (
    <div className="shell" data-collapsed={collapsed ? "1" : "0"}>
      <aside className="side" aria-label="Sidebar">
        <Logo size={44} />
        {nav}
        <div className="side-foot">
          {userChip}
          {who ? <button className="ghost" onClick={() => setConfirm(true)} title="Log out"><LogOut size={18} aria-hidden /><span className="label">{tr("Log out", ui)}</span></button>
               : who === null && <Link href="/"><button className="ghost" style={{ width: "100%" }}><LogIn size={18} aria-hidden /><span className="label">Log in</span></button></Link>}
          <button className="ghost icon-btn collapse-btn" style={{ width: "100%" }} onClick={toggleSide} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"} aria-pressed={collapsed}>{collapsed ? <ChevronsRight size={18} /> : <ChevronsLeft size={18} />}</button>
        </div>
      </aside>

      <div className="col-main">
        <header className="topbar">
          <button className="icon-btn mob-only" onClick={() => setMenu(true)} aria-label="Open menu" aria-haspopup="dialog"><Menu size={22} /></button>
          <Link href="/dashboard" className="top-brand" aria-label="GradeFlow home"><LogoMark size={34} /><span className="brand-name">Grade<b>Flow</b></span></Link>
          <button className="search-btn" onClick={() => setSearch(true)} aria-label="Search" aria-keyshortcuts="Control+K"><Search size={18} aria-hidden /><span>Search</span><span className="kbd">Ctrl K</span></button>
          <span className="spacer desk-only" />
          <select className="desk-only" aria-label="Interface language" value={ui} onChange={e => p.setUi(e.target.value as Ui)}>{(Object.keys(UI_NAMES) as Ui[]).map(k => <option key={k} value={k}>{UI_NAMES[k]}</option>)}</select>
          <button className="icon-btn" onClick={p.toggleTheme} aria-label={p.theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>{p.theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}</button>
        </header>
        <div className="content">{children}</div>
      </div>

      <nav className="tabs" aria-label="Primary" style={{ ["--tabs" as string]: tabs.length }}>
        {tabs.map(n => { const I = n.icon, on = n.match(path); return (
          <Link key={n.key} href={n.href} aria-current={on ? "page" : undefined}>
            {on && <motion.span layoutId="tab-pill" className="tab-pill" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
            <I size={22} aria-hidden /><span>{label(n, true)}</span>
          </Link>); })}
      </nav>

      <AnimatePresence>
        {menu && (
          <>
            <motion.div className="scrim" onClick={() => setMenu(false)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
            <motion.div className="sheet" role="dialog" aria-modal="true" aria-label="Menu" drag="y" dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0, bottom: 0.5 }}
              onDragEnd={(_, i) => { if (i.offset.y > 90 || i.velocity.y > 600) setMenu(false); }}
              initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", stiffness: 380, damping: 38 }}
              onKeyDown={e => e.key === "Escape" && setMenu(false)}>
              <div className="grab" aria-hidden />
              {userChip}
              <div style={{ height: ".6rem" }} />
              {nav}
              <div style={{ height: ".6rem" }} />
              <label>{tr("Interface language", ui)}<select value={ui} onChange={e => p.setUi(e.target.value as Ui)}>{(Object.keys(UI_NAMES) as Ui[]).map(k => <option key={k} value={k}>{UI_NAMES[k]}</option>)}</select></label>
              <div style={{ height: ".6rem" }} />
              {who ? <button className="ghost" style={{ width: "100%" }} onClick={() => setConfirm(true)}><LogOut size={18} aria-hidden />{tr("Log out", ui)}</button>
                   : who === null && <Link href="/"><button style={{ width: "100%" }}><LogIn size={18} aria-hidden />Log in</button></Link>}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {search && <SearchPalette open={search} onClose={() => setSearch(false)} role={role} />}
      <ConfirmModal open={confirm} onClose={() => setConfirm(false)} onConfirm={logout} busy={out} title="Log out of GradeFlow?" description="Lessons you downloaded for offline use stay on this device." confirmLabel="Log out" />
    </div>
  );
}
