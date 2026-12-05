"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { supabase } from "../../../lib/supabase";
import { useProfile, lmsError } from "../../../lib/auth";
import type { ClassRow } from "../../../lib/lms";
import { useToast } from "../../../components/ui/Toast";

type Q = { prompt: string; options: string[]; correct: number | null };
const blank = (): Q => ({ prompt: "", options: ["", "", "", ""], correct: null });

export default function NewTest() {
  const { profile, loading, error } = useProfile(); const router = useRouter(); const toast = useToast();
  const [classes, setClasses] = useState<ClassRow[] | null>(null); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const [classId, setClassId] = useState(""); const [title, setTitle] = useState(""); const [desc, setDesc] = useState(""); const [mins, setMins] = useState("");
  const [qs, setQs] = useState<Q[]>([blank()]); const [problem, setProblem] = useState("");

  useEffect(() => { (async () => {
    if (!supabase || !profile || profile.account_type !== "teacher") return;
    const c = await supabase.from("classes").select("*").eq("archived", false).order("created_at", { ascending: false });
    if (c.error) return setErr(lmsError(c.error.message));
    const list = (c.data ?? []) as ClassRow[]; setClasses(list);
    const pre = new URLSearchParams(window.location.search).get("class"); setClassId(list.find(x => x.id === pre)?.id ?? list[0]?.id ?? "");
  })(); }, [profile]);

  if (error) return <main><div className="msg bad" role="alert">{error}</div></main>;
  if (loading || !profile) return <main className="stack" aria-busy="true"><div className="skeleton" style={{ height: 300 }} /></main>;
  if (profile.account_type !== "teacher") return <main className="stack"><div className="msg" role="alert">Only teacher accounts can create tests.</div><Link href="/tests"><button className="ghost">Back to tests</button></Link></main>;
  if (err) return <main><div className="msg bad" role="alert">{err}</div></main>;
  if (!classes) return <main className="stack" aria-busy="true"><div className="skeleton" style={{ height: 300 }} /></main>;
  if (classes.length === 0) return <main className="stack"><div className="card empty"><p>You need an active class before you can create a test.</p><Link href="/classes"><button>Go to classes</button></Link></div></main>;

  const setQ = (i: number, f: (q: Q) => Q) => setQs(prev => prev.map((q, n) => n === i ? f(q) : q));
  function validate(): string {
    if (!classId) return "Choose a class.";
    if (!title.trim()) return "Enter a test title.";
    if (mins && (!/^\d+$/.test(mins) || Number(mins) < 1 || Number(mins) > 240)) return "Duration must be a whole number from 1 to 240 minutes, or left empty.";
    for (let i = 0; i < qs.length; i++) {
      const q = qs[i]; const filled = q.options.filter(o => o.trim());
      if (!q.prompt.trim()) return `Question ${i + 1}: enter the question text.`;
      if (filled.length < 2) return `Question ${i + 1}: provide at least two answer options.`;
      if (q.correct === null || !q.options[q.correct]?.trim()) return `Question ${i + 1}: choose the correct answer.`;
    }
    return "";
  }
  async function save(status: "draft" | "published") {
    const v = validate(); setProblem(v); if (v || !supabase) return;
    setBusy(true);
    const t = await supabase.from("lms_tests").insert({ class_id: classId, title: title.trim(), description: desc.trim() || null, duration_minutes: mins ? Number(mins) : null, status }).select("id").single();
    if (t.error || !t.data) { setBusy(false); return setProblem(lmsError(t.error?.message ?? "Could not save the test.")); }
    const rows = qs.map((q, i) => { // drop empty options and remap the correct index
      const kept = q.options.map((o, idx) => ({ o: o.trim(), idx })).filter(x => x.o);
      return { test_id: t.data.id, position: i, prompt: q.prompt.trim(), options: kept.map(x => x.o), correct_index: kept.findIndex(x => x.idx === q.correct) };
    });
    const ins = await supabase.from("lms_questions").insert(rows);
    if (ins.error) { await supabase.from("lms_tests").delete().eq("id", t.data.id); setBusy(false); return setProblem(lmsError(ins.error.message)); }
    toast(status === "published" ? "Test published. Students in the class can take it now." : "Test saved as a draft.", "ok"); router.replace(`/tests/${t.data.id}`);
  }

  return (
    <main className="stack" style={{ gap: "1.1rem", maxWidth: 820 }}>
      <div className="crumbs"><Link href="/tests">Tests</Link><span aria-hidden>/</span><span>New test</span></div>
      <div className="page-head"><h1>Create a test</h1><p>Multiple choice questions are graded automatically. Students never see the answer key before they submit.</p></div>
      <section className="card stack">
        <div className="form-grid">
          <label>Class<select value={classId} onChange={e => setClassId(e.target.value)}>{classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label>Time limit in minutes (optional)<input inputMode="numeric" value={mins} onChange={e => setMins(e.target.value.replace(/\D/g, ""))} /></label>
        </div>
        <label>Test title<input maxLength={120} value={title} onChange={e => setTitle(e.target.value)} /></label>
        <label>Instructions (optional)<textarea maxLength={500} value={desc} onChange={e => setDesc(e.target.value)} /></label>
      </section>

      {qs.map((q, i) => (
        <section className="qcard" key={i} aria-label={`Question ${i + 1}`}>
          <div className="spread"><h3>Question {i + 1}</h3>{qs.length > 1 && <button className="ghost sm" onClick={() => setQs(prev => prev.filter((_, n) => n !== i))} aria-label={`Remove question ${i + 1}`}><Trash2 size={16} aria-hidden />Remove</button>}</div>
          <label>Question<textarea maxLength={500} value={q.prompt} onChange={e => setQ(i, x => ({ ...x, prompt: e.target.value }))} /></label>
          <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: ".5rem" }}>
            <legend style={{ fontWeight: 550, fontSize: ".9rem", marginBottom: ".35rem" }}>Answer options (select the correct one)</legend>
            {q.options.map((o, n) => (
              <div className="qopt" key={n}>
                <input type="radio" name={`correct-${i}`} checked={q.correct === n} onChange={() => setQ(i, x => ({ ...x, correct: n }))} aria-label={`Mark option ${n + 1} as correct`} />
                <input value={o} maxLength={200} onChange={e => setQ(i, x => ({ ...x, options: x.options.map((v, k) => k === n ? e.target.value : v) }))} aria-label={`Option ${n + 1}`} placeholder={`Option ${n + 1}`} />
                {q.options.length > 2 ? <button className="ghost sm icon-btn" style={{ width: 36 }} aria-label={`Remove option ${n + 1}`} onClick={() => setQ(i, x => ({ ...x, options: x.options.filter((_, k) => k !== n), correct: x.correct === null ? null : x.correct === n ? null : x.correct > n ? x.correct - 1 : x.correct }))}><Trash2 size={16} aria-hidden /></button> : <span />}
              </div>))}
            {q.options.length < 6 && <div><button className="ghost sm" onClick={() => setQ(i, x => ({ ...x, options: [...x.options, ""] }))}><Plus size={16} aria-hidden />Add option</button></div>}
          </fieldset>
        </section>))}
      <div><button className="ghost" onClick={() => setQs(prev => prev.length >= 50 ? prev : [...prev, blank()])} disabled={qs.length >= 50}><Plus size={18} aria-hidden />Add question</button></div>

      {problem && <div className="msg bad" role="alert">{problem}</div>}
      <div className="row" style={{ justifyContent: "flex-end" }}>
        <Link href="/tests"><button className="ghost" type="button">Cancel</button></Link>
        <button className="ghost" disabled={busy} onClick={() => save("draft")}>Save as draft</button>
        <button disabled={busy} aria-busy={busy || undefined} onClick={() => save("published")}>Publish test</button>
      </div>
    </main>
  );
}
