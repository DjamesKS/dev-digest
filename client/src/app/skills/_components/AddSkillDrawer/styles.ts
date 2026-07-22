import type { CSSProperties } from "react";

/** Co-located styles for AddSkillDrawer. */
export const s = {
  fileInput: {
    display: "block",
    width: "100%",
    fontSize: 13,
    color: "var(--text-primary)",
    padding: "10px 12px",
    borderRadius: 7,
    border: "1px dashed var(--border-strong)",
    background: "var(--bg-elevated)",
  } satisfies CSSProperties,
  error: {
    fontSize: 13,
    color: "var(--crit)",
    margin: "12px 0",
    lineHeight: 1.5,
  } satisfies CSSProperties,
  footer: { display: "flex", gap: 10, justifyContent: "flex-end" } satisfies CSSProperties,
} as const;
