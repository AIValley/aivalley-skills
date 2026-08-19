import matter from "gray-matter";
import { z } from "zod";

export interface CompatibilityInput {
  agent: string;
  minVersion?: string;
  maxVersion?: string;
}

export interface ParsedSkill {
  name: string;
  description: string;
  version?: string;
  license?: string;
  author?: string;
  homepage?: string;
  allowedTools: string[];
  compatibility: CompatibilityInput[];
  metadata: Record<string, unknown>;
  body: string;
}

export interface ParseResult {
  ok: boolean;
  errors: string[];
  skill: ParsedSkill | null;
}

const nameSchema = z
  .string()
  .min(1, "name 不能为空")
  .max(64, "name 最多 64 个字符")
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "name 必须是 kebab-case（小写字母/数字，连字符分隔，无首尾或连续连字符）");

const descriptionSchema = z
  .string()
  .min(1, "description 不能为空")
  .max(1024, "description 最多 1024 个字符");

function splitVersionRange(range: string): { minVersion?: string; maxVersion?: string } {
  const out: { minVersion?: string; maxVersion?: string } = {};
  for (const token of range.trim().split(/\s+/)) {
    if (token === "" || token === "*") continue;
    if (token.startsWith(">=")) out.minVersion = token.slice(2);
    else if (token.startsWith(">")) out.minVersion = token.slice(1);
    else if (token.startsWith("<=")) out.maxVersion = token.slice(2);
    else if (token.startsWith("<")) out.maxVersion = token.slice(1);
    else if (/^\d/.test(token)) out.minVersion = token;
  }
  return out;
}

function normalizeCompatibility(value: unknown): CompatibilityInput[] {
  if (value == null) return [];

  if (Array.isArray(value)) {
    const out: CompatibilityInput[] = [];
    for (const item of value) {
      if (typeof item === "string") {
        const [agent, ...rest] = item.trim().split(/\s+/);
        if (!agent) continue;
        out.push({ agent, ...splitVersionRange(rest.join(" ")) });
      } else if (item && typeof item === "object") {
        const rec = item as Record<string, unknown>;
        const agent = (rec.agent ?? rec.name) as string | undefined;
        if (!agent) continue;
        out.push({
          agent,
          minVersion: (rec.minVersion ?? rec.min_version) as string | undefined,
          maxVersion: (rec.maxVersion ?? rec.max_version) as string | undefined,
        });
      }
    }
    return out;
  }

  if (typeof value === "object") {
    const out: CompatibilityInput[] = [];
    for (const [agent, range] of Object.entries(value as Record<string, unknown>)) {
      if (typeof range === "string") {
        out.push({ agent, ...splitVersionRange(range) });
      } else if (range && typeof range === "object") {
        const rec = range as Record<string, unknown>;
        out.push({
          agent,
          minVersion: rec.min_version as string | undefined,
          maxVersion: rec.max_version as string | undefined,
        });
      }
    }
    return out;
  }

  if (typeof value === "string") {
    const [agent, ...rest] = value.trim().split(/\s+/);
    if (!agent) return [];
    return [{ agent, ...splitVersionRange(rest.join(" ")) }];
  }

  return [];
}

function normalizeAllowedTools(value: unknown): string[] {
  if (value == null) return [];
  if (typeof value === "string") {
    return value.split(",").map((s) => s.trim()).filter(Boolean);
  }
  if (Array.isArray(value)) {
    return value.map((s) => String(s).trim()).filter(Boolean);
  }
  return [];
}

export function parseSkillMarkdown(raw: string): ParseResult {
  const fail = (errors: string[]): ParseResult => ({ ok: false, errors, skill: null });

  let data: Record<string, unknown>;
  let content: string;
  try {
    const parsed = matter(raw);
    data = (parsed.data ?? {}) as Record<string, unknown>;
    content = parsed.content;
  } catch (e) {
    return fail([`YAML frontmatter 解析失败: ${e instanceof Error ? e.message : String(e)}`]);
  }

  const errors: string[] = [];
  const nameResult = nameSchema.safeParse(data.name);
  if (!nameResult.success) {
    errors.push(`name: ${nameResult.error.issues.map((i) => i.message).join("; ")}`);
  }
  const descriptionResult = descriptionSchema.safeParse(data.description);
  if (!descriptionResult.success) {
    errors.push(`description: ${descriptionResult.error.issues.map((i) => i.message).join("; ")}`);
  }
  if (!content || !content.trim()) {
    errors.push("SKILL.md 正文不能为空");
  }

  if (errors.length > 0) return fail(errors);
  if (!nameResult.success || !descriptionResult.success) return fail(errors);

  const metadata = data.metadata && typeof data.metadata === "object" ? data.metadata : {};

  const skill: ParsedSkill = {
    name: nameResult.data,
    description: descriptionResult.data,
    version: typeof data.version === "string" ? data.version : undefined,
    license: typeof data.license === "string" ? data.license : undefined,
    author: typeof data.author === "string" ? data.author : undefined,
    homepage: typeof data.homepage === "string" ? data.homepage : undefined,
    allowedTools: normalizeAllowedTools(data["allowed-tools"] ?? data.allowedTools),
    compatibility: normalizeCompatibility(data.compatibility),
    metadata: metadata as Record<string, unknown>,
    body: content,
  };

  return { ok: true, errors: [], skill };
}
