# 公共 REST API

基础路径：`/api/v1`。读接口公开；写接口按需鉴权；下载/安装事件有 IP 限流。

## 列表 / 搜索

```
GET /api/v1/skills?q=&category=&tag=&agent=&sort=&page=&pageSize=
```

| 参数 | 说明 |
| --- | --- |
| `q` | 关键词，匹配名称/描述/作者（大小写不敏感） |
| `category` | 分类 slug |
| `tag` | 标签 slug |
| `agent` | 兼容的 agent 名（如 `Claude Code`） |
| `sort` | `latest`（默认）/ `installs` / `favorites` |
| `page` / `pageSize` | 分页（pageSize 上限 100） |

响应：

```json
{
  "data": [
    {
      "owner": "aivalley", "name": "code-review", "slug": "aivalley/code-review",
      "description": "…", "license": "MIT", "source": "MANUAL",
      "installCount": 1, "favoriteCount": 0, "featured": false,
      "createdAt": "…", "compatibility": ["Claude Code", "Cursor"]
    }
  ],
  "meta": { "total": 1, "page": 1, "pageSize": 20, "totalPages": 1 }
}
```

## 详情

```
GET /api/v1/skills/:owner/:name
```

响应包含元数据 + `author` + `compatibility` + `tags` + `latestVersion`。仅返回 `PUBLISHED` 技能，否则 `404`。

## 版本列表

```
GET /api/v1/skills/:owner/:name/versions
```

```json
{ "owner": "aivalley", "name": "code-review",
  "versions": [{ "version": "1.0.0", "changelog": null, "sourceRef": null,
                 "fileCount": 1, "sizeBytes": 520, "createdAt": "…" }] }
```

## 安装命令

```
GET /api/v1/skills/:owner/:name/install
```

```json
{ "owner": "aivalley", "name": "code-review",
  "commands": [
    { "label": "aivalley CLI 安装（推荐）", "command": "aivalley skills add aivalley/code-review" },
    { "label": "安装到 Claude Code", "command": "aivalley skills install --skill code-review --claude-code" }
  ] }
```

## 下载

```
GET /api/v1/skills/:owner/:name/download?version=&format=zip
```

- `format=zip`（默认）；`tar.gz` 暂不支持（`400`）。
- 返回 `application/zip`，文件位于压缩包根目录（`SKILL.md`、`scripts/*`…）。
- 每次下载记录 `InstallEvent`（一小时去重），`installCount` 自增。

## 记录安装

```
POST /api/v1/skills/:owner/:name/install-event
Content-Type: application/json
{ "agent": "Claude Code" }
```

响应 `{ "ok": true, "installCount": N }`；IP 限流（20 次/分钟），`429` 超限。

## 触发 GitHub 重同步

```
POST /api/github/sync?repoUrl=https://github.com/owner/repo
```

鉴权：设置了 `GITHUB_WEBHOOK_SECRET` 时校验 `x-hub-signature-256` 签名，否则要求管理员会话。响应 `{ "ok": true, "synced": N }`。

## 认证

- Supabase Auth 会话通过 cookie 传递；服务端接口用 `getCurrentUser()` / `requireUser()` / `requireAdmin()` 校验。
- 公开 API 均为只读，无需鉴权（限流保护）。
- 管理接口（审核、重同步）要求 `ADMIN`。
