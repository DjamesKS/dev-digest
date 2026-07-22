import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { Skill } from "@devdigest/shared";
import messages from "../../../../../../messages/en/skills.json";
import { ToastProvider } from "../../../../../lib/toast";

// Mock the data hooks so the editor (and whichever tab is active) renders
// without a network/query client, and mock next/navigation for the router
// pushes used by create-mode redirect and StatsTab's "Open" action.
vi.mock("../../../../../lib/hooks/skills", () => ({
  useCreateSkill: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdateSkill: () => ({ mutate: vi.fn(), isPending: false, isSuccess: false, data: undefined }),
  useSkillAgents: () => ({ data: [] }),
  useSkillVersions: () => ({ data: [] }),
  useSkillVersion: () => ({ data: undefined }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

import { SkillEditor } from "./SkillEditor";

afterEach(cleanup);

const SKILL: Skill = {
  id: "sk1",
  name: "PR Quality Rubric",
  description: "Checks PR quality",
  type: "rubric",
  source: "manual",
  body: "# Rule\nBe concise.",
  enabled: true,
  version: 3,
};

function renderWithProviders(ui: React.ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={{ skills: messages }}>
      <ToastProvider>{ui}</ToastProvider>
    </NextIntlClientProvider>,
  );
}

describe("SkillEditor (smoke)", () => {
  it("edit mode: renders the header, tab bar, and the Config tab by default", () => {
    renderWithProviders(<SkillEditor mode="edit" skill={SKILL} tab="config" onTab={() => {}} />);

    expect(screen.getByText("PR Quality Rubric")).toBeInTheDocument();
    expect(screen.getByText("v3")).toBeInTheDocument();
    expect(screen.getByText("Config")).toBeInTheDocument();
    expect(screen.getByText("Preview")).toBeInTheDocument();
    expect(screen.getByText("Stats")).toBeInTheDocument();
    expect(screen.getByText("Versions")).toBeInTheDocument();
    expect(screen.getByText("Configuration")).toBeInTheDocument();
  });

  it("edit mode: invokes onTab when a tab is clicked", () => {
    const onTab = vi.fn();
    renderWithProviders(<SkillEditor mode="edit" skill={SKILL} tab="config" onTab={onTab} />);
    fireEvent.click(screen.getByText("Stats"));
    expect(onTab).toHaveBeenCalledWith("stats");
  });

  it("edit mode: shows a 'disabled' badge when the skill is disabled", () => {
    renderWithProviders(
      <SkillEditor mode="edit" skill={{ ...SKILL, enabled: false }} tab="config" onTab={() => {}} />,
    );
    expect(screen.getByText("disabled")).toBeInTheDocument();
  });

  it("create mode: renders just the Config tab, no header chrome or tab bar", () => {
    renderWithProviders(<SkillEditor mode="create" tab="config" onTab={() => {}} />);
    expect(screen.getByText("Add Skill")).toBeInTheDocument();
    expect(screen.queryByText("Configuration")).not.toBeInTheDocument();
    expect(screen.queryByText("Preview")).not.toBeInTheDocument();
  });
});
