/* /skills/:id — Skill detail (edit mode). Tab state lives in ?tab=, mirroring
   agents/[id]/page.tsx. The left skill list now lives in SkillsWorkbench
   (shared across all 3 /skills routes) instead of being inlined here. */
"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { ErrorState, Skeleton } from "@devdigest/ui";
import { SkillsWorkbench } from "../_components/SkillsWorkbench";
import { SkillEditor } from "./_components/SkillEditor";
import { useSkill } from "../../../lib/hooks/skills";
import { ApiError } from "../../../lib/api";

const VALID_TABS = ["config", "preview", "stats", "versions"];

export default function SkillDetailPage() {
  const { id } = useParams<{ id: string }>();
  const search = useSearchParams();
  const router = useRouter();
  const { data: skill, isLoading, isError, error, refetch } = useSkill(id);

  const tab = VALID_TABS.includes(search.get("tab") ?? "") ? search.get("tab")! : "config";
  const setTab = (t: string) => {
    const sp = new URLSearchParams(search.toString());
    sp.set("tab", t);
    router.replace(`/skills/${id}?${sp.toString()}`);
  };

  if (isError || (!isLoading && !skill)) {
    return (
      <ErrorState
        fullScreen
        title="Couldn't load this skill"
        body={error instanceof ApiError ? error.message : "The skill could not be loaded."}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <SkillsWorkbench activeId={id}>
      {isLoading || !skill ? (
        <Skeleton height={200} />
      ) : (
        <SkillEditor mode="edit" skill={skill} tab={tab} onTab={setTab} />
      )}
    </SkillsWorkbench>
  );
}
