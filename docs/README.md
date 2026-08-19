# AI Valley Skills — 文档

Agent Skill 注册中心与市场网站（Next.js + Supabase）。参照 skills.sh、SkillsHub、AgentSkills.io 与 Anthropic Agent Skills 规范构建。

## 文档目录

| 文档 | 内容 |
| --- | --- |
| [getting-started.md](getting-started.md) | 环境要求、安装、配置、启动 |
| [architecture.md](architecture.md) | 系统架构、目录结构、数据流 |
| [data-model.md](data-model.md) | Prisma 数据模型与字段说明 |
| [api.md](api.md) | 公共 REST API 参考 |
| [supabase-setup.md](supabase-setup.md) | Supabase 数据库 / 存储 / 认证配置 |
| [cli-integration.md](cli-integration.md) | 与 `aivalley` CLI 的双向集成契约 |
| [deployment.md](deployment.md) | Vercel / Docker / CI 部署 |
| [testing.md](testing.md) | 测试与质量门禁 |

## 技术栈

Next.js 15（App Router）+ React 19 + TypeScript · Supabase（PostgreSQL + Storage + Auth）· Prisma 6 · Tailwind CSS 3 · Zod · Vitest。

## 一分钟概览

- **发现**：`/browse` 搜索/过滤（pg_trgm 模糊匹配，覆盖中英文）、`/skills/[owner]/[name]` 详情（SKILL.md 渲染、文件树、版本、安装命令、统计）。
- **提交**：`/submit` 支持 GitHub 仓库同步、ZIP 上传、粘贴 SKILL.md，经 Zod 校验后进入审核队列。
- **审核**：`/admin` 通过/驳回/下架/归档，写入审核日志。
- **账号**：Supabase Auth（邮箱密码 + GitHub OAuth），`/dashboard` 管理我的技能与收藏，`/u/[handle]` 作者主页。
- **API**：`/api/v1/skills/*` 供 CLI 与第三方消费，下载/安装事件限流去重。
