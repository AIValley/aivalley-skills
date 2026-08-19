# 快速开始

## 环境要求

- Node.js 20+
- pnpm 10+（仓库使用 pnpm，配置了 `packageManager` 与 `pnpm-workspace.yaml`）
- git（用于 GitHub 技能同步）
- 一个 Supabase 项目

## 安装

```bash
git clone <repo-url> aivalley-skills
cd aivalley-skills
pnpm install
```

## 配置环境变量

```bash
cp .env.example .env
```

`.env` 必填项（详见 [supabase-setup.md](supabase-setup.md)）：

| 变量 | 说明 |
| --- | --- |
| `DATABASE_URL` | Supabase 事务连接池（端口 6543，末尾 `?pgbouncer=true`） |
| `DIRECT_URL` | 会话连接池（端口 5432），供 `prisma migrate deploy` 使用 |
| `NEXT_PUBLIC_SUPABASE_URL` | 项目 URL（`https://<ref>.supabase.co`） |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | 浏览器/服务端客户端使用的 publishable key |
| `SUPABASE_SERVICE_ROLE_KEY` | 仅服务端，用于 Storage 读写 |
| `STORAGE_BUCKET` | Storage bucket 名，默认 `skill-files` |
| `NEXT_PUBLIC_SITE_URL` | 站点公网地址，用于生成下载链接 |

可选：`GITHUB_WEBHOOK_SECRET`（GitHub webhook 重同步签名）。

## 初始化数据库

```bash
pnpm db:generate   # 生成 Prisma 客户端
pnpm db:migrate    # 应用迁移到 Supabase（走 DIRECT_URL）
pnpm db:seed       # 种子：管理员 + 5 分类 + 3 个可下载示例技能
```

> seed 会自动创建私有 Storage bucket `skill-files` 并上传示例技能的 SKILL.md。

## 启动

```bash
pnpm dev          # 开发模式（http://localhost:3000）
pnpm build        # 生产构建
pnpm start        # 生产模式
```

## 常用脚本

| 脚本 | 说明 |
| --- | --- |
| `pnpm dev` | Next.js 开发服务器 |
| `pnpm build` / `pnpm start` | 生产构建 / 启动 |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | TypeScript 类型检查 |
| `pnpm test` | Vitest 单元测试 |
| `pnpm db:generate` | 生成 Prisma 客户端 |
| `pnpm db:migrate` | 应用迁移（`prisma migrate deploy`） |
| `pnpm db:seed` | 种子数据 + Storage 上传 |
| `pnpm db:studio` | Prisma Studio 图形化查看数据 |

## 首次使用

1. 访问 `/register` 注册账号（Supabase Auth）。
2. 用 `/submit` 提交一个技能（GitHub 仓库 / ZIP / 粘贴），进入待审核。
3. 将你的账号提升为管理员后，到 `/admin` 通过审核：
   ```sql
   UPDATE "User" SET role = 'ADMIN' WHERE email = '你的邮箱';
   ```
4. 通过后技能出现在 `/browse`，可在详情页复制安装命令或下载。
