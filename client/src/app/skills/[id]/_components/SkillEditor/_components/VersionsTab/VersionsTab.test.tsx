import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { Skill, SkillVersion } from "@devdigest/shared";
import messages from "../../../../../../../../messages/en/skills.json";

const updateMutateMock = vi.fn();
const useSkillVersionMock = vi.fn();

const V2: SkillVersion = { skill_id: "sk1", version: 2, body: "New body\nLine2", created_at: "2024-01-02T00:00:00.000Z" };
const V1: SkillVersion = { skill_id: "sk1", version: 1, body: "Old body", created_at: "2024-01-01T00:00:00.000Z" };

vi.mock("../../../../../../../lib/hooks/skills", () => ({
  useSkillVersions: () => ({ data: [V2, V1] }), // newest-first
  useSkillVersion: (...args: unknown[]) => useSkillVersionMock(...args),
  useUpdateSkill: () => ({ mutate: updateMutateMock, isPending: false }),
}));

import { VersionsTab } from "./VersionsTab";

afterEach(() => {
  cleanup();
  updateMutateMock.mockReset();
  useSkillVersionMock.mockReset();
});

const SKILL: Skill = {
  id: "sk1",
  name: "PR Quality Rubric",
  description: "Checks PR quality",
  type: "rubric",
  source: "manual",
  body: V2.body,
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

describe("SkillEditor VersionsTab (smoke)", () => {
  it("renders both versions with the newest marked Current", () => {
    useSkillVersionMock.mockReturnValue({ data: V1 });
    renderWithIntl(<VersionsTab skill={SKILL} />);

    expect(screen.getByText("v2")).toBeInTheDocument();
    expect(screen.getByText("v1")).toBeInTheDocument();
    expect(screen.getByText("Current")).toBeInTheDocument();
  });

  it("fires the update mutation with the older body when Restore is clicked", () => {
    useSkillVersionMock.mockReturnValue({ data: V1 });
    renderWithIntl(<VersionsTab skill={SKILL} />);

    // Only the older (non-current) version has a Restore action.
    fireEvent.click(screen.getByText("Restore"));

    expect(updateMutateMock).toHaveBeenCalledWith({ id: "sk1", patch: { body: V1.body } });
  });

  it("opens the diff modal with +/- lines when Diff is clicked", () => {
    useSkillVersionMock.mockReturnValue({ data: V1 });
    renderWithIntl(<VersionsTab skill={SKILL} />);

    const diffButtons = screen.getAllByText("Diff");
    // Second row is v1 (older) — diff it against the current (v2) body.
    fireEvent.click(diffButtons[1]!);

    expect(screen.getByText("- Old body")).toBeInTheDocument();
    expect(screen.getByText("+ New body")).toBeInTheDocument();
  });
});
