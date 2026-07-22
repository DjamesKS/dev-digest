import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { Skill } from "@devdigest/shared";
import messages from "../../../../../../../../messages/en/skills.json";

const pushMock = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: pushMock, replace: vi.fn() }),
}));

const useSkillAgentsMock = vi.fn();
vi.mock("../../../../../../../lib/hooks/skills", () => ({
  useSkillAgents: (...args: unknown[]) => useSkillAgentsMock(...args),
}));

import { StatsTab } from "./StatsTab";

afterEach(() => {
  cleanup();
  pushMock.mockReset();
  useSkillAgentsMock.mockReset();
});

const SKILL: Skill = {
  id: "sk1",
  name: "PR Quality Rubric",
  description: "Checks PR quality",
  type: "rubric",
  source: "manual",
  body: "# Rule",
  enabled: true,
  version: 2,
};

function renderWithIntl(ui: React.ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={{ skills: messages }}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe("SkillEditor StatsTab (smoke)", () => {
  it("renders agents using the skill and navigates to one on 'Open'", () => {
    useSkillAgentsMock.mockReturnValue({
      data: [
        { id: "ag1", name: "Security Reviewer", enabled: true },
        { id: "ag2", name: "Style Checker", enabled: false },
      ],
    });

    renderWithIntl(<StatsTab skill={SKILL} />);

    expect(screen.getByText("Security Reviewer")).toBeInTheDocument();
    expect(screen.getByText("Style Checker")).toBeInTheDocument();

    const openButtons = screen.getAllByText("Open");
    fireEvent.click(openButtons[0]!);
    expect(pushMock).toHaveBeenCalledWith("/agents/ag1");
  });

  it("shows the empty state when no agents use the skill", () => {
    useSkillAgentsMock.mockReturnValue({ data: [] });
    renderWithIntl(<StatsTab skill={SKILL} />);
    expect(screen.getByText("No agents are using this skill yet.")).toBeInTheDocument();
  });
});
