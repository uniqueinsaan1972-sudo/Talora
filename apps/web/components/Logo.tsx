import Link from "next/link";

/** GradeFlow logo (the supplied artwork) with a live-text wordmark so it stays sharp at any size. */
export function LogoMark({ size = 40 }: { size?: number }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img className="logo-img" src="/brand/gradeflow-logo.png" alt="" width={size} height={Math.round(size * 0.828)} />;
}

export default function Logo({ size = 40, tagline = true, href = "/dashboard", compact = false }: { size?: number; tagline?: boolean; href?: string | null; compact?: boolean }) {
  const inner = (
    <>
      <LogoMark size={size} />
      {!compact && (
        <span className="brand-text">
          <span className="brand-name">Grade<b>Flow</b></span>
          {tagline && <span className="brand-tag">Learn • Practice • Excel</span>}
        </span>
      )}
    </>
  );
  return href ? <Link href={href} className="brand" aria-label="GradeFlow home">{inner}</Link> : <span className="brand">{inner}</span>;
}
