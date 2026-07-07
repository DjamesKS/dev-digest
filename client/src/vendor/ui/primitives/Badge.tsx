import React from "react";
import { Icon, type IconName } from "../icons";
import { SEV, CAT, type Severity, type Category } from "./tokens";

export function Badge({
  children,
  color = "var(--text-secondary)",
  bg = "var(--bg-hover)",
  icon,
  dot,
  mono,
  style,
}: {
  children?: React.ReactNode;
  color?: string;
  bg?: string;
  icon?: IconName;
  dot?: boolean;
  mono?: boolean;
  style?: React.CSSProperties;
}) {
  const I = icon ? Icon[icon] : null;
  return (
    <span
      className={mono ? "mono" : undefined}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: "2px 10px",
        borderRadius: 5,
        fontSize: 12,
        fontWeight: 600,
        color,
        background: bg,
        letterSpacing: mono ? 0 : "0.01em",
        lineHeight: 1.4,
        whiteSpace: "nowrap",
        ...style,
      }}
    >
      {dot && (
        <span style={{ width: 6, height: 6, borderRadius: 99, background: color }} />
      )}
      {I && <I size={12} />}
      {children}
    </span>
  );
}

/** Severity badge — always icon + label (WCAG AA: never color alone). */
export function SeverityBadge({
  severity,
  count,
  compact,
}: {
  severity: Severity;
  count?: number;
  compact?: boolean;
}) {
  const s = SEV[severity];
  const I = Icon[s.icon];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        padding: compact ? "2px 6px" : "3px 9px",
        borderRadius: 5,
        fontSize: 12,
        fontWeight: 600,
        color: s.c,
        background: s.bg,
        textTransform: "uppercase",
        letterSpacing: "0.04em",
      }}
    >
      <I size={12.5} />
      {compact ? null : s.label}
      {count != null && (
        <span className="tnum" style={{ opacity: 0.85 }}>
          {count}
        </span>
      )}
    </span>
  );
}

/** The three list/timeline severities, in display order (CRITICAL → SUGGESTION). */
const SEVERITY_LEVELS = [
  { key: "critical", severity: "CRITICAL" },
  { key: "warning", severity: "WARNING" },
  { key: "suggestion", severity: "SUGGESTION" },
] as const satisfies ReadonlyArray<{ key: string; severity: Severity }>;

/** Per-severity tally as returned by the API (`PrMeta.findings`). */
export type SeverityTally = { critical: number; warning: number; suggestion: number };

/** One severity icon + count — transparent (no pill); a button when `onClick` is set. */
export function SeverityCount({
  severity,
  count,
  onClick,
  title,
}: {
  severity: Severity;
  count: number;
  onClick?: () => void;
  title?: string;
}) {
  const sev = SEV[severity];
  const I = Icon[sev.icon];
  const base: React.CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: 4,
    fontSize: 12,
    fontWeight: 600,
    color: sev.c,
  };
  const inner = (
    <>
      <I size={12.5} />
      <span className="tnum">{count}</span>
    </>
  );
  if (!onClick) {
    return (
      <span style={base} title={title} aria-label={title ?? `${sev.label}: ${count}`}>
        {inner}
      </span>
    );
  }
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title ?? `${sev.label}: ${count}`}
      style={{ ...base, background: "none", border: "none", padding: 0, font: "inherit", fontWeight: 600, cursor: "pointer" }}
    >
      {inner}
    </button>
  );
}

/** A row of the non-zero severity counts (CRITICAL → WARNING → SUGGESTION). */
export function SeverityCounts({
  counts,
  onClickLevel,
  empty = null,
}: {
  counts: SeverityTally;
  /** When set, each level is clickable (e.g. to filter the timeline by severity). */
  onClickLevel?: (severity: Severity) => void;
  /** Rendered when every level is zero (e.g. the PR-list "—"). */
  empty?: React.ReactNode;
}) {
  const shown = SEVERITY_LEVELS.filter((l) => counts[l.key] > 0);
  if (shown.length === 0) return <>{empty}</>;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 10 }}>
      {shown.map((l) => (
        <SeverityCount
          key={l.key}
          severity={l.severity}
          count={counts[l.key]}
          onClick={onClickLevel ? () => onClickLevel(l.severity) : undefined}
        />
      ))}
    </span>
  );
}

export function CategoryTag({ category }: { category: Category }) {
  const c = CAT[category];
  if (!c) return null;
  const I = Icon[c.icon];
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 5,
        fontSize: 12,
        color: "var(--text-muted)",
        fontWeight: 500,
      }}
    >
      <I size={12} />
      {c.label}
    </span>
  );
}
