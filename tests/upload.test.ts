import AdmZip from "adm-zip";
import { describe, expect, it } from "vitest";
import { parseSkillZip, safeEntryPath } from "@/lib/skills/ingest/upload";

const SKILL_MD = "---\nname: x\ndescription: d\n---\nbody";

describe("safeEntryPath", () => {
  it("rejects path traversal", () => {
    expect(safeEntryPath("../evil.txt")).toBeNull();
    expect(safeEntryPath("a/../../evil.txt")).toBeNull();
    expect(safeEntryPath("a/../evil.txt")).toBeNull();
  });

  it("rejects absolute and drive paths", () => {
    expect(safeEntryPath("/etc/passwd")).toBeNull();
    expect(safeEntryPath("C:\\evil.txt")).toBeNull();
  });

  it("allows normal and dot-prefixed paths", () => {
    expect(safeEntryPath("SKILL.md")).toBe("SKILL.md");
    expect(safeEntryPath("scripts/run.py")).toBe("scripts/run.py");
    expect(safeEntryPath("./SKILL.md")).toBe("SKILL.md");
  });
});

describe("parseSkillZip", () => {
  it("parses a valid zip", () => {
    const zip = new AdmZip();
    zip.addFile("SKILL.md", Buffer.from(SKILL_MD));
    zip.addFile("scripts/run.py", Buffer.from("print('hi')"));
    const result = parseSkillZip(zip.toBuffer());
    expect(result.files.some((f) => f.relativePath === "SKILL.md")).toBe(true);
    expect(result.files.some((f) => f.relativePath === "scripts/run.py")).toBe(true);
  });

  it("rejects zips without SKILL.md", () => {
    const zip = new AdmZip();
    zip.addFile("README.md", Buffer.from("x"));
    expect(() => parseSkillZip(zip.toBuffer())).toThrow(/未找到 SKILL.md/);
  });

  it("parses a skill nested in a subdirectory", () => {
    const zip = new AdmZip();
    zip.addFile("my-skill/SKILL.md", Buffer.from(SKILL_MD));
    zip.addFile("my-skill/ref.md", Buffer.from("ref"));
    zip.addFile("README.md", Buffer.from("top-level, should be ignored"));
    const result = parseSkillZip(zip.toBuffer());
    expect(result.relativeDir).toBe("my-skill");
    expect(result.files.every((f) => !f.relativePath.includes("README.md"))).toBe(true);
  });
});
