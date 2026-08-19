import { describe, expect, it } from "vitest";
import { buildSlug, isSemver, normalizeSkillName, splitSlug } from "@/lib/skills/slug";

describe("slug helpers", () => {
  it("normalizes a skill name", () => {
    expect(normalizeSkillName("  My Cool Skill  ")).toBe("my-cool-skill");
    expect(normalizeSkillName("foo_bar")).toBe("foo-bar");
  });

  it("builds a slug", () => {
    expect(buildSlug("owner", "My Skill")).toBe("owner/my-skill");
  });

  it("splits a slug", () => {
    expect(splitSlug("owner/skill")).toEqual({ owner: "owner", name: "skill" });
    expect(splitSlug("noslash")).toBeNull();
    expect(splitSlug("/leading")).toBeNull();
  });

  it("validates semver", () => {
    expect(isSemver("1.2.3")).toBe(true);
    expect(isSemver("1.2.3-beta.1")).toBe(true);
    expect(isSemver("abc")).toBe(false);
    expect(isSemver("1.2")).toBe(false);
  });
});
