# INSIGHTS — @devdigest/api (server)

Running log of non-obvious lessons, gotchas, and decisions found while working in the server.
Append an entry whenever you learn something the code and README don't already say.

Format per entry: `## YYYY-MM-DD — short title` followed by **What / Why / How to apply**.

## 2026-06-28 — PR-list FINDINGS breakdown reuses the COST "latest batch" window
**What:** `GET /repos/:id/pulls` (`modules/pulls/routes.ts`) now returns `PrMeta.findings` = a `{critical,warning,suggestion}` tally. It's built from the latest review BATCH (all agents from the most recent "Run Review"), using the SAME `BATCH_WINDOW_MS = 60_000` anchor-on-newest grouping the COST column already uses — except COST groups `agent_runs.ranAt` while findings groups `reviews.createdAt`. The pure `rollupSeverities()` helper in `modules/pulls/status.ts` (previously defined + unit-tested but UNUSED) is what does the tally. The score stays the single latest review's; only findings aggregate the batch.
**Why:** The route's old comment said the per-severity breakdown was "intentionally not surfaced on the list". Reversing that looks like it needs a new findings query design, but the batching pattern + the rollup helper were already there — wire them, don't reinvent. `BATCH_WINDOW_MS` is declared once now (above the score/findings rollup) and reused by the cost block below it.
**How to apply:** When adding another per-PR aggregate to the list, mirror this: extend the `reviews` IN-query select, group by the batch window, then one IN-query on the child table keyed by the collected review ids. Reviewed PRs get a zeroed tally (not null); never-reviewed stay null so the UI shows "—".

## 2026-06-27 — Per-run cost is computed end-to-end; surfacing it needs no new model calls
**What:** Every LLM adapter (`adapters/llm/{openai,anthropic}.ts`, OpenRouter via `platform/price-book.ts`) already fills `costUsd` via `estimateCost(model, tokensIn, tokensOut)` (`adapters/llm/pricing.ts`), and `reviewer-core` accumulates it into `ReviewOutcome.costUsd`. Commit `d45ab0d` removed the `agent_runs.cost_usd` column + contract fields for a lab, but the value still arrived at the executor and was simply discarded by `const { tokensIn, tokensOut, grounding } = outcome;` (`modules/reviews/run-executor.ts`).
**Why:** "Add cost" looks like it needs token×price math or extra API calls; it doesn't — the cost is already in `outcome`, the only break was the destructure dropping it.
**How to apply:** To re-surface a removed per-run metric, trace `ReviewOutcome` → `run-executor` first; the data is usually already there. Cost re-add = destructure `costUsd`, pass to `completeAgentRun`, add to trace `stats`, set `null` on the three failure paths (`failAll`, the catch block, `traceFromBuffer`).

## 2026-06-27 — `agent_runs.ran_at` doubles as a review-batch key (no batch id exists)
**What:** A single "Run Review" has no batch/group id. But `runReview` (`modules/reviews/service.ts`) inserts ALL of a batch's `agent_runs` up-front in one synchronous loop via `createAgentRun`, and `ran_at` defaults to `now()` at creation and is never updated on completion. So every run in a batch shares a near-identical `ran_at` (within ms), regardless of how long each agent takes.
**Why:** The PR-list COST column needs "the latest review's runs"; without this, you'd reach for fuzzy timestamp clustering or a schema change. The shared `ran_at` makes the latest batch = runs within a small window (`BATCH_WINDOW_MS = 60_000`) of the PR's max `ran_at` — deterministic, no migration.
**How to apply:** Group co-triggered runs by `ran_at` proximity, not by completion time. See the latest-batch aggregation mirroring the SCORE block in `modules/pulls/routes.ts` (`GET /repos/:id/pulls`).
