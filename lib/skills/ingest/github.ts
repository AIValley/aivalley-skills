import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { MAX_FILE_SIZE, MAX_SKILL_SIZE } from "@/lib/constants";

export interface ScannedFile {
  relativePath: string;
  content: Buffer;
  size: number;
}

export interface ScannedSkill {
  relativeDir: string;
  files: ScannedFile[];
}

export function cloneRepoShallow(repoUrl: string, ref?: string, timeoutMs = 60_000): string {
  const dir = mkdtempSync(path.join(os.tmpdir(), "skill-repo-"));
  const args = ["clone", "--depth", "1", "--single-branch"];
  if (ref) args.push("--branch", ref);
  args.push(repoUrl, dir);
  try {
    execFileSync("git", args, {
      stdio: "pipe",
      timeout: timeoutMs,
      maxBuffer: 16 * 1024 * 1024,
      encoding: "utf8",
    });
  } catch (e) {
    rmSync(dir, { recursive: true, force: true });
    const msg = e instanceof Error ? e.message : String(e);
    throw new Error(`git clone 失败: ${msg}`);
  }
  return dir;
}

export function walkFiles(dir: string, base = ""): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === ".git") continue;
    const rel = base ? `${base}/${entry.name}` : entry.name;
    const abs = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkFiles(abs, rel));
    else if (entry.isFile()) out.push(rel);
  }
  return out;
}

function toPosix(p: string): string {
  return p.split(path.sep).join("/");
}

export function scanSkills(repoDir: string): ScannedSkill[] {
  const allFiles = walkFiles(repoDir);
  const skillMdFiles = allFiles.filter((f) => path.basename(f) === "SKILL.md");
  const results: ScannedSkill[] = [];

  for (const skillMdRel of skillMdFiles) {
    const skillDirRel = path.posix.dirname(toPosix(skillMdRel));
    const skillDirAbs = path.join(repoDir, ...skillDirRel.split("/"));
    const filesInSkill = walkFiles(skillDirAbs);
    const scanned: ScannedFile[] = [];
    let total = 0;

    for (const fRel of filesInSkill) {
      const abs = path.join(skillDirAbs, ...fRel.split("/"));
      const st = statSync(abs);
      if (st.size > MAX_FILE_SIZE) continue;
      total += st.size;
      if (total > MAX_SKILL_SIZE) {
        throw new Error(`技能目录 ${skillDirRel} 超过大小限制`);
      }
      scanned.push({ relativePath: toPosix(fRel), content: readFileSync(abs), size: st.size });
    }

    results.push({ relativeDir: skillDirRel || ".", files: scanned });
  }

  return results;
}

export function cleanupDir(dir: string): void {
  rmSync(dir, { recursive: true, force: true });
}

export function getCommitSha(dir: string): string {
  return execFileSync("git", ["-C", dir, "rev-parse", "HEAD"], {
    encoding: "utf8",
  }).trim();
}
