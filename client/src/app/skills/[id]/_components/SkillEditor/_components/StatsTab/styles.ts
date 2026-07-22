import type { CSSProperties } from "react";

/** Co-located styles for StatsTab. */
export const s = {
  tilesRow: { display: "flex", gap: 12, marginBottom: 20 } satisfies CSSProperties,
  tile: {
    flex: 1,
    padding: "10px 12px",
    borderRadius: 7,
    background: "var(--bg-surface)",
    border: "1px solid var(--border)",
  } satisfies CSSProperties,
  tileLabel: { fontSize: 12, color: "var(--text-muted)", fontWeight: 600 } satisfies CSSProperties,
  tileVal: { fontSize: 16, fontWeight: 700, marginTop: 4 } satisfies CSSProperties,
  sectionTitle: { fontSize: 14, fontWeight: 600, marginBottom: 10 } satisfies CSSProperties,
  empty: { fontSize: 13, color: "var(--text-muted)" } satisfies CSSProperties,
  row: {
    display: "flex",
    alignItems: "center",
    padding: "8px 0",
    borderBottom: "1px solid var(--border)",
  } satisfies CSSProperties,
  rowName: { flex: 1, fontSize: 13 } satisfies CSSProperties,
  disabledTag: { fontSize: 12, color: "var(--text-muted)", marginRight: 10 } satisfies CSSProperties,
  openBtn: {
    fontSize: 12,
    color: "var(--accent)",
    background: "none",
    border: "none",
    cursor: "pointer",
  } satisfies CSSProperties,
} as const;
