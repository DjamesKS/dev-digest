import type { CSSProperties } from "react";

/** Co-located styles for the PR-list FINDINGS cell + its hover preview card. */
export const s = {
  cell: { display: "flex", alignItems: "center" } satisfies CSSProperties,
  muted: { color: "var(--text-muted)" } satisfies CSSProperties,
  // Portaled to <body> + position:fixed so the table card's `overflow:hidden`
  // can't clip it; coordinates come from the cell's bounding rect.
  card: {
    position: "fixed",
    zIndex: 1000,
    maxHeight: "min(60vh, 440px)",
    overflowY: "auto",
    background: "var(--bg-elevated)",
    border: "1px solid var(--border-strong)",
    borderRadius: 10,
    boxShadow: "0 12px 32px rgba(0, 0, 0, 0.45)",
    padding: 14,
  } satisfies CSSProperties,
  cardHeader: {
    display: "flex",
    alignItems: "center",
    gap: 7,
    fontSize: 12.5,
    fontWeight: 600,
    color: "var(--text-muted)",
    paddingBottom: 10,
    marginBottom: 12,
    borderBottom: "1px solid var(--border)",
  } satisfies CSSProperties,
  list: { display: "flex", flexDirection: "column", gap: 16 } satisfies CSSProperties,
  row: { display: "flex", flexDirection: "column", gap: 5 } satisfies CSSProperties,
  rowTop: { display: "flex", alignItems: "center", gap: 8 } satisfies CSSProperties,
  title: { fontSize: 13, fontWeight: 600, color: "var(--text-primary)" } satisfies CSSProperties,
  meta: { display: "flex", alignItems: "center", gap: 12 } satisfies CSSProperties,
  fileLink: { fontSize: 12.5, color: "var(--accent-text)" } satisfies CSSProperties,
  rationale: {
    fontSize: 12.5,
    lineHeight: 1.5,
    color: "var(--text-secondary)",
    display: "-webkit-box",
    WebkitLineClamp: 2,
    WebkitBoxOrient: "vertical",
    overflow: "hidden",
  } satisfies CSSProperties,
  more: { fontSize: 12, color: "var(--text-muted)", paddingTop: 2 } satisfies CSSProperties,
} as const;
