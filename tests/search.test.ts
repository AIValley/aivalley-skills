import { describe, expect, it } from "vitest";
import { buildSkillWhere } from "@/lib/search";

describe("buildSkillWhere", () => {
  it("returns empty where for no params", () => {
    expect(buildSkillWhere({})).toEqual({});
  });

  it("adds an OR query", () => {
    const w = buildSkillWhere({ q: "pdf" }) as { OR: unknown[] };
    expect(w.OR).toHaveLength(3);
  });

  it("adds status", () => {
    expect(buildSkillWhere({ status: "PUBLISHED" })).toEqual({ status: "PUBLISHED" });
  });

  it("combines query with status via AND", () => {
    const w = buildSkillWhere({ q: "pdf", status: "PUBLISHED" }) as { AND: unknown[] };
    expect(w.AND).toHaveLength(2);
  });
});
