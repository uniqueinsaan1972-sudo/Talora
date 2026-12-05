"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, ClipboardList } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useProfile, lmsError } from "../../lib/auth";
import { fmtDate, type AttemptRow, type ClassRow, type TestRow } from "../../lib/lms";

type Data = { tests: TestRow[]; classes: ClassRow[]; attempts: AttemptRow[] };

export default function Tests() {
  const { profile, loading, error } = useProfile(); const [d, setD] = useState<Data | null>(null); const [err, setErr] = useState("");
  useEffect(() => { (async () => {
    if (!supabase || !profile) return;
    const cl = await supabase.from("classes").select("*"); if (cl.error) return setErr(lmsError(cl.error.message));
    const classes = (cl.data ?? []) as ClassRow[]; const ids = classes.map(c => c.id);
    const te = ids.length ? await supabase.from("lms_tests").select("*").in("class_id", ids).order("created_at", { ascending: false }) : { data: [] };
    const tests = (te.data ?? []) as TestRow[];
    const at = tests.length ? await supabase.from("lms_attempts").select("*").in("test_id", tests.map(t => t.id)) : { data: [] };
    setD({ classes, tests, attempts: (at.data ?? []) as AttemptRow[] });
  })(); }, [profile]);

  if (error) return <main><div className="msg bad" role="alert">{error}</div></main>;
  if (err) return <main><div className="msg bad" role="alert">{err}</div></main>;
  if (loading || !profile || !d) return <main className="stack" aria-busy="true"><div className="skeleton" style={{ height: 70 }} /><div className="skeleton" style={{ height: 260 }} /></main>;
  const teacher = profile.account_type === "teacher"; const cname = (id: string) => d.classes.find(c => c.id === id)?.name ?? "";
  const rows = teacher ? d.tests : d.tests.filter(t => t.status === "published");

  return (
    <main className="stack" style={{ gap: "1.1rem" }}>
      <div className="spread">
        <div className="page-head"><h1>Tests</h1><p>{teacher ? "All tests across your classes." : "Tests published in the classes you joined."}</p></div>
        {teacher && d.classes.some(c => !c.archived) && <Link href="/tests/new"><button><Plus size={18} aria-hidden />Create a test</button></Link>}
      </div>
      {rows.length === 0 ? (
        <div className="card empty"><ClipboardList size={40} aria-hidden /><h3>No tests yet</h3>
          <p>{teacher ? (d.classes.length ? "Create your first test for one of your classes." : "Create a class first, then add tests to it.") : "When a teacher publishes a test in one of your classes, it appears here."}</p>
          <Link href={teacher && d.classes.length ? "/tests/new" : "/classes"}><button>{teacher ? (d.classes.length ? "Create a test" : "Create a class") : "View classes"}</button></Link></div>
      ) : (
        <div className="card table-wrap" style={{ padding: 0 }}><table>
          <thead><tr><th>Test</th><th>Class</th>{teacher ? <><th>Status</th><th>Submissions</th></> : <><th>Duration</th><th>Result</th></>}<th>Created</th><th></th></tr></thead>
          <tbody>{rows.map(t => { const att = d.attempts.filter(a => a.test_id === t.id); const mine = att.find(a => a.student_id === profile.id); return (
            <tr key={t.id}><td><b>{t.title}</b></td><td className="muted">{cname(t.class_id)}</td>
              {teacher ? <><td><span className={`tag ${t.status === "published" ? "ok" : "warn"}`}>{t.status === "published" ? "Published" : "Draft"}</span></td><td>{att.length}</td></>
                : <><td>{t.duration_minutes ? `${t.duration_minutes} min` : "No limit"}</td><td>{mine ? <span className="tag ok">{mine.percent}%</span> : <span className="tag warn">Not taken</span>}</td></>}
              <td className="muted">{fmtDate(t.created_at)}</td>
              <td style={{ textAlign: "end" }}><Link href={`/tests/${t.id}`}><button className={teacher || mine ? "ghost sm" : "sm"}>{teacher ? "Open" : mine ? "View" : "Start"}</button></Link></td></tr>); })}</tbody></table></div>)}
    </main>
  );
}
