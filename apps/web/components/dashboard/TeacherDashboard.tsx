"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { School, Users, ClipboardList, Inbox, Plus, ArrowRight } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { lmsError, type Profile } from "../../lib/auth";
import { avg, fmtDate, type AttemptRow, type ClassRow, type PersonRow, type TestRow } from "../../lib/lms";
import Mascot from "../Mascot";

type Data = { classes: ClassRow[]; tests: TestRow[]; members: { class_id: string; student_id: string }[]; attempts: AttemptRow[]; people: PersonRow[] };

export default function TeacherDashboard({ profile }: { profile: Profile }) {
  const [d, setD] = useState<Data | null>(null); const [err, setErr] = useState("");
  useEffect(() => { (async () => {
    if (!supabase) return;
    const cl = await supabase.from("classes").select("*").order("created_at", { ascending: false });
    if (cl.error) return setErr(lmsError(cl.error.message));
    const classes = (cl.data ?? []) as ClassRow[]; const ids = classes.map(c => c.id);
    const [te, me] = ids.length ? await Promise.all([supabase.from("lms_tests").select("*").in("class_id", ids).order("created_at", { ascending: false }), supabase.from("class_members").select("class_id,student_id").in("class_id", ids)]) : [{ data: [] }, { data: [] }];
    const tests = (te.data ?? []) as TestRow[]; const members = (me.data ?? []) as Data["members"];
    const at = tests.length ? await supabase.from("lms_attempts").select("*").in("test_id", tests.map(t => t.id)).order("created_at", { ascending: false }).limit(50) : { data: [] };
    const attempts = (at.data ?? []) as AttemptRow[]; const sids = Array.from(new Set(attempts.map(a => a.student_id)));
    const pe = sids.length ? await supabase.from("profiles").select("id,full_name,username").in("id", sids) : { data: [] };
    setD({ classes, tests, members, attempts, people: (pe.data ?? []) as PersonRow[] });
  })(); }, []);

  if (err) return <main><div className="msg bad" role="alert">{err}</div></main>;
  if (!d) return (<main className="stack" aria-busy="true"><div className="skeleton" style={{ height: 170 }} /><div className="grid">{[0, 1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 92 }} />)}</div></main>);

  const active = d.classes.filter(c => !c.archived); const students = new Set(d.members.map(m => m.student_id)).size;
  const stats = [
    { icon: School, tone: "", value: active.length, label: "Active classes" },
    { icon: Users, tone: "ok", value: students, label: "Students enrolled" },
    { icon: ClipboardList, tone: "deep", value: d.tests.length, label: "Tests created" },
    { icon: Inbox, tone: "warn", value: d.attempts.length, label: "Submissions received" }];
  const testName = (id: string) => d.tests.find(t => t.id === id)?.title ?? "Test";
  const className = (tid: string) => { const t = d.tests.find(x => x.id === tid); return d.classes.find(c => c.id === t?.class_id)?.name ?? ""; };
  const who = (id: string) => d.people.find(p => p.id === id)?.full_name ?? "Student";

  return (
    <main className="stack" style={{ gap: "1.1rem" }}>
      <section className="card hero hero-card">
        <div className="stack">
          <h1 style={{ fontSize: "clamp(1.5rem,3.2vw,2.2rem)" }}>Welcome, {profile.full_name}</h1>
          <p className="muted" style={{ fontSize: "1.05rem" }}>{active.length === 0 ? "Create your first class to get started. Students join with a class code." : "Manage your classes, publish tests and review results."}</p>
          <div className="row">
            <Link href="/classes"><button><Plus size={18} aria-hidden />{active.length === 0 ? "Create a class" : "Manage classes"}</button></Link>
            {active.length > 0 && <Link href="/tests/new"><button className="ghost"><ClipboardList size={18} aria-hidden />Create a test</button></Link>}
          </div>
        </div>
        <div className="art"><Mascot size={190} /></div>
      </section>

      <section className="grid stat-grid" aria-label="Summary">
        {stats.map(s => { const I = s.icon; return (
          <div className="card stat-card" key={s.label}><div className={`stat-icon ${s.tone}`}><I size={24} aria-hidden /></div><div><div className="stat">{s.value}</div><small>{s.label}</small></div></div>); })}
      </section>

      <div className="dash-grid">
        <section className="card stack" aria-labelledby="recent">
          <div className="spread"><h2 id="recent" style={{ fontSize: "1.1rem" }}>Recent submissions</h2><Link href="/tests" style={{ fontWeight: 600, textDecoration: "none" }}>All tests <ArrowRight size={14} aria-hidden style={{ verticalAlign: "-2px" }} /></Link></div>
          {d.attempts.length === 0 ? <div className="empty"><small>No submissions yet. Publish a test and share the class code with your students.</small></div> : (
            <div className="table-wrap"><table><thead><tr><th>Student</th><th>Test</th><th>Class</th><th>Score</th><th>Date</th></tr></thead>
              <tbody>{d.attempts.slice(0, 8).map(a => (<tr key={a.id}><td><b>{who(a.student_id)}</b></td><td>{testName(a.test_id)}</td><td className="muted">{className(a.test_id)}</td><td style={{ fontWeight: 600, fontVariantNumeric: "tabular-nums" }}>{a.percent}% <small>({a.score}/{a.total})</small></td><td className="muted">{fmtDate(a.created_at)}</td></tr>))}</tbody></table></div>)}
        </section>
        <aside className="card stack" aria-labelledby="yc">
          <div className="spread"><h2 id="yc" style={{ fontSize: "1.1rem" }}>Your classes</h2><Link href="/classes" style={{ fontWeight: 600, textDecoration: "none" }}>View all</Link></div>
          {active.length === 0 ? <small>No classes yet.</small> : active.slice(0, 5).map(c => {
            const n = d.members.filter(m => m.class_id === c.id).length; const scores = d.attempts.filter(a => d.tests.find(t => t.id === a.test_id)?.class_id === c.id).map(a => a.percent);
            return (<Link key={c.id} href={`/classes/${c.id}`} style={{ textDecoration: "none", color: "inherit" }}><div className="spread" style={{ padding: ".4rem 0" }}><div><b>{c.name}</b><br /><small>{n} {n === 1 ? "student" : "students"}{scores.length ? ` · average ${avg(scores)}%` : ""}</small></div><ArrowRight size={16} aria-hidden /></div></Link>); })}
        </aside>
      </div>
      <small className="muted">Class results show only submitted tests. Averages are calculated from real submissions.</small>
    </main>
  );
}
