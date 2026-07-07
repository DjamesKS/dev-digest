import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { FindingRecord } from "@devdigest/shared";
import messages from "../../../../../../../../messages/en/prReview.json";

vi.mock("../../../../../../../lib/hooks/reviews", () => ({
  useFindingAction: () => ({ mutate: vi.fn(), isPending: false }),
}));

import { FindingsPanel } from "./FindingsPanel";

afterEach(cleanup);

const FINDINGS: FindingRecord[] = [
  {
    id: "f1",
    severity: "CRITICAL",
    category: "security",
    title: "Hardcoded secret",
    file: "src/config.ts",
    start_line: 11,
    end_line: 11,
    rationale: "A secret is committed.",
    suggestion: null,
    confidence: 0.95,
    kind: "finding",
    trifecta_components: null,
    evidence: null,
    review_id: "r1",
    accepted_at: null,
    dismissed_at: null,
  },
];

function renderWithIntl(ui: React.ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={{ prReview: messages }}>
      {ui}
    </NextIntlClientProvider>,
  );
}

function mkFinding(id: string, severity: FindingRecord["severity"], title: string): FindingRecord {
  return {
    id,
    severity,
    category: "security",
    title,
    file: "src/x.ts",
    start_line: 1,
    end_line: 1,
    rationale: "r",
    suggestion: null,
    confidence: 0.95,
    kind: "finding",
    trifecta_components: null,
    evidence: null,
    review_id: "r1",
    accepted_at: null,
    dismissed_at: null,
  };
}

const MIXED: FindingRecord[] = [
  mkFinding("c1", "CRITICAL", "Crit issue"),
  mkFinding("w1", "WARNING", "Warn issue"),
  mkFinding("s1", "SUGGESTION", "Sugg issue"),
];

describe("FindingsPanel — severity filter", () => {
  it("a filter chip narrows the list to the chosen level", () => {
    renderWithIntl(<FindingsPanel findings={MIXED} prId="pr1" />);
    expect(screen.getByText("Crit issue")).toBeInTheDocument();
    expect(screen.getByText("Warn issue")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Warning/ }));
    expect(screen.getByText("Warn issue")).toBeInTheDocument();
    expect(screen.queryByText("Crit issue")).not.toBeInTheDocument();
    expect(screen.queryByText("Sugg issue")).not.toBeInTheDocument();
  });

  it("applies an external severityFilter (e.g. from a timeline level click)", () => {
    renderWithIntl(
      <FindingsPanel findings={MIXED} prId="pr1" severityFilter="CRITICAL" severityNonce={1} />,
    );
    expect(screen.getByText("Crit issue")).toBeInTheDocument();
    expect(screen.queryByText("Warn issue")).not.toBeInTheDocument();
    expect(screen.queryByText("Sugg issue")).not.toBeInTheDocument();
  });
});

describe("FindingsPanel (smoke)", () => {
  it("renders the toolbar + a finding card", () => {
    renderWithIntl(<FindingsPanel findings={FINDINGS} prId="pr1" />);
    expect(screen.getByText("Hide low confidence")).toBeInTheDocument();
    expect(screen.getByText("Hardcoded secret")).toBeInTheDocument();
  });

  it("shows the empty state when nothing matches", () => {
    renderWithIntl(<FindingsPanel findings={[]} prId="pr1" />);
    expect(screen.getByText("No findings match")).toBeInTheDocument();
  });
});
