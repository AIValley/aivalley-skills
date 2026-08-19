import { describe, expect, it } from "vitest";
import { buildStorageKey } from "@/lib/skills/storage";

describe("buildStorageKey", () => {
  it("builds a versioned key", () => {
    expect(buildStorageKey("owner", "skill", "1.0.0", "SKILL.md")).toBe(
      "skills/owner/skill/1.0.0/SKILL.md",
    );
  });

  it("nests subdirectories", () => {
    expect(buildStorageKey("o", "n", "2.0.0", "scripts/run.py")).toBe(
      "skills/o/n/2.0.0/scripts/run.py",
    );
  });
});
