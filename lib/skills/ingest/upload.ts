import AdmZip from "adm-zip";
import path from "node:path";
import { MAX_FILE_SIZE, MAX_SKILL_SIZE } from "@/lib/constants";

export interface UploadedFile {
  relativePath: string;
  content: Buffer;
  size: number;
}

export interface UploadedSkill {
  relativeDir: string;
  files: UploadedFile[];
}

export function safeEntryPath(entryName: string): string | null {
  const normalized = entryName.replace(/\\/g, "/");
  if (normalized.startsWith("/") || /^[a-zA-Z]:/.test(normalized)) return null;
  const clean = normalized.split("/").filter((p) => p !== "" && p !== ".");
  if (clean.some((p) => p === "..")) return null;
  return clean.join("/");
}

export function parseSkillZip(buffer: Buffer): UploadedSkill {
  const zip = new AdmZip(buffer);
  const entries = zip.getEntries();
  const skillMdEntries = entries.filter(
    (e) => !e.isDirectory && path.posix.basename(e.entryName.replace(/\\/g, "/")) === "SKILL.md",
  );

  if (skillMdEntries.length === 0) throw new Error("压缩包中未找到 SKILL.md");
  if (skillMdEntries.length > 1) throw new Error("压缩包包含多个 SKILL.md，请每个技能单独打包");

  const skillMdEntry = skillMdEntries[0];
  const skillDir = path.posix.dirname(skillMdEntry.entryName.replace(/\\/g, "/"));

  const files: UploadedFile[] = [];
  let total = 0;

  for (const entry of entries) {
    if (entry.isDirectory) continue;
    const safe = safeEntryPath(entry.entryName);
    if (safe === null) throw new Error(`非法路径: ${entry.entryName}`);
    if (skillDir !== "." && !safe.startsWith(`${skillDir}/`)) continue;
    const relativePath = skillDir === "." ? safe : safe.slice(skillDir.length + 1);
    if (!relativePath) continue;
    const data = entry.getData();
    if (data.length > MAX_FILE_SIZE) continue;
    total += data.length;
    if (total > MAX_SKILL_SIZE) throw new Error("技能目录超过大小限制");
    files.push({ relativePath, content: data, size: data.length });
  }

  if (!files.some((f) => f.relativePath === "SKILL.md")) throw new Error("SKILL.md 解析失败");
  return { relativeDir: skillDir || ".", files };
}
