import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { zipSync, strToU8 } from "fflate";
import messages from "../../../../../messages/en/skills.json";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));

const mutate = vi.fn();
vi.mock("../../../../lib/hooks/skills", () => ({
  useCreateSkill: () => ({ mutate, isPending: false }),
}));

import { AddSkillDrawer } from "./AddSkillDrawer";

afterEach(() => {
  cleanup();
  mutate.mockClear();
});

function renderWithIntl(ui: React.ReactElement) {
  return render(
    <NextIntlClientProvider locale="en" messages={{ skills: messages }}>
      {ui}
    </NextIntlClientProvider>,
  );
}

function selectFile(input: HTMLInputElement, file: File) {
  Object.defineProperty(input, "files", { value: [file], configurable: true });
  fireEvent.change(input);
}

/**
 * jsdom's File/Blob implementation doesn't provide `arrayBuffer()`/`text()`
 * (a jsdom gap, not a real-browser one), so a real `new File(...)` can't
 * round-trip through this component's read path in tests. This minimal
 * File-like fake carries only what `extractSkillFromFile` actually calls:
 * `.name`, `.arrayBuffer()`, `.text()`.
 */
function fakeFile(name: string, bytes: Uint8Array): File {
  return {
    name,
    arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
    text: async () => new TextDecoder().decode(bytes),
  } as unknown as File;
}

describe("AddSkillDrawer (smoke)", () => {
  it("extracts the name from the first heading and ignores other zip entries (e.g. scripts)", async () => {
    renderWithIntl(<AddSkillDrawer onClose={() => {}} />);

    // A zip with SKILL.md (no frontmatter, just a heading) plus an unrelated
    // script — the script's content must never leak into the extracted body.
    const zipped = zipSync({
      "SKILL.md": strToU8("# My Skill\n\nDoes a thing."),
      "run.sh": strToU8("#!/bin/sh\necho pwned"),
    });
    const file = fakeFile("skill.zip", zipped);

    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    selectFile(input, file);

    await waitFor(() => {
      expect(screen.getByDisplayValue("My Skill")).toBeInTheDocument();
    });

    const bodyField = screen.getByDisplayValue(/Does a thing/) as HTMLTextAreaElement;
    expect(bodyField.value).not.toContain("pwned");
    expect(bodyField.value).not.toContain("run.sh");
  });

  it("shows an inline error for an unsupported file type", async () => {
    renderWithIntl(<AddSkillDrawer onClose={() => {}} />);
    const file = fakeFile("photo.png", new Uint8Array([1, 2, 3]));
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    selectFile(input, file);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toBeInTheDocument();
    });
    expect(screen.queryByDisplayValue(/./)).not.toBeInTheDocument();
  });

  it("submits the extracted skill as an untrusted, disabled custom skill on confirm", async () => {
    renderWithIntl(<AddSkillDrawer onClose={() => {}} />);
    const zipped = zipSync({ "SKILL.md": strToU8("# My Skill\n\nBody text.") });
    const file = fakeFile("skill.zip", zipped);
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    selectFile(input, file);

    await waitFor(() => expect(screen.getByDisplayValue("My Skill")).toBeInTheDocument());

    fireEvent.click(screen.getByText("Import skill"));

    expect(mutate).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "My Skill",
        type: "custom",
        source: "extracted",
        enabled: false,
      }),
      expect.anything(),
    );
  });
});
