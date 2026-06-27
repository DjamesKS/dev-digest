# reviewer-core/ — @devdigest/reviewer-core (CLAUDE.md)

The PURE review engine: diff → prompt → LLM → grounded findings. No DB, GitHub, or filesystem;
the only side effect is the INJECTED `LLMProvider`. The server consumes it as TypeScript SOURCE
via a tsconfig path alias; the package never emits JS.

## Before answering
Before answering or changing code in this package, FIRST search this package's `docs/`, `specs/`,
and `INSIGHTS.md` (then the root-level ones). Treat them as the source of truth before inferring
from code — they may already hold the answer, a prior decision, or a known gotcha.

## Stack additions
`openai` SDK shape · `zod`. Public API exported from `src/index.ts`; contracts come from
`@devdigest/shared`.

## Commands
`pnpm test` (vitest — hermetic, stubbed `LLMProvider`, no keys/network) ·
`pnpm typecheck` (doubles as `build`; emits NO JS).

## Conventions / gotchas
- Stay PURE: no I/O beyond `input.llm`. Persistence, SSE, fetching, and context resolution stay in
  the caller (the server).
- The grounding gate is MANDATORY: a finding that doesn't cite a real diff line is dropped
  (`src/grounding.ts`). The score is recomputed from surviving findings — never trust the model's number.
- Prompt-injection defense is ONE shared rule: `INJECTION_GUARD` in `src/prompt.ts`. Do NOT add
  keyword-scanning of untrusted text (a denylist only catches one phrasing).
- Optional prompt slots (`skills`, `memory`, `specs`, `callers`, `repoMap`) are OMITTED when empty —
  preserve that "absent section = no behaviour change" contract.

## Read when…
- Pipeline overview → `README.md`
- Engine entry point → `src/review/run.ts` · prompt assembly → `src/prompt.ts` · grounding → `src/grounding.ts`
- Design notes → `docs/` · Specs → `specs/` · Past gotchas → `INSIGHTS.md`
