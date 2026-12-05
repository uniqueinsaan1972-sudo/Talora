/** Types and small helpers shared by the classes and tests pages. */
export type ClassRow = { id: string; teacher_id: string; name: string; subject: string | null; description: string | null; join_code: string; archived: boolean; created_at: string };
export type TestRow = { id: string; class_id: string; title: string; description: string | null; duration_minutes: number | null; status: "draft" | "published"; created_at: string };
export type QuestionRow = { id: string; test_id: string; position: number; prompt: string; options: string[]; correct_index: number };
export type StudentQuestion = { id: string; position: number; prompt: string; options: string[] };
export type AttemptRow = { id: string; test_id: string; student_id: string; score: number; total: number; percent: number; created_at: string };
export type PersonRow = { id: string; full_name: string; username: string };

export const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
export const verdict = (percent: number): { label: string; tone: "ok" | "warn" | "bad" } => percent >= 70 ? { label: "Strong", tone: "ok" } : percent >= 50 ? { label: "Fair", tone: "warn" } : { label: "Needs work", tone: "bad" };
export const avg = (xs: number[]) => xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0;
