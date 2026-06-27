# client/ — @devdigest/web (CLAUDE.md)

Next.js 15 studio UI: import repos, browse PRs, run & read reviews, author agents. Port 3000.
App Router + React Server/Client components; data via TanStack Query over the Fastify API.

## Before answering
Before answering or changing code in this package, FIRST search this package's `docs/`, `specs/`,
and `INSIGHTS.md` (then the root-level ones). Treat them as the source of truth before inferring
from code — they may already hold the answer, a prior decision, or a known gotcha.

## Stack additions
Next.js 15 (App Router) · React 19 · TanStack Query · `next-intl` · Tailwind v4 · recharts ·
mermaid · react-markdown.

## Commands
`pnpm dev` (:3000) · `pnpm test` (vitest + jsdom, `fetch` mocked — no API needed) · `pnpm typecheck`.

## Conventions / gotchas
- All data access goes through `src/lib/hooks/*` → `src/lib/api.ts`. API base is
  `NEXT_PUBLIC_API_BASE` (default `http://localhost:3001`). Don't `fetch` the API ad hoc in components.
- Pages (`src/app/**/page.tsx`) are thin; feature logic sits in colocated `_components/<Name>/`,
  each with its own `*.test.tsx`.
- i18n strings live in `messages/<locale>/*.json` (next-intl) — no hardcoded UI copy.
- UI primitives are vendored in `src/vendor/ui` (@devdigest/ui); shared contracts in `src/vendor/shared`.
- Component tests need neither API nor browser (fetch mocked); real browser journeys live in `e2e/`.

## Read when…
- UI route map → `README.md`
- Data fetching / hooks → `src/lib/api.ts` + `src/lib/hooks/`
- Design notes → `docs/` · Specs → `specs/` · Past gotchas → `INSIGHTS.md`
