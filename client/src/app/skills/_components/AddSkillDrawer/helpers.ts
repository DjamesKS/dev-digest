/* helpers.ts — client-side extraction of a skill body from an uploaded file.
   Everything here runs in the browser; nothing is sent to the server until
   the user reviews the extracted preview and confirms. */
import { unzipSync } from "fflate";

export interface ExtractedSkill {
  name: string;
  description: string;
  body: string;
}

/**
 * Parse a leading `---\n...\n---\n` frontmatter block into a flat key/value
 * record. Intentionally tiny (no nesting, no lists, no YAML types) — all we
 * need is optional `name`/`description` strings, so a real YAML dependency
 * would be overkill.
 */
function parseFrontmatter(text: string): { meta: Record<string, string>; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!match) return { meta: {}, body: text };
  const meta: Record<string, string> = {};
  for (const line of (match[1] ?? "").split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i === -1) continue;
    const key = line.slice(0, i).trim();
    const value = line
      .slice(i + 1)
      .trim()
      .replace(/^["']|["']$/g, "");
    if (key) meta[key] = value;
  }
  return { meta, body: text.slice(match[0].length) };
}

/** Derive a name from the first `# Heading` line when frontmatter has none. */
function deriveNameFromHeading(body: string): string {
  const match = /^#\s+(.+)$/m.exec(body);
  return match ? (match[1] ?? "").trim() : "";
}

/** Parse raw markdown/text into a name + description + body, using optional
    frontmatter, falling back to the first heading for the name. */
export function extractFromMarkdown(text: string): ExtractedSkill {
  const { meta, body } = parseFrontmatter(text);
  const name = meta.name || deriveNameFromHeading(body);
  const description = meta.description || "";
  return { name, description, body: body.trim() };
}

/**
 * Extract a skill body from an uploaded `.zip`.
 *
 * SECURITY: only the bytes of SKILL.md (or, failing that, the first *.md
 * entry) are ever decoded as text. Every other entry in the archive —
 * scripts, executables, anything else — is ignored: never read, never
 * executed. This is the whole point of scoping the drawer to markdown only.
 */
export function extractFromZip(buf: ArrayBuffer): ExtractedSkill {
  const files = unzipSync(new Uint8Array(buf));
  const names = Object.keys(files);
  const exact = names.find((n) => n === "SKILL.md");
  const caseInsensitive = names.find((n) => n.toLowerCase() === "skill.md");
  const firstMd = names.find((n) => n.toLowerCase().endsWith(".md"));
  const target = exact ?? caseInsensitive ?? firstMd;
  if (!target) throw new Error("No SKILL.md (or any .md file) found in the zip.");
  const text = new TextDecoder().decode(files[target]);
  return extractFromMarkdown(text);
}

/** Dispatch on file extension: .md/.txt/.markdown read as plain text, .zip
    unpacked in-browser (see extractFromZip for the security note). */
export async function extractSkillFromFile(file: File): Promise<ExtractedSkill> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith(".zip")) {
    return extractFromZip(await file.arrayBuffer());
  }
  if (lower.endsWith(".md") || lower.endsWith(".markdown") || lower.endsWith(".txt")) {
    return extractFromMarkdown(await file.text());
  }
  throw new Error("Unsupported file type. Use .md, .txt, .markdown, or .zip.");
}
