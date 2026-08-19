# 测试与质量门禁

## 单元测试（Vitest）

```bash
pnpm test
```

`tests/` 覆盖：

| 文件 | 覆盖 |
| --- | --- |
| `parser.test.ts` | SKILL.md 解析：合法/缺失字段/非法 name/空正文/兼容性与 allowed-tools 归一化 |
| `slug.test.ts` | 名称归一化、slug 构建/拆分、semver 校验 |
| `install.test.ts` | 安装命令生成（CLI 优先、agent 安装、git 回退、ZIP 回退） |
| `search.test.ts` | 搜索 where 子句构建 |
| `upload.test.ts` | ZIP 解包、路径穿越防护（`safeEntryPath`） |
| `rate-limit.test.ts` | 固定窗口限流 |
| `storage.test.ts` | 存储键构建 |

## 类型检查 & Lint

```bash
pnpm typecheck
pnpm lint
```

## 生产构建

```bash
pnpm build
```

`next build` 会编译全部路由、执行类型检查，并对 sitemap/静态页面做预渲染。

## 数据库连接自检

```bash
node scripts/test-db-conn.mjs
```

用 `pg` 直连 `DATABASE_URL` 与 `DIRECT_URL`，输出 `OK: connected` 即表示连接串/密码正确。另附 `scripts/fix-db-url.mjs` 可对密码做 URL 编码。

## 端到端冒烟（网站 + CLI）

1. `pnpm db:migrate && pnpm db:seed`
2. `pnpm dev`（或 `pnpm build && pnpm start`）
3. 校验页面：`/`、`/browse`、`/skills/aivalley/code-review`、`/u/aivalley` 返回 200。
4. CLI 侧（`aivalley-cli` 仓库）：

```bash
export AIVALLEY_REGISTRY_URL=http://localhost:3000
aivalley skills add aivalley/code-review
aivalley skills show code-review
aivalley skills search pdf --registry
```

5. 确认 `installCount` 增加、下载的 SKILL.md 完整、`.aivalley.json` 记录 `type: registry`。
