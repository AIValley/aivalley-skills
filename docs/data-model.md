# 数据模型

Prisma schema 位于 `prisma/schema.prisma`，迁移在 `prisma/migrations/`。

## 枚举

| 枚举 | 值 |
| --- | --- |
| `Role` | `USER`, `ADMIN` |
| `SkillSource` | `GITHUB`, `MANUAL` |
| `SkillStatus` | `DRAFT`, `PENDING_REVIEW`, `PUBLISHED`, `REJECTED`, `ARCHIVED` |
| `TagKind` | `CATEGORY`, `TAG` |
| `SyncStatus` | `QUEUED`, `RUNNING`, `SUCCESS`, `FAILED` |
| `ModerationAction` | `APPROVE`, `REJECT`, `ARCHIVE`, `UNPUBLISH` |

## 模型

### User

本地用户表，`id` 即 Supabase Auth 的 auth uid。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | String (PK) | Supabase auth uid |
| `email` | String? @unique | 邮箱 |
| `name` | String? | 昵称 |
| `image` | String? | 头像 |
| `handle` | String? @unique | 用户名（技能命名空间） |
| `bio` | String? | 简介 |
| `role` | Role | USER / ADMIN |
| `createdAt` / `updatedAt` | DateTime | 时间戳 |

关系：`skills`、`reviews`、`favorites`、`installEvents`、`moderation`。

### Skill

一个技能 = `ownerHandle/name`（`slug` 全局唯一）。

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `id` | String (PK) | |
| `userId` | String? → User | 提交者（SetNull） |
| `ownerHandle` | String | 命名空间（用户 handle） |
| `name` | String | 技能名（kebab-case） |
| `slug` | String @unique | `ownerHandle/name` |
| `description` | String (Text) | 摘要 |
| `license` / `homepage` | String? | |
| `source` | SkillSource | 来源类型 |
| `sourceUrl` / `sourcePath` | String? | GitHub 仓库 URL / 仓库内相对路径 |
| `metadata` | Json? | SKILL.md 其余 frontmatter |
| `allowedTools` | String[] | 允许的工具 |
| `status` | SkillStatus | 审核状态 |
| `latestVersionId` | String? | 最新版本 id |
| `installCount` / `favoriteCount` | Int | 统计 |
| `featured` | Boolean | 精选标记 |
| `publishedAt` | DateTime? | 发布时间 |

关系：`versions`、`tags`（多对多）、`compatibility`、`reviews`、`favorites`、`installEvents`、`syncJobs`、`moderation`。

### SkillVersion

| 字段 | 说明 |
| --- | --- |
| `skillId` → Skill (Cascade) | 所属技能 |
| `version` | 版本号（semver），与 skillId 联合唯一 |
| `changelog` | 变更说明 |
| `body` | SKILL.md 正文（镜像，供渲染与检索） |
| `sourceRef` | commit SHA 或上传时间戳 |
| `fileCount` / `sizeBytes` | 统计 |

### SkillFile

| 字段 | 说明 |
| --- | --- |
| `versionId` → SkillVersion (Cascade) | 所属版本 |
| `path` | 技能目录内相对路径（与 versionId 联合唯一） |
| `contentType` / `sizeBytes` | 文件元信息 |
| `storageKey` | Supabase Storage 对象键（`skills/{owner}/{name}/{version}/{path}`） |
| `sha256` | 内容哈希（可选） |

### Tag

分类与标签统一用 `kind` 区分（`CATEGORY` / `TAG`），与 Skill 多对多。字段：`slug` @unique、`name`、`kind`、`description`、`icon`。

### Compatibility

| 字段 | 说明 |
| --- | --- |
| `skillId` → Skill (Cascade) | 所属技能 |
| `agent` | 兼容的 agent 名（Claude Code、Cursor、Codex CLI 等），与 skillId 联合唯一 |
| `minVersion` / `maxVersion` | 版本范围 |

### Review / Favorite

- `Review`：`skillId` + `userId` 联合唯一，`rating`（1–5）、`title`、`body`。
- `Favorite`：`skillId` + `userId` 联合唯一。

### InstallEvent

下载/安装埋点。`ipHash` 为客户端 IP 的 SHA-256 前缀；`(ipHash, skillId, createdAt)` 用于一小时窗口去重。

### SyncJob

GitHub 同步任务：`skillId`、`repoUrl`、`ref`、`status`、`error`、时间戳。

### ModerationLog

审核审计：`skillId`、`actorId`、`action`、`reason`、`createdAt`。

## 索引

- `Skill`：`status`、`ownerHandle`、`installCount`、`favoriteCount`、`createdAt`。
- 搜索：`Skill.name` / `Skill.description` / `Skill.ownerHandle` 的 pg_trgm GIN 索引（迁移 `0002_search_indexes`）。
- `InstallEvent(ipHash, skillId, createdAt)` 支持去重查询。
