/* FindingsCell — the PR-list FINDINGS column: per-severity counts that, on
   hover, open a portaled preview card of the latest batch's top findings
   (title · category · file:line · confidence · rationale snippet). */
"use client";

import React from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import {
  Icon,
  SeverityCounts,
  CategoryTag,
  ConfidenceNum,
  SEV,
  type Severity,
  type Category,
} from "@devdigest/ui";
import type { PrMeta, PrFindingPreview } from "@/lib/types";
import { s } from "./styles";

const OPEN_DELAY_MS = 120;
const CLOSE_DELAY_MS = 120;
const CARD_WIDTH = 520;

export function FindingsCell({ pr }: { pr: PrMeta }) {
  const t = useTranslations("prReview");
  const ref = React.useRef<HTMLDivElement | null>(null);
  const openTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const closeTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [pos, setPos] = React.useState<{ top: number; left: number } | null>(null);

  const tally = pr.findings;
  const preview = pr.findings_preview ?? [];
  const total = tally ? tally.critical + tally.warning + tally.suggestion : 0;
  const open = pos != null;

  React.useEffect(
    () => () => {
      if (openTimer.current) clearTimeout(openTimer.current);
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  // Close on scroll/resize — the fixed card would otherwise drift off the cell.
  React.useEffect(() => {
    if (!open) return;
    const close = () => setPos(null);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open]);

  const place = () => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    const left = Math.max(16, Math.min(r.left, window.innerWidth - CARD_WIDTH - 16));
    setPos({ top: Math.round(r.bottom + 6), left: Math.round(left) });
  };

  const handleEnter = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    if (preview.length === 0) return; // nothing to preview
    openTimer.current = setTimeout(place, OPEN_DELAY_MS);
  };
  const handleLeave = () => {
    if (openTimer.current) clearTimeout(openTimer.current);
    closeTimer.current = setTimeout(() => setPos(null), CLOSE_DELAY_MS);
  };

  return (
    <div ref={ref} style={s.cell} onMouseEnter={handleEnter} onMouseLeave={handleLeave}>
      {tally ? (
        <SeverityCounts counts={tally} empty={<span style={s.muted}>—</span>} />
      ) : (
        <span style={s.muted}>—</span>
      )}

      {open &&
        pos &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-label={t("list.findingsHover.title", { count: total })}
            style={{ ...s.card, top: pos.top, left: pos.left, width: CARD_WIDTH }}
            onMouseEnter={() => closeTimer.current && clearTimeout(closeTimer.current)}
            onMouseLeave={handleLeave}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={s.cardHeader}>
              <Icon.AlertOctagon size={13} style={{ color: "var(--text-muted)" }} />
              {t("list.findingsHover.title", { count: total })}
            </div>
            <div style={s.list}>
              {preview.map((f) => (
                <FindingPreviewRow key={f.id} f={f} />
              ))}
              {total > preview.length && (
                <div style={s.more}>
                  {t("list.findingsHover.more", { count: total - preview.length })}
                </div>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

function FindingPreviewRow({ f }: { f: PrFindingPreview }) {
  const sev = SEV[f.severity as Severity] ?? SEV.INFO;
  const SevIcon = Icon[sev.icon];
  return (
    <div style={s.row}>
      <div style={s.rowTop}>
        <SevIcon size={15} style={{ color: sev.c, flexShrink: 0, marginTop: 1 }} />
        <span style={s.title}>{f.title}</span>
        <CategoryTag category={f.category as Category} />
      </div>
      <div style={s.meta}>
        <span className="mono" style={s.fileLink}>
          {f.file}:{f.line}
        </span>
        <ConfidenceNum value={f.confidence} />
      </div>
      {f.rationale && <div style={s.rationale}>{f.rationale}</div>}
    </div>
  );
}
