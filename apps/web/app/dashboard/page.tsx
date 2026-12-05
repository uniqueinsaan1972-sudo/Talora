"use client";
import { useProfile } from "../../lib/auth";
import StudentDashboard from "../../components/dashboard/StudentDashboard";
import TeacherDashboard from "../../components/dashboard/TeacherDashboard";

/** One route, two dashboards: the account type chosen at sign-up decides which one is shown. */
export default function Dashboard() {
  const { profile, loading, error } = useProfile();
  if (error) return <main><div className="msg bad" role="alert">{error}</div></main>;
  if (loading || !profile) return (<main className="stack" aria-busy="true"><div className="skeleton" style={{ height: 190 }} /><div className="grid">{[0, 1, 2, 3].map(i => <div key={i} className="skeleton" style={{ height: 92 }} />)}</div></main>);
  return profile.account_type === "teacher" ? <TeacherDashboard profile={profile} /> : <StudentDashboard profile={profile} />;
}
