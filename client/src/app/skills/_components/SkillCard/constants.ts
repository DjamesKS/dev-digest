import type { SkillSource } from "@devdigest/shared";
import type { IconName } from "@devdigest/ui";

/**
 * Source → icon mapping for the source badge. The vendored icon set has no
 * Link2/Paperclip, so these are the closest existing icons (Edit is aliased
 * to Pencil in icons.tsx). Hardcoded here rather than in i18n, matching how
 * AgentCard hardcodes MODEL_COLOR in its own constants.ts.
 */
export const SOURCE_ICON: Record<SkillSource, IconName> = {
  manual: "Edit",
  extracted: "FileText",
  community: "Globe",
  imported_url: "Link",
};
