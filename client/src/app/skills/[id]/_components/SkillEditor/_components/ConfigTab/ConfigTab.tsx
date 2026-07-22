"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { FormField, TextInput, SelectInput, Textarea, Toggle, Button } from "@devdigest/ui";
import type { Skill, SkillType } from "@devdigest/shared";
import { useCreateSkill, useUpdateSkill } from "../../../../../../../lib/hooks/skills";
import { useToast } from "../../../../../../../lib/toast";
import { SKILL_TYPE_VALUES } from "./constants";
import { s } from "./styles";

type ConfigTabProps = { mode: "edit"; skill: Skill } | { mode: "create"; onCreated: (skill: Skill) => void };

/** Config tab — name/description/type/body editor. Supports edit mode (an
 * existing skill, with an enabled toggle + dirty-state tracking) and create
 * mode (a draft skill with no persisted id yet). */
export function ConfigTab(props: ConfigTabProps) {
  const t = useTranslations("skills");
  const toast = useToast();
  const create = useCreateSkill();
  const update = useUpdateSkill();
  const isEdit = props.mode === "edit";
  const skill = isEdit ? props.skill : undefined;

  const [name, setName] = React.useState(skill?.name ?? "");
  const [description, setDescription] = React.useState(skill?.description ?? "");
  const [type, setType] = React.useState<SkillType>(skill?.type ?? "rubric");
  const [body, setBody] = React.useState(skill?.body ?? "");
  const [enabled, setEnabled] = React.useState(skill?.enabled ?? true);

  // Reset local form when switching skills (edit mode only — create mode has
  // no persisted skill to reset to).
  React.useEffect(() => {
    if (!isEdit || !skill) return;
    setName(skill.name);
    setDescription(skill.description);
    setType(skill.type);
    setBody(skill.body);
    setEnabled(skill.enabled);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skill?.id]);

  const typeOptions = SKILL_TYPE_VALUES.map((v) => ({ value: v, label: t(`listItem.type.${v}`) }));
  const tokenEstimate = Math.ceil(body.length / 4);

  // Dirty = any local field differs from the persisted skill (edit mode only;
  // a fresh draft in create mode has nothing to diff against).
  const dirty =
    isEdit && skill
      ? name !== skill.name ||
        description !== skill.description ||
        type !== skill.type ||
        body !== skill.body ||
        enabled !== skill.enabled
      : false;

  const pending = isEdit ? update.isPending : create.isPending;

  const save = () => {
    if (isEdit && skill) {
      update.mutate(
        { id: skill.id, patch: { name, description, type, body, enabled } },
        { onSuccess: (data) => toast.success(t("config.saved", { version: data.version })) },
      );
      return;
    }
    create.mutate(
      { name, description, type, body, source: "manual", enabled: true },
      {
        onSuccess: (data) => {
          toast.success(t("config.saved", { version: data.version }));
          if (!isEdit) props.onCreated(data);
        },
      },
    );
  };

  return (
    <div style={s.wrap}>
      {isEdit && (
        <div style={s.header}>
          <h2 style={s.h2}>{t("config.title")}</h2>
          <label style={s.enabledLabel}>
            {t("config.enabled")}
            <Toggle on={enabled} onChange={setEnabled} size={16} />
          </label>
        </div>
      )}
      <FormField label={t("config.nameLabel")} required>
        <TextInput value={name} onChange={setName} />
      </FormField>
      <FormField label={t("config.descLabel")} hint={t("config.descHint")}>
        <TextInput value={description} onChange={setDescription} />
      </FormField>
      <FormField label={t("config.typeLabel")}>
        <SelectInput value={type} onChange={(v) => setType(v as SkillType)} options={typeOptions} />
      </FormField>
      <FormField label={t("config.bodyLabel")}>
        <div className="mono" style={s.bodyFileName}>
          {(name.trim() || "skill")}.md
        </div>
        <Textarea value={body} onChange={setBody} rows={14} mono />
        <div style={s.bodyMeta}>
          <span style={s.tokenEstimate}>{t("config.tokens", { count: tokenEstimate })}</span>
        </div>
      </FormField>
      <div style={s.actions}>
        <Button kind="primary" icon="Check" onClick={save} disabled={pending}>
          {pending ? t("config.saving") : t("config.save")}
        </Button>
        {isEdit && dirty && <span style={s.unsavedNote}>{t("config.unsaved")}</span>}
        {isEdit && update.isSuccess && (
          <span style={s.savedNote}>{t("config.saved", { version: update.data?.version })}</span>
        )}
      </div>
    </div>
  );
}
