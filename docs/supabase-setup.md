# Supabase 配置

## 1. 创建项目

在 [supabase.com](https://supabase.com) 创建项目，记下 Project Reference（即 URL 中的 `<ref>`）。

## 2. 数据库连接串

控制台 → **Connect**（或 Project Settings → Database → Connection string）：

| 用途 | 连接池 | 端口 | 备注 |
| --- | --- | --- | --- |
| `DATABASE_URL` | Transaction pooler（pgbouncer 事务模式） | 6543 | 末尾追加 `?pgbouncer=true` |
| `DIRECT_URL` | Session pooler | 5432 | 供 `prisma migrate deploy` 使用 |

形如：

```
postgresql://postgres.<ref>:<password>@aws-1-<region>.pooler.supabase.com:6543/postgres?pgbouncer=true
postgresql://postgres.<ref>:<password>@aws-1-<region>.pooler.supabase.com:5432/postgres
```

> **密码**：这里填的是 Supabase **数据库密码**（Project Settings → Database → Database password），不是登录控制台的账号密码。密码含特殊字符时需 URL 编码——用控制台的 **URI** 复制可自动处理，或用仓库里的 `scripts/fix-db-url.mjs` 自动编码。

## 3. 扩展

迁移 `0002_search_indexes` 会自动执行 `CREATE EXTENSION IF NOT EXISTS pg_trgm;`，无需手动操作。

## 4. Storage

- 私有 bucket：`skill-files`（对应 `STORAGE_BUCKET`）。`pnpm db:seed` 会自动创建并上传示例文件。
- 应用用 service role key 读写文件，下载走服务端签名/代理，文件不公开。

## 5. Auth

- 邮箱密码：在 Authentication → Providers → Email 里配置确认策略（开发可关闭确认，生产建议开启）。
- GitHub OAuth：Authentication → Providers → GitHub，填 Client ID/Secret，回调地址：
  `https://<ref>.supabase.co/auth/v1/callback`

## 6. 环境变量清单

```env
DATABASE_URL="…pooler.supabase.com:6543/postgres?pgbouncer=true"
DIRECT_URL="…pooler.supabase.com:5432/postgres"
NEXT_PUBLIC_SUPABASE_URL="https://<ref>.supabase.co"
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY="sb_publishable_…"
SUPABASE_SERVICE_ROLE_KEY="eyJhbGciOi…"     # 仅服务端
STORAGE_BUCKET="skill-files"
NEXT_PUBLIC_SITE_URL="https://your-domain.com"
# GITHUB_WEBHOOK_SECRET="…"                  # 可选
```

## 7. 安全说明

应用通过 `postgres` 角色直连数据库（绕过 Supabase RLS），因此**所有鉴权/权限都在应用层强制执行**，不依赖 RLS。

## 8. 管理员

先通过 Supabase Auth 注册登录一次（自动在本地 `User` 表建档），再执行：

```sql
UPDATE "User" SET role = 'ADMIN' WHERE email = '你的邮箱';
```

## 9. 连接自检

```bash
node scripts/test-db-conn.mjs   # 两个连接都应输出 OK: connected
```
