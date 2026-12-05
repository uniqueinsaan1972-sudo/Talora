"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Sun, Moon, UserPlus, LogIn, GraduationCap, BookOpenCheck } from "lucide-react";
import { supabase, SETUP_MSG } from "../lib/supabase";
import { usePrefs, LANG_NAMES, Lang, UI_NAMES, Ui } from "../lib/prefs";
import Logo from "../components/Logo";
import Mascot from "../components/Mascot";

const LEVELS = ["A0", "A1", "A2", "B1", "B2", "C1"];
type Kind = "student" | "teacher";

export default function Home() {
  const p = usePrefs(); const router = useRouter();
  const [mode, setMode] = useState<"signup" | "login">("login"); const [kind, setKind] = useState<Kind>("student");
  const [msg, setMsg] = useState(""); const [busy, setBusy] = useState(false); const [checking, setChecking] = useState(true);
  const [f, setF] = useState({ full_name: "", username: "", email: "", password: "", confirm: "", level: "A0", goal: "", minutes: 10 });
  useEffect(() => { if (!supabase) { setChecking(false); return; } supabase.auth.getSession().then(({ data }) => { if (data.session) router.replace("/dashboard"); else setChecking(false); }); }, [router]);
  const set = (k: string, v: string | number) => setF(prev => ({ ...prev, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setMsg("");
    if (!supabase) return setMsg(SETUP_MSG);
    if (mode === "signup") {
      if (f.password.length < 8) return setMsg("Password must be at least 8 characters.");
      if (f.password !== f.confirm) return setMsg("Passwords do not match.");
      if (!/^[a-z0-9_]{3,20}$/.test(f.username)) return setMsg("Username: 3 to 20 characters, lowercase letters, numbers and underscore only.");
    }
    setBusy(true);
    if (mode === "signup") {
      const { data, error } = await supabase.auth.signUp({ email: f.email, password: f.password });
      if (error) { setBusy(false); return setMsg(error.message); }
      const base = { username: f.username, full_name: f.full_name, explain_language: p.lang, account_type: kind };
      localStorage.setItem("lp_pending_profile", JSON.stringify(kind === "teacher" ? base : { ...base, current_level: f.level, goal: f.goal || null, daily_minutes: Number(f.minutes) }));
      if (data.session) router.push("/dashboard"); else setMsg("Account created. Check your email to verify it, then log in.");
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email: f.email, password: f.password });
      if (error) setMsg(error.message); else router.push("/dashboard");
    }
    setBusy(false);
  }

  if (checking) return (<main className="stack"><div className="skeleton" style={{ height: 56 }} /><div className="skeleton" style={{ height: 260 }} /></main>);
  return (
    <div className="auth">
      <aside className="auth-art">
        <Logo size={64} href={null} />
        <h1 style={{ fontSize: "clamp(1.8rem,3vw,2.4rem)", maxWidth: 460 }}>Classes, tests and progress in one place.</h1>
        <p className="muted" style={{ maxWidth: 440, fontSize: "1.05rem" }}>Teachers create classes and tests. Students join with a class code, take tests and see results.</p>
        <Mascot size={260} />
      </aside>
      <main className="auth-panel stack" style={{ gap: "1.1rem" }}>
        <div className="spread">
          <span className="auth-brand-mobile"><Logo size={38} tagline={false} href={null} /></span>
          <span className="row" style={{ marginInlineStart: "auto" }}>
            <select aria-label="Interface language" style={{ width: "auto" }} value={p.ui} onChange={e => p.setUi(e.target.value as Ui)}>{(Object.keys(UI_NAMES) as Ui[]).map(k => <option key={k} value={k}>{UI_NAMES[k]}</option>)}</select>
            <button className="icon-btn" onClick={p.toggleTheme} aria-label={p.theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>{p.theme === "dark" ? <Sun size={20} /> : <Moon size={20} />}</button>
          </span>
        </div>
        <div className="page-head"><h2 style={{ fontSize: "1.6rem" }}>{mode === "signup" ? "Create your account" : "Welcome back"}</h2><p>{mode === "signup" ? "Choose your role, then fill in your details." : "Log in to continue."}</p></div>
        <div className="seg" role="group" aria-label="Account action">
          <button type="button" aria-pressed={mode === "login"} onClick={() => { setMode("login"); setMsg(""); }}><LogIn size={16} aria-hidden />Log in</button>
          <button type="button" aria-pressed={mode === "signup"} onClick={() => { setMode("signup"); setMsg(""); }}><UserPlus size={16} aria-hidden />Create account</button>
        </div>
        <form className="stack" onSubmit={submit}>
          {mode === "signup" && (
            <div className="seg" role="group" aria-label="I am a">
              <button type="button" aria-pressed={kind === "student"} onClick={() => setKind("student")}><GraduationCap size={16} aria-hidden />Student</button>
              <button type="button" aria-pressed={kind === "teacher"} onClick={() => setKind("teacher")}><BookOpenCheck size={16} aria-hidden />Teacher</button>
            </div>)}
          {mode === "signup" && <><label>Full name<input required autoComplete="name" value={f.full_name} onChange={e => set("full_name", e.target.value)} /></label>
            <label>Username<input required autoComplete="username" value={f.username} onChange={e => set("username", e.target.value.toLowerCase())} /><small>3 to 20 characters: lowercase letters, numbers, underscore.</small></label></>}
          <label>Email<input type="email" required autoComplete="email" value={f.email} onChange={e => set("email", e.target.value)} /></label>
          <label>Password<input type="password" required autoComplete={mode === "signup" ? "new-password" : "current-password"} value={f.password} onChange={e => set("password", e.target.value)} /></label>
          {mode === "signup" && <label>Confirm password<input type="password" required autoComplete="new-password" value={f.confirm} onChange={e => set("confirm", e.target.value)} /></label>}
          {mode === "signup" && kind === "student" && <>
            <label>Which language explains best for you?<select value={p.lang} onChange={e => p.setLang(e.target.value as Lang)}>{(Object.keys(LANG_NAMES) as Lang[]).map(k => <option key={k} value={k}>{LANG_NAMES[k]}</option>)}</select></label>
            <label>Your English level (choose A0 if unsure)<select value={f.level} onChange={e => set("level", e.target.value)}>{LEVELS.map(l => <option key={l}>{l}</option>)}</select></label>
            <label>Learning goal (optional)<input value={f.goal} onChange={e => set("goal", e.target.value)} /></label>
            <label>Daily study time (minutes)<select value={f.minutes} onChange={e => set("minutes", Number(e.target.value))}>{[5, 10, 20, 30, 60].map(m => <option key={m}>{m}</option>)}</select></label></>}
          <button disabled={busy} aria-busy={busy || undefined} style={{ marginTop: ".25rem" }}>{mode === "signup" ? "Create account" : "Log in"}</button>
          {msg && <div className="msg" role="status">{msg}</div>}
        </form>
        <div className="row" style={{ justifyContent: "space-between" }}>
          <Link href="/learn" style={{ fontWeight: 600 }}>Try a sample word quiz</Link>
          <small><Link href="/privacy">Privacy Policy</Link> · <Link href="/terms">Terms and Conditions</Link></small>
        </div>
      </main>
    </div>
  );
}
