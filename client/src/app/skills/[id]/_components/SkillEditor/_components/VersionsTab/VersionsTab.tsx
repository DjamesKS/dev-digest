/* VersionsTab — immutable version history for a skill's body: each save
   creates a new snapshot; Restore rolls the current body back to an older
   one (itself creating a new version, per the append-only version log);
   Diff opens a side-by-side (old vs current) rendered as +/- lines. */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Badge, Button, Modal } from "@devdigest/ui";
import type { Skill } from "@devdigest/shared";
import { useSkillVersions, useSkillVersion, useUpdateSkill } from "../../../../../../../lib/hooks/skills";
import { lineDiff } from "./helpers";
import { s } from "./styles";

export function VersionsTab({ skill }: { skill: Skill }) {
  const t = useTranslations("skills");
  const { data: versions } = useSkillVersions(skill.id);
  const update = useUpdateSkill();
  const [diffVersion, setDiffVersion] = React.useState<number | null>(null);
  const { data: diffTarget } = useSkillVersion(skill.id, diffVersion);

  return (
    <div>
      <h3 style={s.title}>{t("versions.title")}</h3>
      <p style={s.note}>{t("versions.snapshotNote")}</p>
      <p style={s.count}>{versions?.length ?? 0} versions</p>
      {(versions ?? []).map((v, i) => (
        <div key={v.version} style={s.row}>
          <Badge mono color="var(--text-secondary)">
            v{v.version}
          </Badge>
          <span style={s.rowDate}>{new Date(v.created_at).toLocaleString()}</span>
          {i === 0 && <Badge color="var(--ok)">{t("versions.current")}</Badge>}
          <div style={s.rowActions}>
            <Button kind="secondary" size="sm" onClick={() => setDiffVersion(v.version)}>
              {t("versions.diff")}
            </Button>
            {i !== 0 && (
              <Button
                kind="secondary"
                size="sm"
                disabled={update.isPending}
                onClick={() => update.mutate({ id: skill.id, patch: { body: v.body } })}
              >
                {update.isPending ? t("versions.restoring") : t("versions.restore")}
              </Button>
            )}
          </div>
        </div>
      ))}
      {diffVersion != null && diffTarget && (
        <Modal
          width={900}
          title={`${t("versions.diff")} — v${diffVersion} vs v${skill.version}`}
          onClose={() => setDiffVersion(null)}
        >
          <DiffView oldText={diffTarget.body} newText={skill.body} />
        </Modal>
      )}
    </div>
  );
}

function DiffView({ oldText, newText }: { oldText: string; newText: string }) {
  const lines = lineDiff(oldText, newText);
  return (
    <pre className="mono" style={s.diffPre}>
      {lines.map((l, i) => (
        <div
          key={i}
          style={{
            background:
              l.kind === "add"
                ? "var(--ok-bg, rgba(0,200,0,0.08))"
                : l.kind === "remove"
                  ? "var(--crit-bg, rgba(200,0,0,0.08))"
                  : "transparent",
            color: l.kind === "add" ? "var(--ok)" : l.kind === "remove" ? "var(--crit)" : "var(--text-primary)",
          }}
        >
          {l.kind === "add" ? "+ " : l.kind === "remove" ? "- " : "  "}
          {l.text}
        </div>
      ))}
    </pre>
  );
}
