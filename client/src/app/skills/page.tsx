/* Route: /skills (no selection). Renders the shared SkillsWorkbench shell
   with a "pick a skill" prompt in the right pane. */
"use client";

import { SkillsWorkbench } from "./_components/SkillsWorkbench";
import { useTranslations } from "next-intl";
import { EmptyState } from "@devdigest/ui";

export default function SkillsPage() {
  const t = useTranslations("skills");
  return (
    <SkillsWorkbench activeId={null}>
      <EmptyState icon="Sparkles" title={t("page.selectPrompt.title")} body={t("page.selectPrompt.body")} />
    </SkillsWorkbench>
  );
}
