import { describe, expect, it } from "vitest";
import { parseSkillMarkdown } from "@/lib/skills/parser";

const valid = `---
name: my-skill
description: Does a thing
version: 1.0.0
allowed-tools: Read, Grep
compatibility:
  - agent: Claude Code
    minVersion: "2.0"
---

# Instructions
Use this skill to do a thing.
`;

describe("parseSkillMarkdown", () => {
  it("parses a valid skill", () => {
    const r = parseSkillMarkdown(valid);
    expect(r.ok).toBe(true);
    expect(r.skill?.name).toBe("my-skill");
    expect(r.skill?.version).toBe("1.0.0");
    expect(r.skill?.allowedTools).toEqual(["Read", "Grep"]);
    expect(r.skill?.compatibility).toEqual([{ agent: "Claude Code", minVersion: "2.0" }]);
  });

  it("rejects a missing name", () => {
    const r = parseSkillMarkdown("---\ndescription: x\n---\nbody");
    expect(r.ok).toBe(false);
    expect(r.errors.some((e) => e.startsWith("name"))).toBe(true);
  });

  it("rejects a missing description", () => {
    const r = parseSkillMarkdown("---\nname: ok\n---\nbody");
    expect(r.ok).toBe(false);
    expect(r.errors.some((e) => e.startsWith("description"))).toBe(true);
  });

  it("rejects an invalid name with uppercase and spaces", () => {
    const r = parseSkillMarkdown("---\nname: Bad Name!\ndescription: x\n---\nbody");
    expect(r.ok).toBe(false);
  });

  it("rejects an empty body", () => {
    const r = parseSkillMarkdown("---\nname: ok\ndescription: x\n---\n");
    expect(r.ok).toBe(false);
  });

  it("normalizes map-form compatibility", () => {
    const r = parseSkillMarkdown(`---
name: x
description: d
compatibility:
  "Claude Code": ">=2.0"
  Cursor: "*"
---
body`);
    expect(r.ok).toBe(true);
    expect(r.skill?.compatibility).toEqual([{ agent: "Claude Code", minVersion: "2.0" }, { agent: "Cursor" }]);
  });

  it("normalizes string allowed-tools", () => {
    const r = parseSkillMarkdown(`---
name: x
description: d
allowed-tools: Bash, Read
---
body`);
    expect(r.ok).toBe(true);
    expect(r.skill?.allowedTools).toEqual(["Bash", "Read"]);
  });
});
