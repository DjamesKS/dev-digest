/* PreviewTab — read-only rendered body, exactly as the reviewing agent
   receives it (no edit affordances; that's ConfigTab's job). */
"use client";

import { useTranslations } from "next-intl";
import { Markdown } from "@devdigest/ui";
import type { Skill } from "@devdigest/shared";
import { s } from "./styles";

export function PreviewTab({ skill }: { skill: Skill }) {
  const t = useTranslations("skills");
  return (
    <div>
      <p style={s.subtitle}>{t("preview.subtitle")}</p>
      <Markdown>{skill.body}</Markdown>
    </div>
  );
}
