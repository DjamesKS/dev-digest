/* FindingsPanel — hide-low-confidence + j/k navigation + FindingCard list,
   wiring the accept/dismiss action hook (A2). */
"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Toggle, EmptyState, Chip, SEV, type Severity } from "@devdigest/ui";
import type { FindingRecord } from "@devdigest/shared";
import { FindingCard } from "../FindingCard";
import { useFindingAction } from "../../../../../../../lib/hooks/reviews";
import { KEY_TO_ACTION } from "./constants";
import { visibleFindings } from "./helpers";
import { s } from "./styles";

const SEVERITY_LEVELS = ["CRITICAL", "WARNING", "SUGGESTION"] as const;

export function FindingsPanel({
  findings,
  prId,
  repoFullName,
  headSha,
  severityFilter = null,
  severityNonce = 0,
}: {
  findings: FindingRecord[];
  prId: string;
  repoFullName?: string | null;
  headSha?: string | null;
  /** External severity pre-filter (set when a timeline severity is clicked). */
  severityFilter?: Severity | null;
  /** Bump to re-apply `severityFilter` even if its value is unchanged. */
  severityNonce?: number;
}) {
  const t = useTranslations("prReview");
  const action = useFindingAction();
  const [hideLow, setHideLow] = React.useState(false);
  const [focusIdx, setFocusIdx] = React.useState(0);
  const [severity, setSeverity] = React.useState<Severity | null>(null);

  // Apply the external filter when a new one arrives (keyed on the nonce so a
  // repeat click re-applies it); the chips below can then switch or clear it.
  React.useEffect(() => {
    setSeverity(severityFilter ?? null);
    setFocusIdx(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [severityNonce]);

  // Per-severity counts for the filter chips (ignores the hide-low toggle).
  const tally = React.useMemo(() => {
    const c: Record<string, number> = { CRITICAL: 0, WARNING: 0, SUGGESTION: 0 };
    for (const f of findings) {
      if (f.severity in c) c[f.severity] = (c[f.severity] ?? 0) + 1;
    }
    return c;
  }, [findings]);
  const chipLevels = SEVERITY_LEVELS.filter((sv) => (tally[sv] ?? 0) > 0 || severity === sv);

  const shown = React.useMemo(
    () => visibleFindings(findings, hideLow, severity),
    [findings, hideLow, severity],
  );

  // j/k navigation + a/d shortcuts on the focused finding (keyboard).
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "j") setFocusIdx((i) => Math.min(i + 1, shown.length - 1));
      else if (e.key === "k") setFocusIdx((i) => Math.max(i - 1, 0));
      else if (KEY_TO_ACTION[e.key] && shown[focusIdx]) {
        action.mutate({ findingId: shown[focusIdx]!.id, action: KEY_TO_ACTION[e.key]!, prId });
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [shown, focusIdx, action, prId]);

  return (
    <div>
      <div style={s.toolbar}>
        {chipLevels.length > 0 && (
          <div style={s.filterChips}>
            <Chip active={severity === null} onClick={() => setSeverity(null)}>
              {t("panel.filter.all")}
            </Chip>
            {chipLevels.map((sv) => (
              <Chip
                key={sv}
                active={severity === sv}
                onClick={() => setSeverity((cur) => (cur === sv ? null : sv))}
                icon={SEV[sv].icon}
                color={SEV[sv].c}
                count={tally[sv]}
              >
                {t(`panel.filter.${sv.toLowerCase()}`)}
              </Chip>
            ))}
          </div>
        )}
        <div style={s.toggleGroup}>
          {t("panel.hideLowConfidence")}
          <Toggle on={hideLow} onChange={setHideLow} size={16} />
        </div>
      </div>

      <div style={s.list}>
        {shown.length === 0 ? (
          <EmptyState icon="Filter" title={t("panel.noMatchTitle")} body={t("panel.noMatchBody")} />
        ) : (
          shown.map((f, i) => (
            <FindingCard
              key={f.id}
              f={f}
              focused={i === focusIdx}
              defaultExpanded={i === 0}
              pending={action.isPending}
              repoFullName={repoFullName}
              headSha={headSha}
              onAction={(act) => action.mutate({ findingId: f.id, action: act, prId })}
            />
          ))
        )}
      </div>
    </div>
  );
}
