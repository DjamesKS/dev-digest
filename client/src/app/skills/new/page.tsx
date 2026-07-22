/* Route: /skills/new (create mode). Renders the shared SkillsWorkbench shell
   with SkillEditor's create-mode Config tab in the right pane. */
"use client";

import { SkillsWorkbench } from "../_components/SkillsWorkbench";
import { SkillEditor } from "../[id]/_components/SkillEditor";

export default function NewSkillPage() {
  return (
    <SkillsWorkbench activeId={null}>
      <SkillEditor mode="create" tab="config" onTab={() => {}} />
    </SkillsWorkbench>
  );
}
