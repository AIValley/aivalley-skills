# AI Valley Skills

Agent Skill 注册中心与市场网站。参照 [skills.sh](https://www.skills.sh/)、[SkillsHub](https://github.com/tinh2/skills-hub-registry)、[AgentSkills.io](https://ryanorban.com/notes/agentskills/) 与 Anthropic [Agent Skills 规范](https://github.com/anthropics/skills/blob/main/agent_skills_spec.md)，支持发现、分享、安装、审核与管理 AI Agent 技能（SKILL.md）。

> **完整文档**：见 [`docs/`](docs/README.md) —— 快速开始、架构、数据模型、API 参考、Supabase 配置、CLI 集成、部署与测试。

## 功能模块

- **技能目录**：浏览、搜索（pg_trgm 模糊匹配，覆盖中英文）、按分类/标签/agent 兼容性过滤、分页与排序。
- **技能详情**：SKILL.md 渲染、文件树、版本历史、兼容性矩阵、一键安装命令、下载（zip）、统计。
- **摄取管道**：GitHub 仓库同步（shallow clone + 扫描）与手动上传（ZIP / 粘贴 SKILL.md），Zod 校验 frontmatter，路径穿越防护。
- **账号体系**：Supabase Auth，邮箱密码登录 + GitHub OAuth，作者主页。
- **社区**：收藏、评分、评论。
- **发布与审核**：提交 → 待审核 → 通过/驳回/下架/归档；管理后台与审核队列。
- **公共 API**：`/api/v1/skills`（列表/详情/版本/安装命令/下载/安装事件）。
- **安全**：Markdown 输出消毒（rehype-sanitize）、Supabase Auth 托管密码、服务端角色校验、公共 API 限流、安装计数去重。

## 技术栈

Next.js（App Router）+ React + TypeScript · Supabase（PostgreSQL + Storage + Auth）· Prisma · Tailwind CSS · Zod · Vitest。

## 本地开发

要求：Node 20+、pnpm 10+、git。

```bash
pnpm install
cp .env.example .env      # 填入 Supabase 连接信息与密钥
pnpm db:generate          # 生成 Prisma 客户端
pnpm db:migrate           # 应用迁移到 Supabase（走 DIRECT_URL）
pnpm dev
```

常用脚本：`pnpm lint` / `pnpm typecheck` / `pnpm test` / `pnpm build` / `pnpm db:studio`。

## Supabase 配置

1. 创建项目，在 SQL Editor 执行（或由迁移 `0002_search_indexes` 自动创建）：`CREATE EXTENSION IF NOT EXISTS pg_trgm;`
2. 创建私有 Storage bucket `skill-files`（用于存放技能文件）。
3. 在 `.env` 中配置：
   - `DATABASE_URL`：连接池地址（端口 6543，末尾追加 `?pgbouncer=true`）。
   - `DIRECT_URL`：直连地址（端口 5432），供 `prisma migrate deploy` 使用。
   - `NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`（浏览器/服务端客户端）。
   - `SUPABASE_SERVICE_ROLE_KEY`（仅服务端，用于 Storage）。
4. **Auth**：在 Supabase Dashboard → Authentication 中配置邮箱确认策略；如需 GitHub 登录，在 Authentication → Providers → GitHub 填入 GitHub OAuth App 的 Client ID/Secret，并把回调地址设为 `https://<project>.supabase.co/auth/v1/callback`。

> 安全说明：应用通过 `postgres` 角色直连数据库（绕过 Supabase RLS），因此所有鉴权/权限都在应用层强制执行，不依赖 RLS。

> **管理员**：先通过 Supabase Auth 注册登录一次（自动在本地 `User` 表建档），再执行
> `UPDATE "User" SET role='ADMIN' WHERE email='你的邮箱';` 提升为管理员。
>
> 注意：`pnpm db:seed` 会创建一个 `admin@aivalley.local` 的本地 `User`（handle `aivalley`、role `ADMIN`），但它**没有对应的 Supabase Auth 身份，无法登录**——它仅用于「拥有」示例技能的命名空间。真实管理员请走上面「注册 + SQL 提权」的路径。

## 部署

### Docker

```bash
docker compose up --build
```

容器启动时自动执行 `prisma migrate deploy` 再启动 `next start`。GitHub 同步依赖镜像内的 `git`。

### Vercel

1. 导入仓库，配置 `vercel.json` 中的构建命令与所有环境变量。
2. 迁移单独执行：`pnpm db:migrate`（本地或 CI 用 `DIRECT_URL`）。
3. 注意：Vercel 的 Node 运行时默认不含 `git` 二进制，GitHub 同步功能在 Vercel 上需改用 GitHub API 或外部任务队列（当前实现以 Docker/自托管为主）。

## 公共 API

| 方法/路径 | 说明 |
|---|---|
| `GET /api/v1/skills?q=&category=&tag=&agent=&sort=&page=&pageSize=` | 列表/搜索/过滤 |
| `GET /api/v1/skills/:owner/:name` | 详情 |
| `GET /api/v1/skills/:owner/:name/versions` | 版本列表 |
| `GET /api/v1/skills/:owner/:name/install` | 安装命令 |
| `GET /api/v1/skills/:owner/:name/download?version=&format=zip` | 下载（记录安装事件） |
| `POST /api/v1/skills/:owner/:name/install-event` | 记录安装（限流去重） |
| `POST /api/github/sync?repoUrl=` | 触发重同步（webhook secret 或管理员） |

## CLI 集成（aivalley）

网站与 `aivalley` CLI 双向集成，CLI 通过公共 API 消费本 registry：

- **网站 → CLI**：技能详情页的安装命令优先推荐 `aivalley skills add <owner>/<name>` 与 `aivalley skills install --skill <name> --claude-code`。
- **CLI → 网站**：CLI 把 `<owner>/<name>` 形式的来源解析为 registry 引用，通过环境变量 `AIVALLEY_REGISTRY_URL` 指向本网站（默认 `http://localhost:3000`）。

CLI 依赖的端点契约：

| 用途 | 端点 | 返回 |
|---|---|---|
| 搜索/列表 | `GET /api/v1/skills?q=&page=&pageSize=` | `{ data: [{owner,name,slug,description,license,installCount,compatibility}], meta: {total,page,pageSize,totalPages} }` |
| 详情/版本 | `GET /api/v1/skills/:owner/:name` | 技能元数据 + `latestVersion` |
| 下载技能包 | `GET /api/v1/skills/:owner/:name/download?format=zip` | ZIP（技能文件位于压缩包根目录，如 `SKILL.md`、`scripts/*`） |

下载 ZIP 会记录一次安装事件（按 IP 一小时内去重）。「GitHub 同步 / 上传」入库的技能，以及 `pnpm db:seed` 的示例技能，都会把实际文件写入 Storage，因此**均可正常下载**。

## 项目结构

```
app/            # App Router 页面与 API 路由
components/     # UI 组件
lib/            # 核心逻辑（parser / ingest / search / auth / storage / queries）
prisma/         # schema 与迁移
tests/          # 单元测试（Vitest）
```

## 测试

```bash
pnpm test        # 单元测试（Vitest）
pnpm typecheck   # 类型检查
pnpm lint        # ESLint
pnpm build       # 生产构建
```

CI（GitHub Actions）在每次 push/PR 时执行 lint、typecheck、单测、迁移与构建。
