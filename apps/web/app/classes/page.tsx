"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, KeyRound, School, Users, ArrowRight } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useProfile, lmsError } from "../../lib/auth";
import type { ClassRow, PersonRow } from "../../lib/lms";
import Modal from "../../components/ui/Modal";
import { useToast } from "../../components/ui/Toast";

type Info = { classes: ClassRow[]; counts: Record<string, number>; teachers: PersonRow[] };

export default function Classes() {
  const { profile, loading, error } = useProfile(); const toast = useToast();
  const [info, setInfo] = useState<Info | null>(null); const [err, setErr] = useState("");
  const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ name: "", subject: "", description: "" }); const [code, setCode] = useState(""); const [formErr, setFormErr] = useState("");

  const load = useCallback(async () => {
    if (!supabase || !profile) return;
    const cl = await supabase.from("classes").select("*").order("created_at", { ascending: false });
    if (cl.error) return setErr(lmsError(cl.error.message));
    const classes = (cl.data ?? []) as ClassRow[]; const counts: Record<string, number> = {}; let teachers: PersonRow[] = [];
    if (classes.length) {
      if (profile.account_type === "teacher") {
        const m = await supabase.from("class_members").select("class_id").in("class_id", classes.map(c => c.id));
        (m.data ?? []).forEach((r: { class_id: string }) => { counts[r.class_id] = (counts[r.class_id] ?? 0) + 1; });
      } else {
        const t = await supabase.from("profiles").select("id,full_name,username").in("id", Array.from(new Set(classes.map(c => c.teacher_id))));
        teachers = (t.data ?? []) as PersonRow[];
      }
    }
    setInfo({ classes, counts, teachers });
  }, [profile]);
  useEffect(() => { void load(); }, [load]);

  if (error) return <main><div className="msg bad" role="alert">{error}</div></main>;
  if (loading || !profile) return <main className="stack" aria-busy="true"><div className="skeleton" style={{ height: 70 }} /><div className="skeleton" style={{ height: 200 }} /></main>;
  const teacher = profile.account_type === "teacher";

  async function createClass(e: React.FormEvent) {
    e.preventDefault(); setFormErr("");
    if (!supabase || !profile) return;
    if (!form.name.trim()) return setFormErr("Enter a class name.");
    setBusy(true);
    const { error: er } = await supabase.from("classes").insert({ teacher_id: profile.id, name: form.name.trim(), subject: form.subject.trim() || null, description: form.description.trim() || null });
    setBusy(false);
    if (er) return setFormErr(lmsError(er.message));
    setOpen(false); setForm({ name: "", subject: "", description: "" }); toast("Class created. Share its code with your students.", "ok"); void load();
  }
  async function join(e: React.FormEvent) {
    e.preventDefault(); setFormErr("");
    if (!supabase) return;
    if (code.trim().length < 4) return setFormErr("Enter the class code your teacher gave you.");
    setBusy(true);
    const { error: er } = await supabase.rpc("join_class", { p_code: code.trim() });
    setBusy(false);
    if (er) return setFormErr(/invalid class code/.test(er.message) ? "That code does not match an active class. Check it and try again." : lmsError(er.message));
    setOpen(false); setCode(""); toast("You joined the class.", "ok"); void load();
  }
  const tname = (id: string) => info?.teachers.find(t => t.id === id)?.full_name ?? "";

  return (
    <main className="stack" style={{ gap: "1.1rem" }}>
      <div className="spread">
        <div className="page-head"><h1>Classes</h1><p>{teacher ? "Create classes, share the class code and manage tests for each one." : "Classes you have joined. Ask your teacher for a class code to join another."}</p></div>
        <button onClick={() => { setFormErr(""); setOpen(true); }}>{teacher ? <><Plus size={18} aria-hidden />New class</> : <><KeyRound size={18} aria-hidden />Join a class</>}</button>
      </div>
      {err && <div className="msg bad" role="alert">{err}</div>}
      {!info && !err && <div className="cards">{[0, 1, 2].map(i => <div key={i} className="skeleton" style={{ height: 150 }} />)}</div>}
      {info && info.classes.length === 0 && (
        <div className="card empty"><School size={40} aria-hidden /><h3>{teacher ? "You have no classes yet" : "You have not joined a class yet"}</h3>
          <p>{teacher ? "Create a class to get a code that students use to join." : "Enter the code your teacher shared to join your first class."}</p>
          <button onClick={() => { setFormErr(""); setOpen(true); }}>{teacher ? "Create a class" : "Join with a code"}</button></div>)}
      {info && info.classes.length > 0 && (
        <div className="cards">
          {info.classes.map(c => (
            <Link key={c.id} href={`/classes/${c.id}`} style={{ textDecoration: "none", color: "inherit" }}>
              <div className="card class-card lift">
                <div className="band" aria-hidden />
                <div className="spread"><h3>{c.name}</h3>{c.archived && <span className="tag warn">Archived</span>}</div>
                <small>{c.subject || "No subject"}</small>
                {c.description && <p className="muted" style={{ fontSize: ".92rem" }}>{c.description.length > 110 ? c.description.slice(0, 110) + "…" : c.description}</p>}
                <div className="spread">
                  {teacher ? <small><Users size={14} aria-hidden style={{ verticalAlign: "-2px" }} /> {info.counts[c.id] ?? 0} {(info.counts[c.id] ?? 0) === 1 ? "student" : "students"}</small> : <small>Teacher: {tname(c.teacher_id) || "unknown"}</small>}
                  {teacher ? <span className="code" aria-label={`Class code ${c.join_code}`}>{c.join_code}</span> : <ArrowRight size={16} aria-hidden />}
                </div>
              </div>
            </Link>))}
        </div>)}

      <Modal open={open} onClose={() => setOpen(false)} title={teacher ? "New class" : "Join a class"} description={teacher ? "Students join with the code that is created for this class." : "Enter the code your teacher gave you."}>
        {teacher ? (
          <form className="stack" onSubmit={createClass}>
            <label>Class name<input data-autofocus required maxLength={80} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
            <label>Subject (optional)<input maxLength={60} value={form.subject} onChange={e => setForm({ ...form, subject: e.target.value })} /></label>
            <label>Description (optional)<textarea maxLength={500} value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
            {formErr && <div className="msg bad" role="alert">{formErr}</div>}
            <div className="actions"><button type="button" className="ghost" onClick={() => setOpen(false)}>Cancel</button><button disabled={busy} aria-busy={busy || undefined}>Create class</button></div>
          </form>
        ) : (
          <form className="stack" onSubmit={join}>
            <label>Class code<input data-autofocus required maxLength={12} autoCapitalize="characters" autoComplete="off" value={code} onChange={e => setCode(e.target.value.toUpperCase())} /></label>
            {formErr && <div className="msg bad" role="alert">{formErr}</div>}
            <div className="actions"><button type="button" className="ghost" onClick={() => setOpen(false)}>Cancel</button><button disabled={busy} aria-busy={busy || undefined}>Join class</button></div>
          </form>)}
      </Modal>
    </main>
  );
}
