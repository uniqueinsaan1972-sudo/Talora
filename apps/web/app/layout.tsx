import type { Metadata, Viewport } from "next";
import "./globals.css";
import ClientRoot from "../components/ClientRoot";

export const metadata: Metadata = {
  title: { default: "GradeFlow | Learn • Practice • Excel", template: "%s | GradeFlow" },
  description: "GradeFlow brings classes, tests, lessons and progress tracking together for teachers and students.",
  applicationName: "GradeFlow",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "GradeFlow", statusBarStyle: "default" },
};
export const viewport: Viewport = { themeColor: "#1769E8", width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="light">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" /><link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* Urdu and Hindi interface fonts; Latin text uses the self-hosted Inter */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font -- root layout applies to every page; the rule targets the pages router */}
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Nastaliq+Urdu&family=Noto+Sans+Devanagari:wght@400;700&display=swap" />
      </head>
      <body><ClientRoot>{children}</ClientRoot></body>
    </html>
  );
}
