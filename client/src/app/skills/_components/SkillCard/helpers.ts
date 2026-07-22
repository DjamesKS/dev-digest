import type { Skill } from "@devdigest/shared";

/**
 * An imported/extracted/community skill is untrusted until it's been vetted
 * and enabled by hand. `manual` skills are trusted from the start.
 */
export function isUnvetted(sk: Pick<Skill, "source" | "enabled">): boolean {
  return sk.source !== "manual" && !sk.enabled;
}
