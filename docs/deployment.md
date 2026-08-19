# 部署

## Docker（自托管）

```bash
docker compose up --build
```

- `Dockerfile` 内置 `git`（供 GitHub 同步），启动时自动执行 `prisma migrate deploy` 再 `next start`。
- 通过 `env_file: .env` 注入环境变量，端口 3000。

## Vercel

1. 导入仓库，框架自动识别为 Next.js（`vercel.json` 提供 build/install 命令）。
2. 在 Vercel 项目设置中配置全部环境变量（见 [supabase-setup.md](supabase-setup.md)）。
3. 迁移单独执行一次：`pnpm db:migrate`（本地或 CI 用 `DIRECT_URL`）。

> **注意**：Vercel 的 Node 运行时默认不含 `git` 二进制，GitHub 同步功能在 Vercel 上需改用 GitHub API 或外部任务队列；当前实现以 Docker/自托管为主。Auth 与 Storage 不受影响（均走 Supabase SDK/HTTP）。

## CI（GitHub Actions）

`.github/workflows/ci.yml` 在 push/PR 时执行：

```yaml
pnpm install --frozen-lockfile
pnpm db:generate
pnpm lint
pnpm typecheck
pnpm test          # Vitest 单元测试
pnpm db:migrate    # 对 CI 内的 postgres:16 服务应用迁移
pnpm build
```

## 环境变量（生产）

务必在部署平台配置与 `.env` 一致的变量；`SUPABASE_SERVICE_ROLE_KEY` 只放服务端，不要暴露到浏览器。`NEXT_PUBLIC_SITE_URL` 设为公网域名（影响下载链接与 sitemap）。
