# API Contract Guard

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
field, a brand-new route).
