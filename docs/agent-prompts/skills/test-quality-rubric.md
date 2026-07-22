# Test Quality Rubric

When a diff adds or modifies tests, check that they actually exercise the change:

- **Uncovered branches** — every new `if`/`else`, `switch` case, and early return in the
  changed code should have at least one test that hits it. Flag a WARNING when a branch
  added by this diff has no covering test.
- **Missing corner cases** — check for the standard edge cases relevant to the change:
  empty/null/undefined input, zero/negative numbers, a boundary value, and the
  "already in this state" case (e.g. refunding an already-refunded payment). A new test
  file that only covers the happy path is a WARNING, not a pass.
- **Over-mocking** — a test that mocks the exact function/module under test (rather than
  its external dependencies) verifies nothing real. Flag it.
- **Flaky patterns** — real timers/`setTimeout`, unseeded randomness, `Date.now()`, or
  asserting on exact timing are WARNINGs (flake risk), not CRITICAL.

Only flag issues in tests ADDED OR CHANGED by this diff. Do not review pre-existing test files.
