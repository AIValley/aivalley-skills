import { prisma } from "@/lib/db";
import { cleanupDir, cloneRepoShallow, getCommitSha, scanSkills } from "./github";
import { ingestSkill } from "./persist";
import { parseSkillZip } from "./upload";

export interface Owner {
  id: string;
  handle: string;
}

export async function syncRepoForUser(owner: Owner, repoUrl: string, ref?: string) {
  const dir = cloneRepoShallow(repoUrl, ref);
  try {
    const commitSha = getCommitSha(dir);
    const skills = scanSkills(dir);
    if (skills.length === 0) throw new Error("仓库中未找到 SKILL.md");
    const results = [];
    for (const s of skills) {
      results.push(
        await ingestSkill({
          owner: owner.handle,
          userId: owner.id,
          source: "GITHUB",
          sourceUrl: repoUrl,
          sourcePath: s.relativeDir === "." ? undefined : s.relativeDir,
          sourceRef: commitSha,
          skillDir: s,
          initialStatus: "PENDING_REVIEW",
        }),
      );
    }
    return { commitSha, results };
  } finally {
    cleanupDir(dir);
  }
}

export async function ingestZipForUser(owner: Owner, buffer: Buffer) {
  const uploaded = parseSkillZip(buffer);
  return ingestSkill({
    owner: owner.handle,
    userId: owner.id,
    source: "MANUAL",
    sourceRef: new Date().toISOString(),
    skillDir: uploaded,
    initialStatus: "PENDING_REVIEW",
  });
}

export async function ingestTextForUser(owner: Owner, raw: string) {
  const content = Buffer.from(raw, "utf8");
  return ingestSkill({
    owner: owner.handle,
    userId: owner.id,
    source: "MANUAL",
    sourceRef: new Date().toISOString(),
    skillDir: {
      relativeDir: ".",
      files: [{ relativePath: "SKILL.md", content, size: content.length }],
    },
    initialStatus: "PENDING_REVIEW",
  });
}

export async function resyncRepoByUrl(repoUrl: string, ref?: string) {
  const existing = await prisma.skill.findFirst({
    where: { sourceUrl: repoUrl, source: "GITHUB", userId: { not: null } },
    select: { ownerHandle: true, userId: true },
  });
  if (!existing || !existing.userId) {
    return { synced: 0, reason: "未找到可重同步的技能" };
  }
  const { results } = await syncRepoForUser(
    { id: existing.userId, handle: existing.ownerHandle },
    repoUrl,
    ref,
  );
  return { synced: results.filter((r) => r.ok).length };
}

export interface RunSyncParams {
  jobId: string;
  owner: string;
  repoUrl: string;
  ref?: string;
}

export async function createSyncJob(skillId: string, repoUrl: string, ref?: string) {
  return prisma.syncJob.create({
    data: { skillId, repoUrl, ref, status: "QUEUED" },
  });
}

export async function runSyncJob(params: RunSyncParams): Promise<void> {
  await prisma.syncJob.update({
    where: { id: params.jobId },
    data: { status: "RUNNING", startedAt: new Date(), error: null },
  });

  let dir: string | null = null;
  try {
    dir = cloneRepoShallow(params.repoUrl, params.ref);
    const commitSha = getCommitSha(dir);
    const skills = scanSkills(dir);
    if (skills.length === 0) {
      throw new Error("仓库中未找到 SKILL.md");
    }

    for (const s of skills) {
      await ingestSkill({
        owner: params.owner,
        source: "GITHUB",
        sourceUrl: params.repoUrl,
        sourcePath: s.relativeDir === "." ? undefined : s.relativeDir,
        sourceRef: commitSha,
        skillDir: s,
        initialStatus: "PENDING_REVIEW",
      });
    }

    await prisma.syncJob.update({
      where: { id: params.jobId },
      data: { status: "SUCCESS", finishedAt: new Date() },
    });
  } catch (e) {
    await prisma.syncJob.update({
      where: { id: params.jobId },
      data: {
        status: "FAILED",
        error: e instanceof Error ? e.message : String(e),
        finishedAt: new Date(),
      },
    });
    throw e;
  } finally {
    if (dir) cleanupDir(dir);
  }
}
