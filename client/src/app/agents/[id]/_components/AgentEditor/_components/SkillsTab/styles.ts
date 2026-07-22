import type { CSSProperties } from "react";

/** Co-located styles for the Skills tab (attach/detach/reorder skills). */
export const s = {
  wrap: { maxWidth: 760 } satisfies CSSProperties,
  header: { display: "flex", alignItems: "center", marginBottom: 12 } satisfies CSSProperties,
  h2: { fontSize: 18, fontWeight: 700, flex: 1 } satisfies CSSProperties,
  count: { fontSize: 13, color: "var(--text-secondary)" } satisfies CSSProperties,
  filterInput: {
    width: "100%",
    padding: "8px 12px",
    borderRadius: 7,
    border: "1px solid var(--border-strong)",
    background: "var(--bg-elevated)",
    color: "var(--text-primary)",
    fontSize: 13,
    marginBottom: 8,
  } satisfies CSSProperties,
  hint: { fontSize: 12, color: "var(--text-muted)", marginBottom: 14 } satisfies CSSProperties,
  row: (attached: boolean): CSSProperties => ({
    display: "flex",
    alignItems: "center",
    gap: 10,
    padding: "8px 10px",
    borderRadius: 6,
    border: "1px solid var(--border)",
    marginBottom: 6,
    background: attached ? "var(--bg-elevated)" : "transparent",
  }),
  handle: { cursor: "grab", color: "var(--text-muted)", width: 14, textAlign: "center" } satisfies CSSProperties,
  handleSpacer: { width: 14 } satisfies CSSProperties,
  name: { flex: 1 } satisfies CSSProperties,
  arrows: { display: "flex", gap: 2 } satisfies CSSProperties,
} as const;
