import type { Metadata } from "next";
import LegalShell from "../../components/LegalShell";
import { LEGAL } from "../../lib/legal";

export const metadata: Metadata = { title: "Terms and Conditions" };
export default function Terms() {
  return (
    <LegalShell title="Terms and Conditions" other={{ href: "/privacy", label: "Privacy Policy" }}>
      <p>By creating an account or using GradeFlow you agree to these terms. If you do not agree, do not use the service.</p>
      <h2>Your account</h2>
      <ul><li>Provide accurate information and keep your password secure.</li><li>You are responsible for activity under your account.</li><li>You must be at least 13 years old to use GradeFlow.</li><li>Choose Teacher only if you will run classes. Teachers are responsible for the classes, tests and content they create.</li></ul>
      <h2>Acceptable use</h2>
      <ul><li>Do not attempt to access other users&apos; data, bypass test grading or interfere with the service.</li><li>Do not copy or redistribute lesson and test content without permission.</li><li>Do not use automated tools to create accounts or collect data.</li><li>Do not post unlawful, abusive or misleading content in class or test material.</li></ul>
      <h2>Content and ownership</h2>
      <p>Lessons, tests, artwork and the GradeFlow name and logo belong to the operator or its licensors. Teachers keep ownership of the tests they write and grant the service permission to store and show them to their classes. You receive a personal, non-transferable licence to use the service.</p>
      <h2>Availability</h2>
      <p>We work to keep GradeFlow available but do not guarantee uninterrupted service. Features may change. Content may contain errors; please report any you find.</p>
      <h2>Suspension and termination</h2>
      <p>We may suspend or close accounts that break these terms. You may stop using the service at any time and request deletion of your account.</p>
      <h2>Liability</h2>
      <p>The service is provided as is. To the extent allowed by law, the operator is not liable for indirect or consequential loss arising from use of the service. Nothing here limits rights you have under law that cannot be excluded.</p>
      <h2>Governing law</h2>
      <p>These terms are governed by the laws of {LEGAL.country || "[country not set]"}.</p>
      <h2>Changes</h2>
      <p>We may update these terms. Continued use after an update means you accept the new version.</p>
    </LegalShell>
  );
}
