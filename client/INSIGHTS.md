# INSIGHTS — @devdigest/web (client)

Running log of non-obvious lessons, gotchas, and decisions found while working in the web client.
Append an entry whenever you learn something the code and README don't already say.

Format per entry: `## YYYY-MM-DD — short title` followed by **What / Why / How to apply**.

## 2026-06-27 — PR-list columns are two parallel structures that must stay in lockstep
**What:** The PR list table (`app/repos/[repoId]/pulls/`) is driven by THREE coupled pieces: `COLUMN_KEYS` (ordered key list) and `GRID` (a CSS `grid-template-columns` string) in `constants.ts`, plus the `PRRow` cells in display order. The header (`page.tsx`) maps `COLUMN_KEYS` over the same `GRID`; `PRRow` renders bare `<div>`s positioned only by grid order.
**Why:** Add a key to `COLUMN_KEYS` without adding a matching track to `GRID` (or a cell to `PRRow` in the same position) and every column silently misaligns — there's no per-cell column binding.
**How to apply:** When adding a PR-list column, edit all three together: `COLUMN_KEYS` (insert key), `GRID` (insert a track at the same index), `PRRow` (insert a cell at the same position), and add the `list.columns.<key>` label to `messages/en/prReview.json`.

## 2026-06-27 — Run cost/token formatters live in RunTraceDrawer/helpers, reused cross-subtree
**What:** `formatCost`/`formatTokens`/`formatSeconds` live in `pulls/[number]/_components/RunTraceDrawer/helpers.ts`. `formatCost` is imported by the timeline (`RunHistory`), the drawer (`TraceBody`), and the PR list (`PRRow` via `../../[number]/_components/RunTraceDrawer/helpers`). Product rule: a run with no cost data renders `"—"`, never `"$0.00"`. `formatCost` does `toFixed(4)` then trims trailing zeros, matching the design's mixed precision (`$0.06`, `$0.014`, `$0.0013`) from one function.
**Why:** Cost shows on three screens across two route subtrees; there's no `src/lib` format util, so they all reach into the drawer helpers (PRRow already did this for `relativeTime`/`sizeOf` from `pulls/helpers`).
**How to apply:** Reuse `formatCost` from RunTraceDrawer/helpers rather than re-implementing; keep the `null → "—"` contract.
