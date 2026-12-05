"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Zap, Trophy, Flame, ClipboardCheck, ArrowRight, TrendingUp, Download, Target, BarChart3, PlayCircle, School } from "lucide-react";
import { levelFromXp, xpForLevel } from "@shared";
import { supabase } from "../../lib/supabase";
import { usePrefs } from "../../lib/prefs";
import { UNITS } from "../../lib/units";
import { getDownloaded } from "../../lib/offline";
import { tr } from "../../lib/i18n";
import type { Profile } from "../../lib/auth";
import type { ClassRow, TestRow } from "../../lib/lms";
import Mascot from "../Mascot";
import Ring from "../ui/Ring";

type Attempt = { key: string; title: string; kind: string; percent: number; result: "Passed" | "Not passed" | "Completed"; at: string };
type Todo = { test: TestRow; cls: string };
type D = { xp: number; streak: number; best: number; week: { day: string; xp: number }[]; lessonsToday: number; rec: string | null; dl: number; goal: number; exam: { id: number; percent: number; created_at: string; mode: string } | null; recent: Attempt[]; classes: number; todo: Todo[] };

const testTitle = (id: string) => { for (const u of UNITS) { const t = u.tests.find(x => x.id === id); if (t) return { title: t.title, unit: `${u.level} · ${u.title}` }; if (id === `${u.id}-mega`) return { title: "Mega Test", unit: `${u.level} · ${u.title}` }; } return { title: id, unit: "" }; };
const last7 = (rows: { day: string; xp: number }[]) => Array.from({ length: 7 }, (_, i) => { const day = new Date(Date.now() - (6 - i) * 864e5).toISOString().slice(0, 10); return { day, xp: rows.find(r => r.day === day)?.xp ?? 0 }; });
const dayName = (d: string) => new Date(d + "T00:00:00Z").toLocaleDateString(undefined, { weekday: "short", timeZone: "UTC" });

