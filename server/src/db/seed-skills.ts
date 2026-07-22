/**
 * Built-in skill BODIES used by the seed (rubric text injected into the
 * "## Skills / rules" prompt section for any agent it is attached to via
 * `agent_skills` — see `reviewer-core/src/prompt.ts`).
 *
 * These mirror the human-readable originals in
 * `docs/agent-prompts/skills/*.md`. Kept in their own file (rather than
 * `seed-prompts.ts`) since a skill body is a focused rubric, not a full
 * reviewer system prompt — the two are assembled together at review time but
 * authored/versioned separately (a skill has its own `skill_versions` row).
 * The DB row is the source of truth at run time; editing a body here only
 * affects freshly seeded workspaces.
 */

export const TEST_QUALITY_RUBRIC_SKILL = `# Test Quality Rubric

When a diff adds or modifies tests, check that they actually exercise the change:

- **Uncovered branches** — every new \`if\`/\`else\`, \`switch\` case, and early return in the
  changed code should have at least one test that hits it. Flag a WARNING when a branch
  added by this diff has no covering test.
- **Missing corner cases** — check for the standard edge cases relevant to the change:
  empty/null/undefined input, zero/negative numbers, a boundary value, and the
  "already in this state" case (e.g. refunding an already-refunded payment). A new test
  file that only covers the happy path is a WARNING, not a pass.
- **Over-mocking** — a test that mocks the exact function/module under test (rather than
  its external dependencies) verifies nothing real. Flag it.
- **Flaky patterns** — real timers/\`setTimeout\`, unseeded randomness, \`Date.now()\`, or
  asserting on exact timing are WARNINGs (flake risk), not CRITICAL.

Only flag issues in tests ADDED OR CHANGED by this diff. Do not review pre-existing test files.`;

export const API_CONTRACT_GUARD_SKILL = `# API Contract Guard

Flag breaking changes to a route's request or response contract:

- A changed response shape: a field renamed or removed, a type narrowed/widened, or
  altered nesting, for a route that already has callers (visible elsewhere in the diff or
  repo).
- A previously-optional request field made required (breaks existing callers).
- A changed HTTP status code for the same outcome.
- A changed route path or method for an existing endpoint with no alias/deprecation.

Severity: CRITICAL when the route is visibly called by other code in this diff/repo (a
live contract break); WARNING when it appears new/unused elsewhere. Cite the exact
before/after shape in the finding. Do NOT flag purely additive changes (a new optional
field, a brand-new route).`;
