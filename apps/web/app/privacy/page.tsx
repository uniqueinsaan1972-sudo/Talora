import type { Metadata } from "next";
import LegalShell from "../../components/LegalShell";

export const metadata: Metadata = { title: "Privacy Policy" };
export default function Privacy() {
  return (
    <LegalShell title="Privacy Policy" other={{ href: "/terms", label: "Terms and Conditions" }}>
      <p>This policy explains what personal data GradeFlow collects, why, and the choices you have. It describes how the application works today.</p>
      <h2>Data we collect</h2>
      <ul>
        <li><b>Account data:</b> email address, password (handled by our authentication provider, Supabase, and not readable by us), full name, username and whether you registered as a student or a teacher.</li>
        <li><b>Profile and preferences:</b> explanation language, level, goal, daily study time and display settings.</li>
        <li><b>Learning data:</b> lessons completed, test and exam attempts and scores, experience points, streaks and daily activity.</li>
        <li><b>Classroom data:</b> classes a teacher creates, classes a student joins, tests, questions, and each student&apos;s submitted answers and scores.</li>
        <li><b>On your device:</b> interface settings, lessons downloaded for offline use and a queue of lessons finished offline, kept in your browser storage.</li>
      </ul>
      <h2>Why we use it</h2>
      <ul><li>To create and secure your account and keep you signed in.</li><li>To save your progress and show it back to you.</li><li>To let teachers run classes and tests and see their students&apos; results.</li><li>To grade tests on the server so answer keys stay private.</li></ul>
      <h2>Who can see your data</h2>
      <ul>
        <li>Your learning records are visible to you.</li>
        <li>A teacher can see the name and test results of students who joined that teacher&apos;s classes. A student can see the name of the teacher of a class they joined.</li>
        <li>Administrators of the service can view profile records for support and moderation.</li>
        <li>We do not sell personal data and we do not show advertising.</li>
      </ul>
      <h2>Where it is stored</h2>
      <p>Account, learning and classroom data is stored with Supabase. The website is hosted on Vercel. Each service processes data on our behalf under its own terms. Urdu and Hindi interface fonts load from Google Fonts, which may receive your IP address when they load.</p>
      <h2>Retention and deletion</h2>
      <p>We keep your data while your account exists. To delete your account and the data linked to it, email the contact address above. Deleting a teacher account also deletes that teacher&apos;s classes, tests and the results stored with them.</p>
      <h2>Your rights</h2>
      <p>Depending on where you live you may have the right to access, correct, export or delete your data, and to object to certain processing. Contact us using the address above.</p>
      <h2>Children</h2>
      <p>GradeFlow is not directed to children under 13. If you believe a child has given us personal data, contact us and we will remove it. Teachers are responsible for having any permission their school requires before asking students to use the service.</p>
      <h2>Changes</h2>
      <p>If we change this policy we will update the effective date on this page.</p>
    </LegalShell>
  );
}
