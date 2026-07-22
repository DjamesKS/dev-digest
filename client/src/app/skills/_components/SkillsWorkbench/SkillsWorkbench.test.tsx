import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import messages from "../../../../../messages/en/skills.json";
import type { SkillWithCount } from "../../../../lib/hooks/skills";

const push = vi.fn();
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace: vi.fn() }),
}));

// AppShell pulls in repo-context/theme/command-palette wiring that isn't the
// concern of this test — stub it down to a passthrough.
vi.mock("../../../../components/app-shell", () => ({
  AppShell: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

const FAKE_SKILLS: SkillWithCount[] = [
  {
    id: "sk1",
    name: "test-quality-rubric",
    description: "Flags missing test coverage",
    type: "rubric",
    source: "manual",
    body: "",
    enabled: true,
    version: 1,
    evidence_files: null,
    agent_count: 2,
  },
  {
    id: "sk2",
    name: "security-checklist",
    description: "Flags common security issues",
    type: "security",
    source: "manual",
    body: "",
    enabled: true,
    version: 1,
    evidence_files: null,
    agent_count: 0,
  },
];

const updateMutate = vi.fn();
vi.mock("../../../../lib/hooks/skills", () => ({
  useSkills: () => ({ data: FAKE_SKILLS, isLoading: false, isError: false, refetch: vi.fn() }),
  useUpdateSkill: () => ({ mutate: updateMutate }),
  useCreateSkill: () => ({ mutate: vi.fn(), isPending: false }),
}));

import { SkillsWorkbench } from "./SkillsWorkbench";

afterEach(() => {
  cleanup();
  push.mockClear();
  updateMutate.mockClear();
});

function renderWithIntl(ui: React.ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={{ skills: messages }}>
      {ui}
    </NextIntlClientProvider>,
  );
}

describe("SkillsWorkbench (smoke)", () => {
  it("renders the heading, both skill cards, and the right-pane content", () => {
    renderWithIntl(<SkillsWorkbench activeId={null}>right pane</SkillsWorkbench>);
    expect(screen.getByText("Skills")).toBeInTheDocument();
    expect(screen.getByText("test-quality-rubric")).toBeInTheDocument();
    expect(screen.getByText("security-checklist")).toBeInTheDocument();
    expect(screen.getByText("right pane")).toBeInTheDocument();
  });

  it("navigates to /skills/new when 'Add Skill' -> 'Create from scratch' is clicked", () => {
    renderWithIntl(<SkillsWorkbench activeId={null}>right pane</SkillsWorkbench>);
    fireEvent.click(screen.getByText("Add Skill"));
    fireEvent.click(screen.getByText("Create from scratch"));
    expect(push).toHaveBeenCalledWith("/skills/new");
  });
});
