import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, within, fireEvent } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Agent, Skill } from "@devdigest/shared";
import messages from "../../../../../../../../messages/en/agents.json";

const AGENT: Agent = {
  id: "ag1",
  name: "Security Reviewer",
  description: "Flags secrets and injection",
  provider: "openai",
  model: "gpt-4.1",
  system_prompt: "You are a security reviewer.",
  output_schema: null,
  strategy: "single-pass",
  ci_fail_on: "critical",
  repo_intel: true,
  enabled: true,
  version: 1,
};

const SKILL_A: Skill = {
  id: "a",
  name: "Alpha Skill",
  description: "First fake skill",
  type: "rubric",
  source: "manual",
  body: "Alpha body",
  enabled: true,
  version: 1,
  evidence_files: null,
};
const SKILL_B: Skill = {
  id: "b",
  name: "Beta Skill",
  description: "Second fake skill",
  type: "convention",
  source: "manual",
  body: "Beta body",
  enabled: true,
  version: 1,
  evidence_files: null,
};
const SKILL_C: Skill = {
  id: "c",
  name: "Gamma Skill",
  description: "Third fake skill, unlinked",
  type: "custom",
  source: "manual",
  body: "Gamma body",
  enabled: true,
  version: 1,
  evidence_files: null,
};

const mutate = vi.fn();

// Agent is currently linked to B then A (in that prompt order) — C is unlinked.
vi.mock("../../../../../../../lib/hooks/skills", () => ({
  useSkills: () => ({ data: [SKILL_A, SKILL_B, SKILL_C] }),
  useAgentSkills: () => ({
    data: [
      { agent_id: "ag1", skill_id: "b", order: 0 },
      { agent_id: "ag1", skill_id: "a", order: 1 },
    ],
  }),
  useSetAgentSkills: () => ({ mutate }),
}));

import { SkillsTab } from "./SkillsTab";

afterEach(() => {
  cleanup();
  mutate.mockClear();
});

function renderWithIntl(ui: React.ReactElement) {
  const qc = new QueryClient();
  return render(
    <QueryClientProvider client={qc}>
      <NextIntlClientProvider locale="en" messages={{ agents: messages }}>
        {ui}
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
}

describe("SkillsTab", () => {
  it("renders linked skills checked and in order, unlinked skill unchecked", () => {
    renderWithIntl(<SkillsTab agent={AGENT} />);

    const betaRow = screen.getByText("Beta Skill").closest("div")!;
    const alphaRow = screen.getByText("Alpha Skill").closest("div")!;
    const gammaRow = screen.getByText("Gamma Skill").closest("div")!;

    expect(within(betaRow).getByRole("checkbox")).toHaveAttribute("aria-checked", "true");
    expect(within(alphaRow).getByRole("checkbox")).toHaveAttribute("aria-checked", "true");
    expect(within(gammaRow).getByRole("checkbox")).toHaveAttribute("aria-checked", "false");

    // Order matters: Beta (order 0) renders before Alpha (order 1) before the
    // unattached Gamma.
    const checkboxes = screen.getAllByRole("checkbox");
    expect(checkboxes).toHaveLength(3);
    expect(checkboxes[0]).toBe(within(betaRow).getByRole("checkbox"));
    expect(checkboxes[1]).toBe(within(alphaRow).getByRole("checkbox"));
    expect(checkboxes[2]).toBe(within(gammaRow).getByRole("checkbox"));
  });

  it("attaches the unlinked skill, appending it after the current linked order", () => {
    renderWithIntl(<SkillsTab agent={AGENT} />);
    const gammaRow = screen.getByText("Gamma Skill").closest("div")!;
    fireEvent.click(within(gammaRow).getByRole("checkbox"));
    expect(mutate).toHaveBeenCalledWith({ agentId: "ag1", skillIds: ["b", "a", "c"] });
  });

  it("moving the second linked row up swaps the two linked skills", () => {
    renderWithIntl(<SkillsTab agent={AGENT} />);
    fireEvent.click(screen.getByLabelText("Move Alpha Skill up"));
    expect(mutate).toHaveBeenCalledWith({ agentId: "ag1", skillIds: ["a", "b"] });
  });
});
