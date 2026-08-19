import { createHash } from "node:crypto";
import { Prisma, type SkillStatus } from "@prisma/client";
import { prisma } from "@/lib/db";
import { parseSkillMarkdown } from "@/lib/skills/parser";
import { buildSlug, isSemver } from "@/lib/skills/slug";
import { buildStorageKey, storage } from "@/lib/skills/storage";
import type { ScannedSkill } from "./github";
import type { UploadedSkill } from "./upload";

export interface IngestInput {
  owner: string;
  userId?: string;
  source: "GITHUB" | "MANUAL";
  sourceUrl?: string;
  sourcePath?: string;
  sourceRef?: string;
  changelog?: string;
  initialStatus?: SkillStatus;
  skillDir: ScannedSkill | UploadedSkill;
}

export interface IngestResult {
  ok: boolean;
  skillId?: string;
  versionId?: string;
  errors?: string[];
}

function toJson(value: unknown): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value ?? {}));
}

function contentTypeFor(filePath: string): string {
  const ext = filePath.split(".").pop()?.toLowerCase() ?? "";
  const map: Record<string, string> = {
    md: "text/markdown",
    txt: "text/plain",
    json: "application/json",
    yaml: "text/yaml",
    yml: "text/yaml",
    js: "text/javascript",
    ts: "text/typescript",
    py: "text/x-python",
    sh: "text/x-sh",
    png: "image/png",
    jpg: "image/jpeg",
    jpeg: "image/jpeg",
    gif: "image/gif",
    svg: "image/svg+xml",
    pdf: "application/pdf",
    zip: "application/zip",
  };
  return map[ext] ?? "application/octet-stream";
}

export async function ingestSkill(input: IngestInput): Promise<IngestResult> {
  const skillMd = input.skillDir.files.find((f) => f.relativePath === "SKILL.md");
  if (!skillMd) return { ok: false, errors: ["缺少 SKILL.md"] };

  const parsed = parseSkillMarkdown(skillMd.content.toString("utf8"));
  if (!parsed.ok || !parsed.skill) return { ok: false, errors: parsed.errors };
  const s = parsed.skill;

  const slug = buildSlug(input.owner, s.name);
  const version =
    s.version && isSemver(s.version)
      ? s.version
      : input.sourceRef ?? new Date().toISOString().slice(0, 10);

  const sizeBytes = input.skillDir.files.reduce((acc, f) => acc + f.size, 0);

  const existing = await prisma.skill.findUnique({ where: { slug } });

  const skill = await prisma.skill.upsert({
    where: { slug },
    update: {
      description: s.description,
      license: s.license ?? null,
      homepage: s.homepage ?? null,
      sourceUrl: input.sourceUrl ?? null,
      sourcePath: input.sourcePath ?? null,
      metadata: toJson(s.metadata),
      allowedTools: s.allowedTools,
    },
    create: {
      ownerHandle: input.owner,
      name: s.name,
      slug,
      description: s.description,
      license: s.license ?? null,
      homepage: s.homepage ?? null,
      source: input.source,
      sourceUrl: input.sourceUrl ?? null,
      sourcePath: input.sourcePath ?? null,
      userId: input.userId ?? null,
      metadata: toJson(s.metadata),
      allowedTools: s.allowedTools,
      status: input.initialStatus ?? "PENDING_REVIEW",
    },
  });

  // Keep published skills published across re-sync; new/rejected skills re-enter review.
  if (existing && existing.status !== "PUBLISHED" && input.initialStatus) {
    await prisma.skill.update({ where: { id: skill.id }, data: { status: input.initialStatus } });
  }

  const existingVersion = await prisma.skillVersion.findUnique({
    where: { skillId_version: { skillId: skill.id, version } },
  });
  if (existingVersion) return { ok: true, skillId: skill.id, versionId: existingVersion.id };

  const ver = await prisma.skillVersion.create({
    data: {
      skillId: skill.id,
      version,
      changelog: input.changelog ?? null,
      body: s.body,
      sourceRef: input.sourceRef ?? null,
      fileCount: input.skillDir.files.length,
      sizeBytes,
    },
  });

  for (const f of input.skillDir.files) {
    const storageKey = buildStorageKey(input.owner, s.name, version, f.relativePath);
    const sha256 = createHash("sha256").update(f.content).digest("hex");
    await storage.put(storageKey, f.content, contentTypeFor(f.relativePath));
    await prisma.skillFile.create({
      data: {
        versionId: ver.id,
        path: f.relativePath,
        contentType: contentTypeFor(f.relativePath),
        sizeBytes: f.size,
        storageKey,
        sha256,
      },
    });
  }

  await prisma.compatibility.deleteMany({ where: { skillId: skill.id } });
  for (const c of s.compatibility) {
    await prisma.compatibility.create({
      data: {
        skillId: skill.id,
        agent: c.agent,
        minVersion: c.minVersion ?? null,
        maxVersion: c.maxVersion ?? null,
      },
    });
  }

  await prisma.skill.update({ where: { id: skill.id }, data: { latestVersionId: ver.id } });

  return { ok: true, skillId: skill.id, versionId: ver.id };
}
