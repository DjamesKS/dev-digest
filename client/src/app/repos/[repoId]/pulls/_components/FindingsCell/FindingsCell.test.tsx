/**
 * FindingsCell — renders the per-severity counts, and on hover opens a portaled
 * preview card listing the latest batch's top findings.
 */
import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent, act } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { PrMeta } from "@/lib/types";
import messages from "../../../../../../../messages/en/prReview.json";
import { FindingsCell } from "./FindingsCell";

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  cleanup();
});

const PR: Partial<PrMeta> = {
  id: "p1",
  number: 482,
  title: "Add rate limiting",
  author: "marisa.koch",
  branch: "feat/x",
  base: "main",
  head_sha: "abc",
  additions: 100,
  deletions: 20,
  files_count: 3,
  status: "needs_review",
  score: 61,
  findings: { critical: 1, warning: 1, suggestion: 0 },
  findings_preview: [
    {
      id: "f1",
      severity: "CRITICAL",
      category: "security",
      title: "Hardcoded Stripe secret key",
      file: "src/config.ts",
      line: 12,
      confidence: 0.98,
      rationale: "Line 12 contains a literal sk_live_ Stripe secret key.",
    },
    {
      id: "f2",
      severity: "WARNING",
      category: "perf",
      title: "N+1 query in user list",
      file: "src/api/users.ts",
      line: 45,
      confidence: 0.86,
      rationale: "The loop issues one query per user.",
    },
  ],
};

function renderCell(pr: Partial<PrMeta>) {
  return render(
    <NextIntlClientProvider locale="en" messages={{ prReview: messages }}>
      <FindingsCell pr={pr as PrMeta} />
    </NextIntlClientProvider>,
  );
}

describe("FindingsCell", () => {
  it("shows the per-severity counts and no preview until hovered", () => {
    renderCell(PR);
    expect(screen.getByLabelText("Critical: 1")).toBeInTheDocument();
    expect(screen.getByLabelText("Warning: 1")).toBeInTheDocument();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens the preview card on hover and closes on leave", () => {
    const { container } = renderCell(PR);
    const cell = container.firstChild as HTMLElement;

    fireEvent.mouseEnter(cell);
    act(() => {
      vi.advanceTimersByTime(200);
    });

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("2 findings")).toBeInTheDocument();
    expect(screen.getByText("Hardcoded Stripe secret key")).toBeInTheDocument();
    expect(screen.getByText("src/config.ts:12")).toBeInTheDocument();
    expect(screen.getByText("N+1 query in user list")).toBeInTheDocument();

    fireEvent.mouseLeave(cell);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("does not open when the PR has no findings preview", () => {
    renderCell({ ...PR, findings: null, findings_preview: null });
    const cell = screen.getByText("—");
    fireEvent.mouseEnter(cell.parentElement as HTMLElement);
    act(() => {
      vi.advanceTimersByTime(200);
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
