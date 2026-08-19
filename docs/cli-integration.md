# CLI 集成（aivalley）

网站与 [`aivalley` CLI](../README.md) 双向集成。CLI 通过公共 API 消费本 registry，网站详情页推荐用 CLI 安装。

## 网站 → CLI（安装命令）

详情页的安装命令由 `lib/skills/install.ts` 生成：

| 优先级 | 命令 | 说明 |
| --- | --- | --- |
| 推荐 | `aivalley skills add <owner>/<name>` | 从 registry 拉取并加入本地技能库 |
| 安装到 agent | `aivalley skills install --skill <name> --claude-code` | 把已入库技能装到 Claude Code |
| 回退（仅 GitHub 源） | `git clone --depth 1 <repo>` | 直接克隆原始仓库 |
| 回退 | `curl -L <site>/api/v1/skills/<owner>/<name>/download?format=zip` | 手动下载 ZIP |

## CLI → 网站（registry 来源）

CLI 把 `<owner>/<name>` 形式的来源解析为 registry 引用，指向环境变量 `AIVALLEY_REGISTRY_URL`（默认 `http://localhost:3000`）。

```bash
export AIVALLEY_REGISTRY_URL=https://skills.example.com
aivalley skills add aivalley/code-review        # 拉详情 + 下载 zip + 解包入库
aivalley skills search pdf --registry           # 远程搜索
aivalley skills install aivalley/code-review --claude-code
aivalley skills update --skill code-review      # 按 registry 版本增量更新
```

## 端点契约

| 用途 | 端点 | CLI 使用方式 |
| --- | --- | --- |
| 详情/版本 | `GET /api/v1/skills/:owner/:name` | 取 `latestVersion.version`、`license` |
| 搜索 | `GET /api/v1/skills?q=` | `search --registry` |
| 下载 | `GET /api/v1/skills/:owner/:name/download?format=zip` | 解包后入库 |

## 元数据映射

CLI 侧 `.aivalley.json` 对 registry 来源记录：

```json
{
  "name": "code-review",
  "source": "http://localhost:3000/aivalley/code-review",
  "type": "registry",
  "version": "1.0.0",
  "owner": "aivalley",
  "license": "MIT",
  "installedAt": "…"
}
```

- `type` = `registry`（区别于 `git` / `local`）。
- `version` 取 registry 返回的 `latestVersion.version`。
- `update` 依据 `owner` + `name` 重新拉取并比较版本，旧版本归档到 `~/.aivalley/.archives/`。

## ZIP 约定

下载 ZIP 中技能文件位于**压缩包根目录**（`SKILL.md`、`scripts/*` 等），CLI 直接解包到 `~/.aivalley/skills/<name>/`。

## 说明

- 仅由「GitHub 同步 / 上传」入库的技能在 Storage 中有实际文件；`db:seed` 的示例技能也已上传 SKILL.md，可正常下载。
- 下载会记录安装事件（一小时去重），`installCount` 自增。
