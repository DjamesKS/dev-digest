/**
 * PRRow — the FINDINGS cell shows the per-severity tally (skipping zero levels)
 * for reviewed PRs, and "—" when the PR carries no tally.
 */
import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { PrMeta } from "@/lib/types";
import messages from "../../../../../../../messages/en/prReview.json";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

import { PRRow } from "./PRRow";

afterEach(cleanup);

function pr(o: Partial<PrMeta>): PrMeta {
  return {
    id: "p1",
    number: 42,
    title: "Add rate limiting",
    author: "marisa.koch",
    branch: "feat/x",
    base: "main",
    head_sha: "abc",
    additions: 100,
    deletions: 20,
    files_count: 3,
    status: "needs_review",
    opened_at: null,
    // recent → "5m", so it isn't the only "—" in the row
    updated_at: new Date(Date.now() - 5 * 60_000).toISOString(),
    score: 80,
    cost_usd: 0.01,
    findings: null,
    ...o,
  };
}

function renderRow(p: PrMeta) {
  return render(
    <NextIntlClientProvider locale="en" messages={{ prReview: messages }}>
      <PRRow pr={p} repoId="r1" />
    </NextIntlClientProvider>,
  );
}

describe("PRRow — findings cell", () => {
  it("shows the per-severity counts for the levels present (skips zero levels)", () => {
    renderRow(pr({ findings: { critical: 2, warning: 1, suggestion: 0 } }));
    expect(screen.getByLabelText("Critical: 2")).toBeInTheDocument();
    expect(screen.getByLabelText("Warning: 1")).toBeInTheDocument();
    expect(screen.queryByLabelText(/Suggestion/)).not.toBeInTheDocument();
  });

  it("shows '—' when the PR has no findings tally", () => {
    // score (80), cost ($0.01) and updated (5m) all render, so the lone "—"
    // is the findings cell.
    renderRow(pr({ findings: null }));
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(screen.queryByLabelText(/Critical|Warning|Suggestion/)).not.toBeInTheDocument();
  });
});
