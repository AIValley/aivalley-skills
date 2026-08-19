export interface InstallCommandParams {
  source: "GITHUB" | "MANUAL";
  owner: string;
  name: string;
  sourceUrl?: string;
  sourcePath?: string;
  version?: string;
}

export interface InstallCommand {
  label: string;
  command: string;
}

/**
 * 生成技能安装命令。优先推荐 aivalley CLI（其按 `<owner>/<name>` 从网站
 * registry 拉取），并保留 git 克隆与 ZIP 下载作为回退。
 */
export function buildInstallCommands(params: InstallCommandParams): InstallCommand[] {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");
  const { owner, name } = params;
  const slug = `${owner}/${name}`;

  const commands: InstallCommand[] = [
    {
      label: "aivalley CLI 安装（推荐）",
      command: `aivalley skills add ${slug}`,
    },
    {
      label: "安装到 Claude Code",
      command: `aivalley skills install --skill ${name} --claude-code`,
    },
  ];

  if (params.source === "GITHUB" && params.sourceUrl) {
    const repo = params.sourceUrl.replace(/\.git$/, "").replace(/\/$/, "");
    commands.push({
      label: "从 Git 仓库直接克隆",
      command: `git clone --depth 1 ${repo}`,
    });
  }

  commands.push({
    label: "手动下载 ZIP",
    command: `curl -L "${siteUrl}/api/v1/skills/${encodeURIComponent(owner)}/${encodeURIComponent(name)}/download?format=zip" -o ${name}.zip`,
  });

  return commands;
}
