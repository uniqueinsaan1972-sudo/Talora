"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase, SETUP_MSG } from "./supabase";

export type Role = "student" | "teacher";
export type Profile = { id: string; full_name: string; username: string; account_type: Role; explain_language: "roman_urdu" | "urdu" | "hindi"; current_level: string; daily_minutes: number | null; email: string };
type Row = { id: string; full_name: string; username: string; account_type?: string; explain_language: Profile["explain_language"]; current_level: string; daily_minutes: number | null };

const toProfile = (r: Row, email: string): Profile => ({ ...r, account_type: r.account_type === "teacher" ? "teacher" : "student", email });

/**
 * Loads the signed-in user's profile. Creates it from the sign-up details saved in this browser if it does not exist yet.
 * select("*") keeps older databases (without the account_type column) working: those users are treated as students.
 */
export async function loadProfile(): Promise<{ profile: Profile | null; error?: string; signedOut?: boolean }> {
  if (!supabase) return { profile: null, error: SETUP_MSG };
  const { data: s } = await supabase.auth.getSession();
  if (!s.session) return { profile: null, signedOut: true };
  const email = s.session.user.email ?? "";
  const first = await supabase.from("profiles").select("*").eq("id", s.session.user.id).maybeSingle();
  if (first.error) return { profile: null, error: first.error.message };
  let row = first.data as Row | null;
  if (!row) {
    const raw = localStorage.getItem("lp_pending_profile");
    if (!raw) return { profile: null, error: "Profile not found. Please create your account again." };
    const ins = await supabase.from("profiles").insert({ id: s.session.user.id, ...JSON.parse(raw) }).select("*").single();
    if (ins.error) return { profile: null, error: "Could not create profile: " + ins.error.message };
    row = ins.data as Row; localStorage.removeItem("lp_pending_profile");
  }
  try { localStorage.setItem("gf_role", row.account_type === "teacher" ? "teacher" : "student"); } catch { /* storage unavailable */ }
  return { profile: toProfile(row, email) };
}

/** React hook: the signed-in profile, redirecting to the sign-in page when signed out. */
export function useProfile(): { profile: Profile | null; loading: boolean; error: string } {
  const router = useRouter(); const [profile, setProfile] = useState<Profile | null>(null); const [loading, setLoading] = useState(true); const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    loadProfile().then(r => { if (!live) return; if (r.signedOut) { router.replace("/"); return; } setProfile(r.profile); setError(r.error ?? ""); setLoading(false); });
    return () => { live = false; };
  }, [router]);
  return { profile, loading, error };
}

/** Friendly message for the case where migration 0009 has not been run yet. */
export const lmsError = (m: string) => /relation .* does not exist|could not find the (table|function)|schema cache|does not exist/i.test(m)
  ? "The classroom tables are missing. Run supabase/migrations/0009_lms.sql in the Supabase SQL Editor, then reload." : m;
