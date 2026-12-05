import Link from "next/link";
import Logo from "./Logo";
import { LEGAL, legalIncomplete } from "../lib/legal";

/** Shared frame for the Privacy Policy and Terms pages. */
export default function LegalShell({ title, other, children }: { title: string; other: { href: string; label: string }; children: React.ReactNode }) {
  return (
    <div className="legal">
      <Logo size={40} href="/" />
      <h1 style={{ marginTop: "1.5rem" }}>{title}</h1>
      {legalIncomplete && <div className="msg" role="note" style={{ marginTop: "1rem" }}><b>Draft.</b> The operator details below (name, contact email, governing country, effective date) have not been filled in yet. Edit <code>apps/web/lib/legal.ts</code> before launch.</div>}
      <p><b>Operator:</b> {LEGAL.operatorName || "[operator name not set]"} · <b>Contact:</b> {LEGAL.contactEmail || "[contact email not set]"} · <b>Effective:</b> {LEGAL.effectiveDate || "[date not set]"}</p>
      {children}
      <p style={{ marginTop: "2rem" }}><Link href={other.href}>{other.label}</Link> · <Link href="/">Back to GradeFlow</Link></p>
    </div>
  );
}
