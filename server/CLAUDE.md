# server/ — @devdigest/api (CLAUDE.md)

Fastify API + Drizzle/Postgres (pgvector) + swappable adapters + `repo-intel`. Port 3001. The brain:
imports repos & PRs, indexes repos, stores agents, runs the reviewer.

## Before answering
Before answering or changing code in this package, FIRST search this package's `docs/`, `specs/`,
and `INSIGHTS.md` (then the root-level ones). Treat them as the source of truth before inferring
from code — they may already hold the answer, a prior decision, or a known gotcha.

## Stack additions
Fastify 5 (helmet / cors / rate-limit / `fastify-sse-v2`) · Drizzle ORM · `postgres` · Zod routes
(`fastify-type-provider-zod`) · octokit · simple-git · `@ast-grep/napi` · dependency-cruiser · js-tiktoken.

## Commands
`pnpm dev` (:3001) · `pnpm db:migrate` · `pnpm db:seed` · `pnpm test`
- unit only: `pnpm exec vitest run --exclude '**/*.it.test.ts'`
- integration: `pnpm exec vitest run .it.test` (needs Docker; testcontainers Postgres).

## Conventions / gotchas
- Feature modules are Fastify plugins in `src/modules/<name>/`, registered statically in
  `src/modules/index.ts` (one import + one entry). Add modules there, not via filesystem autoload.
- Adapters resolve through the DI container (`src/platform/container.ts`) and depend on the shared
  port interfaces; tests inject mocks via `ContainerOverrides` (`src/adapters/mocks.ts`).
- Routes are schema-first: declare Zod `params`/`body` → invalid input is 422'd BEFORE the handler.
  Don't hand-roll `Schema.parse(req.body)` in handlers.
- A DB-backed test MUST use the `*.it.test.ts` suffix (keeps the unit/integration split correct).
- Migrations are NOT run on boot. The engine reaps orphaned `running` runs on boot.

## Read when…
- API surface / route map → `README.md`
- Review orchestration (diff load, repo-intel context, persistence, SSE) → `src/modules/reviews/run-executor.ts`
- DI / how adapters & secrets resolve → `src/platform/container.ts`
- repo-intel indexer & facade → `src/modules/repo-intel/README.md`
- Design notes → `docs/` · Specs → `specs/` · Past gotchas → `INSIGHTS.md`
