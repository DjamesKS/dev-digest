/* SkillCard — sparkle icon box + mono skill name (slug-like, e.g.
   "test-quality-rubric") + enabled toggle in the header row; description;
   a meta row with type/source badges, agent count, version, and an untrusted
   "needs vetting" marker. Mirrors AgentCard exactly. */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Icon, Badge, Toggle } from "@devdigest/ui";
import type { SkillWithCount } from "../../../../lib/hooks/skills";
import { SOURCE_ICON } from "./constants";
import { isUnvetted } from "./helpers";
import { s } from "./styles";

export function SkillCard({
  sk,
  active,
  onClick,
  onToggle,
}: {
  sk: SkillWithCount;
  active?: boolean;
  onClick?: () => void;
  onToggle?: (enabled: boolean) => void;
}) {
  const t = useTranslations("skills");
  const unvetted = isUnvetted(sk);

  return (
    <div onClick={onClick} style={s.card(!!active, sk.enabled)}>
      <div style={s.headerRow}>
        <div style={s.iconBox}>
          <Icon.Sparkles size={15} />
        </div>
        <span className="mono" style={s.name}>
          {sk.name}
        </span>
        {onToggle && (
          <div onClick={(e) => e.stopPropagation()}>
            <Toggle on={sk.enabled} onChange={onToggle} size={14} />
          </div>
        )}
      </div>
      <div style={s.description}>{sk.description}</div>
      <div style={s.metaRow}>
        <Badge color="var(--text-secondary)">{t(`listItem.type.${sk.type}`)}</Badge>
        <Badge color="var(--text-secondary)" icon={SOURCE_ICON[sk.source]}>
          {t(`listItem.source.${sk.source}`)}
        </Badge>
        {unvetted && (
          <span title={t("listItem.vettingTitle")}>
            <Badge color="var(--warn)" bg="var(--warn-bg)">
              {t("listItem.needsVetting")}
            </Badge>
          </span>
        )}
        <span style={s.metaText}>{t("card.agentCount", { count: sk.agent_count })}</span>
        <span style={s.metaText}>{t("card.version", { version: sk.version })}</span>
      </div>
    </div>
  );
}
