/* AddSkillDrawer — import-only drawer (no "create from scratch" tab; that's
   routed to /skills/new by the caller). Reads a .md/.txt/.markdown/.zip file
   entirely client-side, shows an editable preview, and only calls the API
   once the user confirms. Imported skills land disabled + `source:
   "extracted"` until a human vets them. */
"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Drawer, FormField, TextInput, Textarea, Button } from "@devdigest/ui";
import { useCreateSkill } from "../../../../lib/hooks/skills";
import { ACCEPTED_EXTENSIONS } from "./constants";
import { extractSkillFromFile } from "./helpers";
import { s } from "./styles";

export function AddSkillDrawer({ onClose }: { onClose: () => void }) {
  const t = useTranslations("skills");
  const router = useRouter();
  const create = useCreateSkill();

  const [name, setName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [body, setBody] = React.useState("");
  const [extracted, setExtracted] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-selecting the same file after an error
    if (!file) return;
    setError(null);
    try {
      const result = await extractSkillFromFile(file);
      setName(result.name);
      setDescription(result.description);
      setBody(result.body);
      setExtracted(true);
    } catch (err) {
      setExtracted(false);
      setError(err instanceof Error ? err.message : t("drawer.importFailed"));
    }
  }

  function handleConfirm() {
    setError(null);
    create.mutate(
      {
        name,
        description: description || name,
        type: "custom",
        body,
        source: "extracted",
        enabled: false,
      },
      {
        onSuccess: (created) => {
          onClose();
          router.push(`/skills/${created.id}`);
        },
        onError: (err) => {
          setError(err instanceof Error ? err.message : t("drawer.importFailed"));
        },
      },
    );
  }

  return (
    <Drawer
      title={t("drawer.title")}
      subtitle={t("drawer.subtitle")}
      onClose={onClose}
      footer={
        extracted ? (
          <div style={s.footer}>
            <Button kind="ghost" onClick={onClose}>
              {t("drawer.cancel")}
            </Button>
            <Button
              kind="primary"
              icon="Upload"
              onClick={handleConfirm}
              disabled={!name.trim() || !body.trim() || create.isPending}
              loading={create.isPending}
            >
              {create.isPending ? t("file.importing") : t("file.import")}
            </Button>
          </div>
        ) : undefined
      }
    >
      <FormField label={t("drawer.tabs.file")}>
        <input
          type="file"
          accept={ACCEPTED_EXTENSIONS}
          onChange={handleFileChange}
          style={s.fileInput}
        />
      </FormField>

      {error && (
        <div role="alert" style={s.error}>
          {error}
        </div>
      )}

      {extracted && (
        <>
          <FormField label={t("file.nameLabel")} hint={t("file.nameHint")}>
            <TextInput value={name} onChange={setName} placeholder={t("file.namePlaceholder")} />
          </FormField>
          <FormField label={t("file.bodyLabel")} hint={t("file.bodyHint")}>
            <Textarea mono value={body} onChange={setBody} rows={12} placeholder={t("file.bodyPlaceholder")} />
          </FormField>
        </>
      )}
    </Drawer>
  );
}