export default function StudentDashboard({ profile }: { profile: Profile }) {
  const p = usePrefs(); const [d, setD] = useState<D | null>(null); const [err, setErr] = useState("");
  useEffect(() => { (async () => {
    if (!supabase) return;
    const { data: s } = await supabase.auth.getSession(); if (!s.session) return;
    const uid = s.session.user.id;
    if (!localStorage.getItem("lp_lang")) p.setLang(profile.explain_language);
    const since = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
    const [xp, st, wk, at, ex, ta, ea] = await Promise.all([
      supabase.from("xp_transactions").select("amount").eq("user_id", uid),
      supabase.from("user_streaks").select("*").eq("user_id", uid).maybeSingle(),
      supabase.from("daily_activity").select("day,xp,lessons_done").eq("user_id", uid).gte("day", since).order("day"),
      supabase.from("test_attempts").select("test_id").eq("user_id", uid).eq("passed", true),
      supabase.from("exam_attempts").select("id,percent,created_at,mode").eq("user_id", uid).order("created_at", { ascending: false }).limit(1),
      supabase.from("test_attempts").select("id,test_id,percent,passed,created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(5),
      supabase.from("exam_attempts").select("id,mode,percent,created_at").eq("user_id", uid).order("created_at", { ascending: false }).limit(5)]);
    if (xp.error) return setErr(xp.error.message);
    // Classroom data is optional here: if migration 0009 is not applied yet, the learning dashboard still works.
    let classes = 0; let todo: Todo[] = [];
    const cl = await supabase.from("classes").select("*");
    if (!cl.error && cl.data && cl.data.length) {
      const cs = cl.data as ClassRow[]; classes = cs.length;
      const [te, mine] = await Promise.all([supabase.from("lms_tests").select("*").in("class_id", cs.map(c => c.id)).eq("status", "published").order("created_at", { ascending: false }), supabase.from("lms_attempts").select("test_id").eq("student_id", uid)]);
      const done = new Set((mine.data ?? []).map((a: { test_id: string }) => a.test_id));
      todo = ((te.data ?? []) as TestRow[]).filter(t => !done.has(t.id)).slice(0, 4).map(t => ({ test: t, cls: cs.find(c => c.id === t.class_id)?.name ?? "" }));
    }
    const today = new Date().toISOString().slice(0, 10);
    const recent: Attempt[] = [
      ...(ta.data ?? []).map((r: { id: number; test_id: string; percent: number; passed: boolean; created_at: string }) => { const t = testTitle(r.test_id); return { key: "t" + r.id, title: t.title, kind: t.unit || "Unit test", percent: r.percent, result: (r.passed ? "Passed" : "Not passed") as Attempt["result"], at: r.created_at }; }),
      ...(ea.data ?? []).map((r: { id: number; mode: string; percent: number; created_at: string }) => ({ key: "e" + r.id, title: "Mega Test", kind: r.mode, percent: r.percent, result: "Completed" as const, at: r.created_at }))]
      .sort((a, b) => +new Date(b.at) - +new Date(a.at)).slice(0, 5);
    setD({ xp: (xp.data ?? []).reduce((a: number, r: { amount: number }) => a + r.amount, 0), streak: st.data?.current_streak ?? 0, best: st.data?.longest_streak ?? 0,
      week: (wk.data ?? []).map((r: { day: string; xp: number }) => ({ day: r.day, xp: r.xp })), lessonsToday: (wk.data ?? []).find((r: { day: string }) => r.day === today)?.lessons_done ?? 0,
      rec: UNITS.find(x => !(at.data ?? []).some((r: { test_id: string }) => r.test_id === `${x.id}-mega`))?.id ?? null, dl: Object.keys(await getDownloaded()).length, goal: profile.daily_minutes ?? 10, exam: ex.data?.[0] ?? null, recent, classes, todo });
  })(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (err) return <main><div className="msg bad" role="alert">{err}</div></main>;
  if (!d) return (<main className="stack" aria-busy="true"><div className="skeleton" style={{ height: 190 }} /><div className="grid">{[0, 1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 92 }} />)}</div><div className="skeleton" style={{ height: 280 }} /></main>);

  const lvl = levelFromXp(d.xp), week = last7(d.week), max = Math.max(10, ...week.map(w => w.xp)), rec = UNITS.find(x => x.id === d.rec);
  const stats = [
    { icon: Zap, tone: "", value: d.xp, label: tr("XP total", p.ui) },
    { icon: Trophy, tone: "deep", value: lvl, label: `${tr("Level", p.ui)} · ${tr("next at", p.ui)} ${xpForLevel(lvl + 1)} XP` },
    { icon: Flame, tone: "warn", value: d.streak, label: `${tr("Day streak", p.ui)} · ${tr("best", p.ui)} ${d.best}` },
    { icon: ClipboardCheck, tone: "ok", value: d.lessonsToday, label: tr("Quizzes today", p.ui) }];
  return (
    <main className="stack" style={{ gap: "1.1rem" }}>
      <section className="card hero hero-card">
        <div className="stack">
          <h1 style={{ fontSize: "clamp(1.5rem,3.2vw,2.2rem)" }}>{tr("Hello", p.ui)}, {profile.full_name}</h1>
          <p className="muted" style={{ fontSize: "1.05rem" }}>{tr("Pick up where you left off. Small steps count.", p.ui)}</p>
          <div className="row">
            <Link href={rec ? `/unit/${rec.id}` : "/journey"}><button><PlayCircle size={18} aria-hidden />{tr("Continue journey", p.ui)}</button></Link>
            <Link href="/progress"><button className="ghost"><BarChart3 size={18} aria-hidden />{tr("My progress", p.ui)}</button></Link>
          </div>
        </div>
        <div className="art"><Mascot size={190} /></div>
      </section>

      <section className="grid stat-grid" aria-label="Summary">
        {stats.map(s => { const I = s.icon; return (
          <div className="card stat-card" key={s.label}><div className={`stat-icon ${s.tone}`}><I size={24} aria-hidden /></div><div><div className="stat">{s.value}</div><small>{s.label}</small></div></div>); })}
      </section>

      <section className="card stack" aria-labelledby="ct">
        <div className="spread"><h2 id="ct" style={{ fontSize: "1.1rem" }}><School size={18} aria-hidden style={{ verticalAlign: "-3px", marginInlineEnd: 6 }} />Class tests</h2><Link href="/classes" style={{ fontWeight: 600, textDecoration: "none" }}>My classes ({d.classes}) <ArrowRight size={14} aria-hidden style={{ verticalAlign: "-2px" }} /></Link></div>
        {d.classes === 0 ? <div className="row"><small>You have not joined a class yet.</small><Link href="/classes"><button className="ghost sm">Join with a class code</button></Link></div>
          : d.todo.length === 0 ? <small>No tests waiting. New tests from your teachers appear here.</small>
          : d.todo.map(t => (<div className="spread" key={t.test.id}><div><b>{t.test.title}</b><br /><small>{t.cls}{t.test.duration_minutes ? ` · ${t.test.duration_minutes} min` : ""}</small></div><Link href={`/tests/${t.test.id}`}><button className="sm">Start</button></Link></div>))}
      </section>

      <div className="dash-grid">
        <section className="card stack" aria-labelledby="perf">
          <div className="spread"><h2 id="perf" style={{ fontSize: "1.1rem" }}><TrendingUp size={18} aria-hidden style={{ verticalAlign: "-3px", marginInlineEnd: 6 }} />{tr("XP, last 7 days", p.ui)}</h2><small>{week.reduce((a, w) => a + w.xp, 0)} XP</small></div>
          <div className="perf-body">
            <div className="bars" role="img" aria-label={"XP per day: " + week.map(w => `${dayName(w.day)} ${w.xp}`).join(", ")}>
              {week.map(w => <div className="col" key={w.day} title={`${w.day}: ${w.xp} XP`}><div style={{ height: `${(w.xp / max) * 100}%` }} /><span>{dayName(w.day)}</span></div>)}
            </div>
            <div className="perf-ring">
              {d.exam ? (<><Ring value={d.exam.percent} label="Latest Mega Test" sub={tr("Latest Mega Test", p.ui)} /><small>{new Date(d.exam.created_at).toLocaleDateString()} · {d.exam.mode}</small>
                <Link href={`/exam/report/${d.exam.id}`}><button className="ghost">Report<ArrowRight size={16} aria-hidden /></button></Link></>)
                : (<><small>No Mega Test taken yet.</small><Link href="/exam"><button className="ghost">{tr("Mega Test", p.ui)}<ArrowRight size={16} aria-hidden /></button></Link></>)}
            </div>
          </div>
        </section>
        <aside className="stack">
          <section className="card stack"><h3>{tr("Recommended lesson", p.ui)}</h3>
            {rec ? (<><div><b>{rec.level}: {rec.title}</b></div><Link href={`/unit/${rec.id}`}><button>{tr("Continue journey", p.ui)}<ArrowRight size={16} aria-hidden /></button></Link></>) : <p className="muted">All available levels are complete.</p>}
          </section>
          <section className="card stat-card"><div className="stat-icon"><Target size={22} aria-hidden /></div><div><div className="stat" style={{ fontSize: "1.4rem" }}>{d.goal} {tr("minutes", p.ui)}</div><small>{tr("Daily goal", p.ui)}</small></div></section>
          <section className="card stat-card"><div className="stat-icon"><Download size={22} aria-hidden /></div><div style={{ flex: 1 }}><div className="stat" style={{ fontSize: "1.4rem" }}>{d.dl} / {UNITS.length}</div><small>{tr("Offline lessons", p.ui)}</small></div><Link href="/downloads"><button className="ghost icon-btn" aria-label={tr("Downloads", p.ui)}><ArrowRight size={18} /></button></Link></section>
        </aside>
      </div>

      <section className="card stack" aria-labelledby="recent">
        <div className="spread"><h2 id="recent" style={{ fontSize: "1.1rem" }}>Recent assessments</h2><Link href="/progress" style={{ fontWeight: 600, textDecoration: "none" }}>{tr("Test history", p.ui)} <ArrowRight size={14} aria-hidden style={{ verticalAlign: "-2px" }} /></Link></div>
        {d.recent.length === 0 ? <small>No tests taken yet. Open a unit in your Journey to take your first test.</small> : (
          <div className="table-wrap"><table><thead><tr><th>Assessment</th><th>Details</th><th>Score</th><th>Result</th><th>Date</th></tr></thead>
            <tbody>{d.recent.map(r => (<tr key={r.key}><td><b>{r.title}</b></td><td className="muted">{r.kind}</td><td style={{ fontVariantNumeric: "tabular-nums", fontWeight: 600 }}>{r.percent}%</td>
              <td><span className={`tag ${r.result === "Passed" ? "ok" : r.result === "Not passed" ? "warn" : ""}`}>{r.result}</span></td><td className="muted">{new Date(r.at).toLocaleDateString()}</td></tr>))}</tbody></table></div>)}
      </section>
    </main>
  );
}
