# e2e/ — @devdigest/e2e (CLAUDE.md)

Deterministic browser end-to-end flows for the web app, driven by Vercel **agent-browser**
(Rust + CDP). No Playwright, no LLM, no API key. Each flow is a JSON list of agent-browser
commands run in order by `run.ts`.

## Before answering
Before answering or changing code in this package, FIRST search this package's `docs/`, the flow
specs in `specs/`, and `INSIGHTS.md` (then the root-level ones). Treat them as the source of truth
before inferring from code — they may already hold the answer, a prior decision, or a known gotcha.

## Stack additions
agent-browser CLI (`npm i -g agent-browser && agent-browser install`) · `tsx` runner (`run.ts`).
Flows live in `specs/NN-name.flow.json`.

## Commands
- Hermetic (recommended): `./scripts/e2e.sh` — isolated freshly-seeded stack on alt ports
  (PG :5433, API :3101, web :3100); safe alongside your dev stack.
- Against a running stack: `pnpm test` (only if your dev DB has ONLY the seeded repo).
- `pnpm typecheck`.

## Conventions / gotchas
- Flows target read-only SEEDED data (demo repo `acme/payments-api`, PR #482, seeded agents) so
  nothing triggers a model call.
- Precondition: a freshly-seeded DB. Flows 02/04/05 follow the home redirect to the FIRST repo, so
  they assume the seeded repo is the only one — use the hermetic runner locally.
- Locators are deterministic only (`--url`, `--text`, `find role|text|label`); never the AI `chat` command.
- Assertions ARE the `wait --text` / `wait --url` steps (a non-zero exit fails the step).

## Read when…
- How a flow works + coverage table → `README.md`
- Flow specs → `specs/*.flow.json` · runner → `run.ts`
- Design notes → `docs/` · Past gotchas → `INSIGHTS.md`
