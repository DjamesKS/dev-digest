/* SkillEditor — tabbed editor for one skill (Config/Preview/Stats/Versions),
   mirroring the AgentEditor pattern. Unlike AgentEditor, this component also
   owns the header chrome (icon/name/type/version/enabled badges) and supports
   a create-mode with no persisted skill yet (config-only, no header chrome). */
"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Tabs, Icon, Badge } from "@devdigest/ui";
import type { Skill } from "@devdigest/shared";
import { ConfigTab } from "./_components/ConfigTab";
import { PreviewTab } from "./_components/PreviewTab";
import { StatsTab } from "./_components/StatsTab";
import { VersionsTab } from "./_components/VersionsTab";
import { TABS } from "./constants";
import { s } from "./styles";

export function SkillEditor({
  mode,
  skill,
  tab,
  onTab,
}: {
  mode: "edit" | "create";
  skill?: Skill;
  tab: string;
  onTab: (t: string) => void;
}) {
  const t = useTranslations("skills");
  const router = useRouter();

  if (mode === "create") {
    // Create mode: just the Config tab, no header chrome (no version/agents yet).
    return (
      <div style={s.wrap}>
        <div style={{ padding: "16px 28px 0" }}>
          <h1 style={s.h1}>{t("page.addSkill")}</h1>
        </div>
        <div style={s.body}>
          <ConfigTab
            mode="create"
            onCreated={(created) => router.replace(`/skills/${created.id}?tab=config`)}
          />
        </div>
      </div>
    );
  }

  if (!skill) return null; // edit mode always has a skill by the time it's rendered (caller guarantees this)

  const tabs = TABS.map((tb) => ({ key: tb.key, label: t(tb.labelKey), icon: tb.icon }));
  return (
    <div style={s.wrap}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "16px 28px 0" }}>
        <Icon.Sparkles size={18} style={{ color: "var(--accent)" }} />
        <h1 style={s.h1}>{skill.name}</h1>
        <Badge color="var(--text-secondary)">{t(`listItem.type.${skill.type}`)}</Badge>
        <Badge mono color="var(--text-muted)">v{skill.version}</Badge>
        {!skill.enabled && <Badge color="var(--text-muted)">disabled</Badge>}
      </div>
      <div style={s.tabsBar}>
        <Tabs tabs={tabs} value={tab} onChange={onTab} pad="0 28px" />
      </div>
      <div style={s.body}>
        {tab === "config" && <ConfigTab mode="edit" skill={skill} />}
        {tab === "preview" && <PreviewTab skill={skill} />}
        {tab === "stats" && <StatsTab skill={skill} />}
        {tab === "versions" && <VersionsTab skill={skill} />}
      </div>
    </div>
  );
}
