# DevDigest — root map (CLAUDE.md)

Local-first AI PR reviewer. **This repo is a course STARTER**: it does ONE thing end to end
(import a PR → run an agent review on it). Features in the README "What you build in the course"
table are NOT built yet; the DB schema and `@devdigest/shared` contracts already contain future
tables/types — they sit empty until a lesson fills them.

## Before answering
Before answering a question or starting a task, FIRST search the corresponding `docs/`, `specs/`,
and `INSIGHTS.md` — the relevant package's, plus the root-level ones for repo-wide questions.
They are the source of truth and may already hold the answer, a decision record, or a known
gotcha. Prefer them over inferring from code.

## Stack (top level)
Node ≥22 · pnpm ≥10 · Postgres + pgvector (Docker only) · TypeScript ESM · no dev build (tsx / Next).
Per-package stacks live in each module's CLAUDE.md.

## Layout — where what lives
| Folder | Package | Role | Port |
|--------|---------|------|------|
| `server/` | @devdigest/api | Fastify API + Drizzle/Postgres + adapters + repo-intel | 3001 |
| `client/` | @devdigest/web | Next.js 15 studio UI | 3000 |
| `reviewer-core/` | @devdigest/reviewer-core | pure engine: diff→prompt→LLM→grounded findings | — |
| `e2e/` | @devdigest/e2e | deterministic agent-browser flows | — |

No monorepo workspace: cross-package code is shared via tsconfig path aliases. Shared Zod
contracts are VENDORED at `server/src/vendor/shared` (and copied into `client/src/vendor`).

## Run / test
- Boot everything: `./scripts/dev.sh` (Postgres + API :3001 + web :3000, migrates + seeds).
- Migrations are NOT applied on boot → `cd server && pnpm db:migrate`.
- Tests per package: `pnpm test` (suites split by filename: `*.it.test.ts` = DB-backed). See `TESTING.md`.

## Global do-not-touch
- `@devdigest/shared` contracts are APPEND-ONLY — add files; never edit the existing barrels.
- Change the DB via NEW migrations only; never edit files in `server/src/db/migrations/`.
- Secrets live in `~/.devdigest/secrets.json` (mode 0600) via SecretsProvider — never commit keys.
- Never `docker compose down -v` on your dev DB (it drops every imported repo/review).

## Read when…
- Working inside a package → read that package's `CLAUDE.md` (auto-loads by location).
- Need the end-to-end flow / architecture → `README.md` (root; has the diagrams).
- Touching tests or CI → `TESTING.md`.
- Reviewer prompt / model references → `docs/agent-prompts/`.

<!-- References only (no @import). Keep this a MAP, ≤100 lines. -->
