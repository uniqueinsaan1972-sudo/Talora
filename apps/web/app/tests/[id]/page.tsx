"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Trash2, Eye, EyeOff, Clock, CheckCircle2, XCircle } from "lucide-react";
import { supabase } from "../../../lib/supabase";
import { useProfile, lmsError } from "../../../lib/auth";
import { avg, fmtDate, verdict, type AttemptRow, type PersonRow, type QuestionRow, type StudentQuestion, type TestRow } from "../../../lib/lms";
import Modal, { ConfirmModal } from "../../../components/ui/Modal";
import Ring from "../../../components/ui/Ring";
import { useToast } from "../../../components/ui/Toast";

type Review = { question_id: string; selected: number | null; correct: number };
type Result = { score: number; total: number; percent: number; review: Review[] };
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function TestPage() {
  const params = useParams(); const id = String(params?.id ?? ""); const router = useRouter(); const toast = useToast();
  const { profile, loading, error } = useProfile();
  const [test, setTest] = useState<TestRow | null>(null); const [cname, setCname] = useState(""); const [err, setErr] = useState("");
  // teacher
  const [questions, setQuestions] = useState<QuestionRow[]>([]); const [attempts, setAttempts] = useState<AttemptRow[]>([]); const [people, setPeople] = useState<PersonRow[]>([]);
  const [tab, setTab] = useState<"results" | "questions">("results"); const [del, setDel] = useState(false); const [busy, setBusy] = useState(false);
  // student
  const [mine, setMine] = useState<AttemptRow | null>(null); const [sq, setSq] = useState<StudentQuestion[] | null>(null); const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<Result | null>(null); const [left, setLeft] = useState<number | null>(null); const [ask, setAsk] = useState(false); const [starting, setStarting] = useState(false);
  const submitRef = useRef<() => void>(() => {});

  const load = useCallback(async () => {
    if (!supabase || !profile || !id) return;
    const t = await supabase.from("lms_tests").select("*").eq("id", id).maybeSingle();
    if (t.error) return setErr(lmsError(t.error.message));
    if (!t.data) return setErr("This test was not found, or it is not available to you.");
    const tt = t.data as TestRow; setTest(tt);
    const c = await supabase.from("classes").select("name").eq("id", tt.class_id).maybeSingle(); setCname(c.data?.name ?? "");
    if (profile.account_type === "teacher") {
      const [q, a] = await Promise.all([supabase.from("lms_questions").select("*").eq("test_id", id).order("position"), supabase.from("lms_attempts").select("*").eq("test_id", id).order("created_at", { ascending: false })]);
      setQuestions((q.data ?? []) as QuestionRow[]); const at = (a.data ?? []) as AttemptRow[]; setAttempts(at);
      if (at.length) { const p = await supabase.from("profiles").select("id,full_name,username").in("id", Array.from(new Set(at.map(x => x.student_id)))); setPeople((p.data ?? []) as PersonRow[]); }
    } else {
      const a = await supabase.from("lms_attempts").select("*").eq("test_id", id).eq("student_id", profile.id).maybeSingle(); setMine((a.data ?? null) as AttemptRow | null);
    }
  }, [id, profile]);
  useEffect(() => { void load(); }, [load]);

  async function submit() {
    if (!supabase || busy) return; setBusy(true); setAsk(false);
    const { data, error: er } = await supabase.rpc("lms_submit_test", { p_test: id, p_answers: answers });
    setBusy(false);
    if (er) { toast(/already submitted/.test(er.message) ? "You have already submitted this test." : lmsError(er.message), "bad"); void load(); return; }
    setResult(data as Result); setLeft(null); toast("Test submitted.", "ok"); void load();
  }
  submitRef.current = () => { void submit(); };
  useEffect(() => {
    if (left === null || result) return;
    if (left <= 0) { toast("Time is up. Your answers were submitted.", "info"); submitRef.current(); return; }
    const t = setTimeout(() => setLeft(l => (l === null ? l : l - 1)), 1000); return () => clearTimeout(t);
  }, [left, result]); // eslint-disable-line react-hooks/exhaustive-deps

  if (error) return <main><div className="msg bad" role="alert">{error}</div></main>;
  if (err) return <main className="stack"><div className="msg bad" role="alert">{err}</div><Link href="/tests"><button className="ghost">Back to tests</button></Link></main>;
  if (loading || !profile || !test) return <main className="stack" aria-busy="true"><div className="skeleton" style={{ height: 120 }} /><div className="skeleton" style={{ height: 260 }} /></main>;
  const teacher = profile.account_type === "teacher";

  /* ---------------- teacher ---------------- */
  if (teacher) {
    const scores = attempts.map(a => a.percent); const who = (sid: string) => people.find(p => p.id === sid);
    const toggle = async () => {
      if (!supabase) return;
      if (test.status === "draft" && questions.length === 0) return toast("Add at least one question before publishing.", "bad");
      const next = test.status === "published" ? "draft" : "published";
      const { error: er } = await supabase.from("lms_tests").update({ status: next }).eq("id", test.id);
      if (er) return toast(lmsError(er.message), "bad"); toast(next === "published" ? "Test published." : "Test moved back to draft. Students can no longer open it.", "ok"); void load();
    };
    const remove = async () => {
      if (!supabase) return; setBusy(true); const { error: er } = await supabase.from("lms_tests").delete().eq("id", test.id); setBusy(false);
      if (er) { setDel(false); return toast(lmsError(er.message), "bad"); } toast("Test deleted.", "ok"); router.replace("/tests");
    };
    return (
      <main className="stack" style={{ gap: "1.1rem" }}>
        <div className="crumbs"><Link href="/tests">Tests</Link><span aria-hidden>/</span><Link href={`/classes/${test.class_id}`}>{cname || "Class"}</Link><span aria-hidden>/</span><span>{test.title}</span></div>
        <section className="card stack">
          <div className="spread"><div className="page-head"><h1>{test.title}</h1><p>{cname} · {questions.length} {questions.length === 1 ? "question" : "questions"} · {test.duration_minutes ? `${test.duration_minutes} min` : "No time limit"} · Created {fmtDate(test.created_at)}</p></div>
            <span className={`tag ${test.status === "published" ? "ok" : "warn"}`}>{test.status === "published" ? "Published" : "Draft"}</span></div>
          {test.description && <p className="muted">{test.description}</p>}
          <div className="row">
            <button onClick={toggle}>{test.status === "published" ? <><EyeOff size={18} aria-hidden />Unpublish</> : <><Eye size={18} aria-hidden />Publish</>}</button>
            <button className="ghost" onClick={() => setDel(true)}><Trash2 size={18} aria-hidden />Delete test</button>
          </div>
          {attempts.length > 0 && <small>Questions cannot be edited after students have submitted. Create a new test to change them.</small>}
        </section>
        <section className="grid" aria-label="Summary">
          {[["Submissions", attempts.length], ["Average score", attempts.length ? `${avg(scores)}%` : "None yet"], ["Highest", attempts.length ? `${Math.max(...scores)}%` : "None yet"], ["Lowest", attempts.length ? `${Math.min(...scores)}%` : "None yet"]].map(([l, v]) => (
            <div className="card" key={String(l)}><div className="stat">{v}</div><small>{l}</small></div>))}
        </section>
        <div className="tabs-inline" role="tablist" aria-label="Test sections">
          <button role="tab" aria-selected={tab === "results"} onClick={() => setTab("results")}>Results ({attempts.length})</button>
          <button role="tab" aria-selected={tab === "questions"} onClick={() => setTab("questions")}>Questions ({questions.length})</button>
        </div>
        {tab === "results" ? (attempts.length === 0 ? <div className="card empty"><p>{test.status === "published" ? "No submissions yet." : "Publish this test so students can take it."}</p></div> : (
          <div className="card table-wrap" style={{ padding: 0 }}><table><thead><tr><th>Student</th><th>Score</th><th>Percent</th><th>Rating</th><th>Submitted</th></tr></thead>
            <tbody>{attempts.map(a => { const v = verdict(a.percent); return (<tr key={a.id}><td><b>{who(a.student_id)?.full_name ?? "Student"}</b><br /><small>{who(a.student_id) ? `@${who(a.student_id)?.username}` : ""}</small></td><td>{a.score} / {a.total}</td><td style={{ fontWeight: 600 }}>{a.percent}%</td><td><span className={`tag ${v.tone}`}>{v.label}</span></td><td className="muted">{fmtDate(a.created_at)}</td></tr>); })}</tbody></table></div>))
          : (questions.length === 0 ? <div className="card empty"><p>This test has no questions.</p></div> : <div className="stack">{questions.map((q, i) => (
            <div className="qcard" key={q.id}><b>{i + 1}. {q.prompt}</b>{q.options.map((o, n) => <div key={n} className="row" style={{ gap: ".4rem" }}>{n === q.correct_index ? <CheckCircle2 size={18} color="var(--gf-success)" aria-label="Correct answer" /> : <span style={{ width: 18 }} />}<span style={{ fontWeight: n === q.correct_index ? 650 : 400 }}>{o}</span></div>)}</div>))}</div>)}
        <ConfirmModal open={del} onClose={() => setDel(false)} onConfirm={remove} busy={busy} danger title="Delete this test?" description="The test, its questions and all student results for it are permanently deleted." confirmLabel="Delete test" />
      </main>
    );
  }

  /* ---------------- student ---------------- */
  async function start() {
    if (!supabase || !test) return; setStarting(true);
    const { data, error: er } = await supabase.rpc("lms_test_questions", { p_test: id }); setStarting(false);
    if (er) return toast(lmsError(er.message), "bad");
    const list = (data ?? []) as StudentQuestion[]; if (!list.length) return toast("This test has no questions yet.", "bad");
    setSq(list); setAnswers({}); setLeft(test.duration_minutes ? test.duration_minutes * 60 : null);
  }
  const header = (
    <>
      <div className="crumbs"><Link href="/tests">Tests</Link><span aria-hidden>/</span><Link href={`/classes/${test.class_id}`}>{cname || "Class"}</Link></div>
      <div className="page-head"><h1>{test.title}</h1><p>{cname}</p></div>
    </>
  );

  if (result || (mine && !sq)) {
    const pct = result ? result.percent : mine!.percent; const sc = result ? result.score : mine!.score; const tot = result ? result.total : mine!.total; const v = verdict(pct);
    return (
      <main className="stack" style={{ gap: "1.1rem", maxWidth: 820 }}>
        {header}
        <section className="card" style={{ display: "flex", gap: "1.5rem", alignItems: "center", flexWrap: "wrap" }}>
          <Ring value={pct} size={150} label="Score" />
          <div className="stack"><h2>You scored {sc} out of {tot}</h2><span className={`tag ${v.tone}`} style={{ justifySelf: "start" }}>{v.label}</span>
            <small>{mine ? `Submitted ${fmtDate(mine.created_at)}. ` : ""}Each test can be submitted once.</small></div>
        </section>
        {result && sq && (<section className="stack" aria-label="Answer review"><h3>Review</h3>{sq.map((q, i) => { const r = result.review.find(x => x.question_id === q.id); const ok = r && r.selected === r.correct; return (
          <div className="qcard" key={q.id}><div className="row" style={{ gap: ".4rem", alignItems: "flex-start" }}>{ok ? <CheckCircle2 size={20} color="var(--gf-success)" aria-label="Correct" /> : <XCircle size={20} color="var(--gf-error)" aria-label="Incorrect" />}<b>{i + 1}. {q.prompt}</b></div>
            <small>Your answer: {r && r.selected !== null ? q.options[r.selected] : "No answer"}</small>{!ok && r && <small>Correct answer: {q.options[r.correct]}</small>}</div>); })}</section>)}
        <div><Link href={`/classes/${test.class_id}`}><button className="ghost">Back to class</button></Link></div>
      </main>
    );
  }

  if (!sq) return (
    <main className="stack" style={{ gap: "1.1rem", maxWidth: 820 }}>
      {header}
      <section className="card stack">
        {test.description && <p>{test.description}</p>}
        <p className="muted"><Clock size={16} aria-hidden style={{ verticalAlign: "-3px" }} /> {test.duration_minutes ? `${test.duration_minutes} minutes. The test submits itself when time runs out.` : "No time limit."}</p>
        <p className="muted">You can submit this test once. Unanswered questions count as incorrect.</p>
        <div><button onClick={start} disabled={starting} aria-busy={starting || undefined}>Start test</button></div>
      </section>
    </main>
  );

  const unanswered = sq.filter(q => answers[q.id] === undefined).length;
  return (
    <main className="stack" style={{ gap: "1.1rem", maxWidth: 820 }}>
      {header}
      <div className="card spread" style={{ position: "sticky", top: "calc(var(--gf-top-h) + 4px)", zIndex: 5 }}>
        <span>{sq.length - unanswered} of {sq.length} answered</span>
        {left !== null && <span className={`tag ${left <= 60 ? "bad" : ""}`} role="timer" aria-label="Time remaining"><Clock size={14} aria-hidden style={{ marginInlineEnd: 4 }} />{clock(Math.max(0, left))}</span>}
      </div>
      {sq.map((q, i) => (
        <fieldset className="qcard" key={q.id} style={{ margin: 0 }}>
          <legend style={{ fontWeight: 650, padding: 0 }}>{i + 1}. {q.prompt}</legend>
          {q.options.map((o, n) => (
            <label key={n} style={{ display: "flex", gap: ".6rem", alignItems: "center", fontWeight: 450, padding: ".5rem .6rem", border: "1px solid var(--gf-line)", borderRadius: "var(--gf-r-md)", background: answers[q.id] === n ? "var(--gf-light)" : "var(--gf-surface)", cursor: "pointer" }}>
              <input type="radio" name={`q-${q.id}`} checked={answers[q.id] === n} onChange={() => setAnswers(a => ({ ...a, [q.id]: n }))} /><span>{o}</span>
            </label>))}
        </fieldset>))}
      <div className="row" style={{ justifyContent: "flex-end" }}><button onClick={() => (unanswered ? setAsk(true) : void submit())} disabled={busy} aria-busy={busy || undefined}>Submit test</button></div>
      <Modal open={ask} onClose={() => setAsk(false)} title="Submit with unanswered questions?" description={`You have ${unanswered} unanswered ${unanswered === 1 ? "question" : "questions"}. They will count as incorrect and you cannot retake this test.`}>
        <div className="actions"><button className="ghost" onClick={() => setAsk(false)} data-autofocus>Keep working</button><button onClick={() => void submit()}>Submit now</button></div>
      </Modal>
    </main>
  );
}
