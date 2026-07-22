import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import messages from "../../../../../messages/en/skills.json";
import type { SkillWithCount } from "../../../../lib/hooks/skills";
import { SkillCard } from "./SkillCard";

afterEach(cleanup);

const SKILL: SkillWithCount = {
  id: "sk1",
  name: "test-quality-rubric",
  description: "Flags missing test coverage on risky changes",
  type: "rubric",
  source: "manual",
  body: "# Rule\nEvery risky change needs a test.",
  enabled: true,
  version: 2,
  evidence_files: null,
  agent_count: 3,
};

function renderWithIntl(ui: React.ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={{ skills: messages }}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe("SkillCard (smoke)", () => {
  it("renders the skill name and the type + source badges", () => {
    renderWithIntl(<SkillCard sk={SKILL} />);
    expect(screen.getByText("test-quality-rubric")).toBeInTheDocument();
    expect(screen.getByText("rubric")).toBeInTheDocument();
    expect(screen.getByText("Manual")).toBeInTheDocument();
    expect(screen.getByText("3 agents")).toBeInTheDocument();
    expect(screen.getByText("v2")).toBeInTheDocument();
  });

  it("does not show a 'needs vetting' marker for a manual, enabled skill", () => {
    renderWithIntl(<SkillCard sk={SKILL} />);
    expect(screen.queryByText("needs vetting")).not.toBeInTheDocument();
  });

  it("shows a 'needs vetting' marker for an untrusted, disabled skill", () => {
    renderWithIntl(<SkillCard sk={{ ...SKILL, source: "extracted", enabled: false }} />);
    expect(screen.getByText("needs vetting")).toBeInTheDocument();
  });

  it("does not show 'needs vetting' once an untrusted skill has been enabled", () => {
    renderWithIntl(<SkillCard sk={{ ...SKILL, source: "extracted", enabled: true }} />);
    expect(screen.queryByText("needs vetting")).not.toBeInTheDocument();
  });
});
