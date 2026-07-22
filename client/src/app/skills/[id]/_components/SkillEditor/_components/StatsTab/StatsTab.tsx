/* StatsTab — real DB-derived usage stats only (agents using this skill,
   version count, type, source). No fabricated eval/cost/accept% metrics —
   out of scope for this lesson. */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import type { Skill } from "@devdigest/shared";
import { useSkillAgents } from "../../../../../../../lib/hooks/skills";
import { s } from "./styles";

function StatTile({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div style={s.tile}>
      <div style={s.tileLabel}>{label}</div>
      <div className="tnum" style={s.tileVal}>
        {value}
      </div>
    </div>
  );
}

export function StatsTab({ skill }: { skill: Skill }) {
  const t = useTranslations("skills");
  const router = useRouter();
  const { data: agents } = useSkillAgents(skill.id);

  return (
    <div>
      <div style={s.tilesRow}>
        <StatTile label={t("stats.usedBy")} value={agents?.length ?? "—"} />
        <StatTile label={t("stats.versions")} value={skill.version} />
        <StatTile label={t("stats.type")} value={skill.type} />
        <StatTile label={t("stats.source")} value={skill.source} />
      </div>
      <h3 style={s.sectionTitle}>{t("stats.agentsUsing")}</h3>
      {(agents?.length ?? 0) === 0 ? (
        <p style={s.empty}>{t("stats.noAgents")}</p>
      ) : (
        agents!.map((a) => (
          <div key={a.id} style={s.row}>
            <span style={s.rowName}>{a.name}</span>
            {!a.enabled && <span style={s.disabledTag}>disabled</span>}
            <button onClick={() => router.push(`/agents/${a.id}`)} style={s.openBtn}>
              {t("stats.open")}
            </button>
          </div>
        ))
      )}
    </div>
  );
}
