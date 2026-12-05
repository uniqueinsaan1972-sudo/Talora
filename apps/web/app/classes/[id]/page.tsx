"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Copy, Plus, Archive, ArchiveRestore, Trash2, UserMinus, LogOut, ClipboardList } from "lucide-react";
import { supabase } from "../../../lib/supabase";
import { useProfile, lmsError } from "../../../lib/auth";
import { avg, fmtDate, type AttemptRow, type ClassRow, type PersonRow, type TestRow } from "../../../lib/lms";
import { ConfirmModal } from "../../../components/ui/Modal";
import { useToast } from "../../../components/ui/Toast";

type Member = { student_id: string; joined_at: string };
type Data = { cls: ClassRow; tests: TestRow[]; counts: Record<string, number>; members: Member[]; people: PersonRow[]; attempts: AttemptRow[]; teacher: string };
type Confirm = null | { kind: "delete" | "leave" | "remove"; student?: string };

export default function ClassPage() {
  const params = useParams(); const id = String(params?.id ?? ""); const router = useRouter(); const toast = useToast();
  const { profile, loading, error } = useProfile();
  const [d, setD] = useState<Data | null>(null); const [err, setErr] = useState(""); const [tab, setTab] = useState<"tests" | "students">("tests");
  const [confirm, setConfirm] = useState<Confirm>(null); const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!supabase || !profile || !id) return;
    const c = await supabase.from("classes").select("*").eq("id", id).maybeSingle();
    if (c.error) return setErr(lmsError(c.error.message));
    if (!c.data) return setErr("This class was not found, or you do not have access to it.");
    const cls = c.data as ClassRow; const isT = profile.account_type === "teacher";
    const te = await supabase.from("lms_tests").select("*").eq("class_id", id).order("created_at", { ascending: false });
    const tests = (te.data ?? []) as TestRow[]; const tids = tests.map(t => t.id);
    const counts: Record<string, number> = {}; let members: Member[] = []; let people: PersonRow[] = []; let attempts: AttemptRow[] = []; let teacher = "";
    if (isT) {
      const m = await supabase.from("class_members").select("student_id,joined_at").eq("class_id", id).order("joined_at");
      members = (m.data ?? []) as Member[];
      if (members.length) { const p = await supabase.from("profiles").select("id,full_name,username").in("id", members.map(x => x.student_id)); people = (p.data ?? []) as PersonRow[]; }
      if (tids.length) {
        const q = await supabase.from("lms_questions").select("test_id").in("test_id", tids); (q.data ?? []).forEach((r: { test_id: string }) => { counts[r.test_id] = (counts[r.test_id] ?? 0) + 1; });
        const a = await supabase.from("lms_attempts").select("*").in("test_id", tids); attempts = (a.data ?? []) as AttemptRow[];
      }
    } else {
      const t = await supabase.from("profiles").select("full_name").eq("id", cls.teacher_id).maybeSingle(); teacher = t.data?.full_name ?? "";
      if (tids.length) { const a = await supabase.from("lms_attempts").select("*").eq("student_id", profile.id).in("test_id", tids); attempts = (a.data ?? []) as AttemptRow[]; }
    }
    setD({ cls, tests, counts, members, people, attempts, teacher });
  }, [id, profile]);
  useEffect(() => { void load(); }, [load]);

  if (error) return <main><div className="msg bad" role="alert">{error}</div></main>;
  if (err) return <main className="stack"><div className="msg bad" role="alert">{err}</div><Link href="/classes"><button className="ghost">Back to classes</button></Link></main>;
  if (loading || !profile || !d) return <main className="stack" aria-busy="true"><div className="skeleton" style={{ height: 120 }} /><div className="skeleton" style={{ height: 240 }} /></main>;
  const teacher = profile.account_type === "teacher"; const { cls } = d;
  const nameOf = (sid: string) => d.people.find(p => p.id === sid);

  async function copyCode() { try { await navigator.clipboard.writeText(cls.join_code); toast("Class code copied.", "ok"); } catch { toast("Could not copy. Select the code and copy it manually.", "bad"); } }
  async function toggleArchive() {
    if (!supabase) return; const { error: er } = await supabase.from("classes").update({ archived: !cls.archived }).eq("id", cls.id);
    if (er) return toast(lmsError(er.message), "bad"); toast(cls.archived ? "Class restored." : "Class archived. Students can no longer join with its code.", "ok"); void load();
  }
  async function run() {
    if (!supabase || !confirm || !profile) return; setBusy(true);
    let er: { message: string } | null = null;
    if (confirm.kind === "delete") ({ error: er } = await supabase.from("classes").delete().eq("id", cls.id));
    else if (confirm.kind === "leave") ({ error: er } = await supabase.from("class_members").delete().eq("class_id", cls.id).eq("student_id", profile.id));
    else ({ error: er } = await supabase.from("class_members").delete().eq("class_id", cls.id).eq("student_id", confirm.student ?? ""));
    setBusy(false);
    if (er) { setConfirm(null); return toast(lmsError(er.message), "bad"); }
    const k = confirm.kind; setConfirm(null);
    if (k === "remove") { toast("Student removed from the class.", "ok"); void load(); } else { toast(k === "delete" ? "Class deleted." : "You left the class.", "ok"); router.replace("/classes"); }
  }

  return (
    <main className="stack" style={{ gap: "1.1rem" }}>
      <div className="crumbs"><Link href="/classes">Classes</Link><span aria-hidden>/</span><span>{cls.name}</span></div>
      <section className="card stack">
        <div className="spread">
          <div className="page-head"><h1>{cls.name}</h1><p>{[cls.subject, teacher ? null : d.teacher && `Teacher: ${d.teacher}`].filter(Boolean).join(" · ") || "No subject set"}</p></div>
          {cls.archived && <span className="tag warn">Archived</span>}
        </div>
        {cls.description && <p className="muted">{cls.description}</p>}
        {teacher ? (
          <div className="row">
            <span className="muted">Class code</span><span className="code">{cls.join_code}</span>
            <button className="ghost sm" onClick={copyCode}><Copy size={16} aria-hidden />Copy</button>
            <span style={{ flex: 1 }} />
            <button className="ghost sm" onClick={toggleArchive}>{cls.archived ? <><ArchiveRestore size={16} aria-hidden />Restore</> : <><Archive size={16} aria-hidden />Archive</>}</button>
            <button className="ghost sm" onClick={() => setConfirm({ kind: "delete" })}><Trash2 size={16} aria-hidden />Delete</button>
          </div>
        ) : <div className="row"><button className="ghost sm" onClick={() => setConfirm({ kind: "leave" })}><LogOut size={16} aria-hidden />Leave class</button></div>}
      </section>

      {teacher && <div className="tabs-inline" role="tablist" aria-label="Class sections">
        <button role="tab" aria-selected={tab === "tests"} onClick={() => setTab("tests")}>Tests ({d.tests.length})</button>
        <button role="tab" aria-selected={tab === "students"} onClick={() => setTab("students")}>Students ({d.members.length})</button>
      </div>}

      {(tab === "tests" || !teacher) && (
        <section className="stack" aria-label="Tests">
          {teacher && <div className="row"><Link href={`/tests/new?class=${cls.id}`}><button><Plus size={18} aria-hidden />Create a test</button></Link></div>}
          {d.tests.length === 0 ? <div className="card empty"><ClipboardList size={36} aria-hidden /><p>{teacher ? "No tests in this class yet." : "No tests have been published for this class yet."}</p></div> : (
            <div className="card table-wrap" style={{ padding: 0 }}><table>
              <thead><tr><th>Test</th>{teacher ? <><th>Questions</th><th>Status</th><th>Submissions</th><th>Average</th></> : <><th>Duration</th><th>Result</th></>}<th></th></tr></thead>
              <tbody>{d.tests.map(t => {
                const att = d.attempts.filter(a => a.test_id === t.id); const mine = att[0];
                return (<tr key={t.id}><td><b>{t.title}</b><br /><small>{fmtDate(t.created_at)}</small></td>
                  {teacher ? <><td>{d.counts[t.id] ?? 0}</td><td><span className={`tag ${t.status === "published" ? "ok" : "warn"}`}>{t.status === "published" ? "Published" : "Draft"}</span></td><td>{att.length}</td><td>{att.length ? `${avg(att.map(a => a.percent))}%` : "None yet"}</td></>
                    : <><td>{t.duration_minutes ? `${t.duration_minutes} min` : "No limit"}</td><td>{mine ? <span className="tag ok">{mine.percent}% ({mine.score}/{mine.total})</span> : <span className="tag warn">Not taken</span>}</td></>}
                  <td style={{ textAlign: "end" }}><Link href={`/tests/${t.id}`}><button className={teacher || mine ? "ghost sm" : "sm"}>{teacher ? "Open" : mine ? "View" : "Start"}</button></Link></td></tr>);
              })}</tbody></table></div>)}
        </section>)}

      {teacher && tab === "students" && (
        <section className="stack" aria-label="Students">
          {d.members.length === 0 ? <div className="card empty"><p>No students have joined yet. Share the class code <span className="code">{cls.join_code}</span> with them.</p></div> : (
            <div className="card table-wrap" style={{ padding: 0 }}><table><thead><tr><th>Student</th><th>Username</th><th>Joined</th><th>Tests taken</th><th>Average</th><th></th></tr></thead>
              <tbody>{d.members.map(m => { const p = nameOf(m.student_id); const mine = d.attempts.filter(a => a.student_id === m.student_id); return (
                <tr key={m.student_id}><td><b>{p?.full_name ?? "Student"}</b></td><td className="muted">{p ? `@${p.username}` : ""}</td><td className="muted">{fmtDate(m.joined_at)}</td><td>{mine.length} / {d.tests.filter(t => t.status === "published").length}</td><td>{mine.length ? `${avg(mine.map(a => a.percent))}%` : "None yet"}</td>
                  <td style={{ textAlign: "end" }}><button className="ghost sm" aria-label={`Remove ${p?.full_name ?? "student"}`} onClick={() => setConfirm({ kind: "remove", student: m.student_id })}><UserMinus size={16} aria-hidden /></button></td></tr>); })}</tbody></table></div>)}
        </section>)}

      <ConfirmModal open={confirm !== null} onClose={() => setConfirm(null)} onConfirm={run} busy={busy} danger
        title={confirm?.kind === "delete" ? "Delete this class?" : confirm?.kind === "leave" ? "Leave this class?" : "Remove this student?"}
        description={confirm?.kind === "delete" ? "This permanently deletes the class, its tests and every student result. This cannot be undone." : confirm?.kind === "leave" ? "You will no longer see this class or its tests. You can rejoin with the class code." : "The student loses access to this class. Their past results stay recorded."}
        confirmLabel={confirm?.kind === "delete" ? "Delete class" : confirm?.kind === "leave" ? "Leave class" : "Remove student"} />
    </main>
  );
}
