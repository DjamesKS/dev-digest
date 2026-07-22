/* SkillsWorkbench — the shared shell all 3 /skills routes render: an
   AppShell wrapper, a fixed-width left column (search + Add Skill dropdown +
   the skill list), and a right pane that renders whatever the calling page
   passed in (an empty-state prompt, a loading skeleton, or a SkillEditor).
   Mirrors AgentEditorPage's left-column layout, factored into a component
   since (unlike Agents, which has a single editor route) Skills has 3 routes
   sharing this shell. */
"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button, Dropdown, EmptyState, ErrorState, Skeleton, Icon } from "@devdigest/ui";
import { AppShell } from "../../../../components/app-shell";
import { useSkills, useUpdateSkill } from "../../../../lib/hooks/skills";
import { SkillCard } from "../SkillCard";
import { AddSkillDrawer } from "../AddSkillDrawer";
import { filterSkills } from "./helpers";
import { s } from "./styles";

export function SkillsWorkbench({
  activeId,
  children,
}: {
  activeId: string | null;
  children: React.ReactNode;
}) {
  const t = useTranslations("skills");
  const router = useRouter();
  const { data: skills, isLoading, isError, refetch } = useSkills();
  const update = useUpdateSkill();
  const [search, setSearch] = React.useState("");
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  const list = filterSkills(skills ?? [], search);

  return (
    <AppShell crumb={[{ label: t("page.crumbLab") }, { label: t("page.crumbSkills") }]}>
      {drawerOpen && <AddSkillDrawer onClose={() => setDrawerOpen(false)} />}
      <div style={s.shell}>
        {/* left: skill list */}
        <div style={s.left}>
          <div style={s.leftHeader}>
            <div style={s.leftHeaderRow}>
              <h1 style={s.h1}>{t("page.heading")}</h1>
              <Dropdown
                width={210}
                align="right"
                trigger={
                  <Button kind="primary" size="sm" icon="Plus" iconRight="ChevronDown">
                    {t("page.addSkill")}
                  </Button>
                }
                items={[
                  { label: t("page.createFromScratch"), icon: "Edit", onClick: () => router.push("/skills/new") },
                  { label: t("page.menu.fromFile"), icon: "Upload", onClick: () => setDrawerOpen(true) },
                ]}
              />
            </div>
            <div style={s.search}>
              <Icon.Search size={13} style={s.searchIcon} />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t("page.searchPlaceholder")}
                style={s.searchInput}
              />
            </div>
          </div>

          <div style={s.list}>
            {isLoading && (
              <div style={s.skeletonWrap}>
                <Skeleton height={92} />
                <Skeleton height={92} />
                <Skeleton height={92} />
              </div>
            )}
            {isError && <ErrorState body={t("page.loadError")} onRetry={() => refetch()} />}
            {!isLoading && !isError && list.length === 0 && (
              <EmptyState
                icon="Sparkles"
                title={t("page.empty.title")}
                body={t("page.empty.body")}
                cta={t("page.empty.cta")}
                onCta={() => setDrawerOpen(true)}
              />
            )}
            {list.map((sk) => (
              <SkillCard
                key={sk.id}
                sk={sk}
                active={sk.id === activeId}
                onClick={() => router.push(`/skills/${sk.id}`)}
                onToggle={(enabled) => update.mutate({ id: sk.id, patch: { enabled } })}
              />
            ))}
          </div>
        </div>

        {/* right: whatever the calling page rendered */}
        <div style={s.right}>{children}</div>
      </div>
    </AppShell>
  );
}
