import type { CSSProperties } from "react";

/** Co-located styles for VersionsTab. */
export const s = {
  title: { fontSize: 14, fontWeight: 600 } satisfies CSSProperties,
  note: { fontSize: 12, color: "var(--text-muted)", marginBottom: 4 } satisfies CSSProperties,
  count: { fontSize: 12, color: "var(--text-muted)", marginBottom: 16 } satisfies CSSProperties,
  row: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "10px 0",
    borderBottom: "1px solid var(--border)",
  } satisfies CSSProperties,
  rowDate: { fontSize: 12, color: "var(--text-muted)" } satisfies CSSProperties,
  rowActions: { marginLeft: "auto", display: "flex", gap: 8 } satisfies CSSProperties,
  diffPre: { fontSize: 12, lineHeight: 1.6, whiteSpace: "pre-wrap", margin: 0 } satisfies CSSProperties,
} as const;
