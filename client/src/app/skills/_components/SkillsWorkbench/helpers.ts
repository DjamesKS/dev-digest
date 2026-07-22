import type { SkillWithCount } from "../../../../lib/hooks/skills";

/** Case-insensitive filter over a skill's name + description (mirrors AgentsListView/helpers.ts's filterAgents). */
export function filterSkills(skills: SkillWithCount[], search: string): SkillWithCount[] {
  const q = search.trim().toLowerCase();
  if (!q) return skills;
  return skills.filter((sk) => `${sk.name} ${sk.description}`.toLowerCase().includes(q));
}
