/* SkillsTab — attach/detach/reorder which skills feed into this agent's
   review prompt. Attached skills render first (in prompt order, reorderable
   via drag or the up/down IconBtns); everything else renders below, filtered
   by name/description. useSetAgentSkills always replaces the FULL ordered
   set — there's no separate "attach" vs "reorder" mutation. */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Checkbox, Badge, IconBtn } from "@devdigest/ui";
import type { Agent } from "@devdigest/shared";
import { useSkills, useAgentSkills, useSetAgentSkills } from "../../../../../../../lib/hooks/skills";
import { s } from "./styles";

export function SkillsTab({ agent }: { agent: Agent }) {
  const t = useTranslations("agents");
  const { data: allSkills } = useSkills();
  const { data: links } = useAgentSkills(agent.id);
  const setSkills = useSetAgentSkills();
  const [filter, setFilter] = React.useState("");

  // Ordered attached skill ids (source of truth for rendering + reordering).
  const attachedIds = React.useMemo(() => (links ?? []).map((l) => l.skill_id), [links]);
  const skillsById = React.useMemo(() => new Map((allSkills ?? []).map((sk) => [sk.id, sk])), [allSkills]);

  const commit = (nextIds: string[]) => setSkills.mutate({ agentId: agent.id, skillIds: nextIds });

  const toggle = (skillId: string, on: boolean) => {
    commit(on ? [...attachedIds, skillId] : attachedIds.filter((id) => id !== skillId));
  };

  const move = (index: number, dir: -1 | 1) => {
    const next = [...attachedIds];
    const j = index + dir;
    if (j < 0 || j >= next.length) return;
    const tmp = next[index]!;
    next[index] = next[j]!;
    next[j] = tmp;
    commit(next);
  };

  const dragIndex = React.useRef<number | null>(null);
  const onDrop = (dropIndex: number) => {
    const from = dragIndex.current;
    dragIndex.current = null;
    if (from == null || from === dropIndex) return;
    const next = [...attachedIds];
    const [moved] = next.splice(from, 1);
    next.splice(dropIndex, 0, moved!);
    commit(next);
  };

  const filtered = (allSkills ?? []).filter(
    (sk) =>
      sk.name.toLowerCase().includes(filter.toLowerCase()) ||
      sk.description.toLowerCase().includes(filter.toLowerCase()),
  );
  // Render order: attached skills first (in their prompt order), then unattached (filtered).
  const attachedOrdered = attachedIds.map((id) => skillsById.get(id)).filter((sk): sk is NonNullable<typeof sk> => !!sk);
  const unattached = filtered.filter((sk) => !attachedIds.includes(sk.id));

  return (
    <div style={s.wrap}>
      <div style={s.header}>
        <h2 style={s.h2}>{t("skills.title")}</h2>
        <span style={s.count}>{t("skills.enabledCount", { linked: attachedIds.length, total: allSkills?.length ?? 0 })}</span>
      </div>
      <input
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
        placeholder={t("skills.filterPlaceholder")}
        style={s.filterInput}
      />
      <p style={s.hint}>{t("skills.orderHint")}</p>

      {attachedOrdered.map((sk, i) => (
        <div
          key={sk.id}
          draggable
          onDragStart={() => (dragIndex.current = i)}
          onDragOver={(e) => e.preventDefault()}
          onDrop={() => onDrop(i)}
          style={s.row(true)}
        >
          <span style={s.handle} aria-hidden>
            ≡
          </span>
          <Checkbox checked onChange={(on) => toggle(sk.id, on)} />
          <span className="mono" style={s.name}>
            {sk.name}
          </span>
          <Badge color="var(--text-secondary)">{sk.type}</Badge>
          <div style={s.arrows}>
            <IconBtn icon="ArrowUp" label={`Move ${sk.name} up`} size={22} onClick={() => move(i, -1)} />
            <IconBtn icon="ArrowDown" label={`Move ${sk.name} down`} size={22} onClick={() => move(i, 1)} />
          </div>
        </div>
      ))}

      {unattached.map((sk) => (
        <div key={sk.id} style={s.row(false)}>
          <span style={s.handleSpacer} aria-hidden />
          <Checkbox checked={false} onChange={(on) => toggle(sk.id, on)} />
          <span className="mono" style={s.name}>
            {sk.name}
          </span>
          <Badge color="var(--text-secondary)">{sk.type}</Badge>
        </div>
      ))}
    </div>
  );
}
