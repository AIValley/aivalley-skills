# 系统架构

## 总体结构

单仓库单应用：Next.js（App Router）全栈，API Route Handlers 作为后端；无状态应用，数据库与文件均托管在 Supabase。

```
aivalley-skills/
  app/                       # App Router：页面 + API 路由
    (auth)/                  # 登录 / 注册
    skills/[owner]/[name]/   # 技能详情
    u/[handle]/              # 作者主页
    browse/  submit/  dashboard/  admin/
    auth/callback/           # OAuth 回调
    api/
      v1/skills/...          # 公共 REST API
      submit/  skills/.../favorite|review  admin/...  github/sync
  components/                # UI 组件
  lib/
    skills/parser.ts         # SKILL.md 解析 + Zod 校验
    skills/slug.ts           # 名称/slug/版本工具
    skills/install.ts        # 安装命令生成
    skills/storage.ts        # Supabase Storage 抽象
    skills/ingest/           # 摄取管道（github/upload/persist/sync）
    supabase/server.ts       # Supabase SSR 服务端客户端
    supabase/client.ts       # Supabase 浏览器客户端
    auth-helpers.ts          # getCurrentUser / requireUser / requireAdmin
    db.ts  queries.ts  search.ts  rate-limit.ts  handle.ts  constants.ts
  prisma/schema.prisma       # 数据模型
  prisma/migrations/         # SQL 迁移（含 pg_trgm 索引）
  prisma/seed.mjs            # 种子脚本
  middleware.ts              # Supabase 会话刷新
  tests/                     # Vitest 单元测试
```

## 核心数据流

### 摄取（技能入库）

```
GitHub 仓库 ──shallow clone──▶ 递归扫描 SKILL.md ──▶ gray-matter 解析 + Zod 校验
                                                          │ 失败：收集错误回显作者
ZIP 上传 ──zip-slip 安全解包──▶ 定位 SKILL.md ────────────┤
粘贴 SKILL.md ────────────────────────────────────────────┘
                                                          ▼
                             上传文件到 Storage + upsert Skill / SkillVersion / SkillFile
                                                          ▼
                                             状态：PENDING_REVIEW（首次）
```

- `source` 区分 `GITHUB` / `MANUAL`；`sourceRef` 记录 git commit SHA 或时间戳。
- 版本取 SKILL.md frontmatter 的 `version`（semver），缺省回退到 commit SHA / 日期。
- 已发布技能重新同步会生成新版本并保持发布状态。

### 审核状态机

```
DRAFT ──提交──▶ PENDING_REVIEW ──通过──▶ PUBLISHED ──归档──▶ ARCHIVED
                   │ 驳回                │ 下架
                   ▼                     ▼
               REJECTED ──重提──▶ PENDING_REVIEW
```

每个审核动作写入 `ModerationLog`（actor + action + reason）。

### 下载 / 安装

`GET /api/v1/skills/:owner/:name/download` 读取 `SkillFile` 记录 → 从 Storage 拉取 → 内存打包 ZIP → 流式返回，并记录 `InstallEvent`（按 `ipHash + skill + 1 小时` 去重，`installCount` 自增）。

### 认证

Supabase Auth 负责会话；`middleware.ts` 刷新 token；`getCurrentUser()` 校验 JWT 后，在本地 `User` 表按 auth uid 自动建档（首次登录生成唯一 handle）。角色（USER/ADMIN）存于本地 `User.role`，服务端强制校验。

## 关键设计决策

- **pg_trgm 搜索**：对 `name`/`description`/`ownerHandle` 建 GIN 三元组索引，`ILIKE '%…%'` 子串匹配，天然支持中英文。
- **文件私有**：Storage bucket 为私有，下载走服务端签名/代理，避免直链泄漏。
- **无状态**：应用可部署到 Vercel 或容器，DB/文件均在 Supabase；限流为进程内实现（多实例需换 Redis）。
- **安全**：Markdown 输出消毒（rehype-sanitize）、zip-slip 防护、bcrypt 不落地（由 Supabase 托管）、公共 API 限流。
