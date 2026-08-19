import { describe, expect, it } from "vitest";
import { buildInstallCommands } from "@/lib/skills/install";

describe("buildInstallCommands", () => {
  it("emits the aivalley CLI add command first", () => {
    const cmds = buildInstallCommands({ source: "MANUAL", owner: "o", name: "n" });
    expect(cmds[0].command).toBe("aivalley skills add o/n");
  });

  it("includes an install-to-agent command", () => {
    const cmds = buildInstallCommands({ source: "MANUAL", owner: "o", name: "n" });
    expect(cmds.some((c) => c.command.includes("aivalley skills install") && c.command.includes("--claude-code"))).toBe(true);
  });

  it("includes a git clone command for github source", () => {
    const cmds = buildInstallCommands({
      source: "GITHUB",
      owner: "o",
      name: "n",
      sourceUrl: "https://github.com/o/repo.git",
    });
    expect(cmds.some((c) => c.command.includes("git clone --depth 1"))).toBe(true);
  });

  it("includes a ZIP download fallback", () => {
    const cmds = buildInstallCommands({ source: "MANUAL", owner: "o", name: "n" });
    expect(cmds.some((c) => c.command.includes("/download?format=zip"))).toBe(true);
  });
});
