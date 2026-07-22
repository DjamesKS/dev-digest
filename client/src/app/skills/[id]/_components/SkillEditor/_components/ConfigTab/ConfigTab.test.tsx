import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { Skill } from "@devdigest/shared";
import messages from "../../../../../../../../messages/en/skills.json";
import { ToastProvider } from "../../../../../../../lib/toast";

// Mock the data hooks so ConfigTab renders without a network/query client.
const createMutateMock = vi.fn();
const updateMutateMock = vi.fn();

vi.mock("../../../../../../../lib/hooks/skills", () => ({
  useCreateSkill: () => ({ mutate: createMutateMock, isPending: false }),
  useUpdateSkill: () => ({ mutate: updateMutateMock, isPending: false, isSuccess: false, data: undefined }),
}));

import { ConfigTab } from "./ConfigTab";

afterEach(() => {
  cleanup();
  createMutateMock.mockReset();
  updateMutateMock.mockReset();
});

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

describe("SkillEditor ConfigTab (smoke)", () => {
  it("create mode: fires useCreateSkill with the typed payload and calls onCreated", () => {
    const onCreated = vi.fn();
    const created: Skill = { ...SKILL, id: "sk2", name: "New Skill", description: "", body: "New body" };
    createMutateMock.mockImplementation((_input, opts) => {
      opts?.onSuccess?.(created);
    });

    renderWithProviders(<ConfigTab mode="create" onCreated={onCreated} />);

    const textboxes = screen.getAllByRole("textbox");
    fireEvent.change(textboxes[0]!, { target: { value: "New Skill" } });
    fireEvent.change(textboxes[2]!, { target: { value: "New body" } });
    fireEvent.click(screen.getByText("Save"));

    expect(createMutateMock).toHaveBeenCalledWith(
      { name: "New Skill", description: "", type: "rubric", body: "New body", source: "manual", enabled: true },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    );
    expect(onCreated).toHaveBeenCalledWith(created);
  });

  it("edit mode: shows the unsaved indicator once dirty and fires useUpdateSkill with a full patch", () => {
    renderWithProviders(<ConfigTab mode="edit" skill={SKILL} />);

    expect(screen.queryByText("Unsaved changes")).not.toBeInTheDocument();

    const textboxes = screen.getAllByRole("textbox");
    fireEvent.change(textboxes[2]!, { target: { value: SKILL.body + "\nMore." } });

    expect(screen.getByText("Unsaved changes")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Save"));

    expect(updateMutateMock).toHaveBeenCalledWith(
      {
        id: "sk1",
        patch: {
          name: SKILL.name,
          description: SKILL.description,
          type: SKILL.type,
          body: SKILL.body + "\nMore.",
          enabled: SKILL.enabled,
        },
      },
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    );
  });
});
