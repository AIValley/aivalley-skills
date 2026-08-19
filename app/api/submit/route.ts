import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth-helpers";
import { ingestTextForUser, ingestZipForUser, syncRepoForUser } from "@/lib/skills/ingest/sync";

const GITHUB_REPO_RE = /github\.com\/([^/]+)\/([^/]+?)(?:\.git)?(?:\/|$)/;

export async function POST(req: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "请先登录" }, { status: 401 });
  if (!user.handle) return NextResponse.json({ error: "请先设置用户名" }, { status: 400 });
  const owner = { id: user.id, handle: user.handle };

  try {
    const contentType = req.headers.get("content-type") ?? "";

    if (contentType.includes("multipart/form-data")) {
      const fd = await req.formData();
      const file = fd.get("file");
      if (!(file instanceof File)) return NextResponse.json({ error: "缺少文件" }, { status: 400 });
      const buffer = Buffer.from(await file.arrayBuffer());
      const result = await ingestZipForUser(owner, buffer);
      if (!result.ok) return NextResponse.json({ error: result.errors?.join("; ") }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    const body = (await req.json()) as { type?: string; repoUrl?: string; content?: string };

    if (body.type === "github") {
      const parsed = z.object({ repoUrl: z.string().url() }).safeParse(body);
      if (!parsed.success) return NextResponse.json({ error: "仓库地址不合法" }, { status: 400 });
      const repoUrl = parsed.data.repoUrl;
      if (!GITHUB_REPO_RE.test(repoUrl)) {
        return NextResponse.json({ error: "仅支持 GitHub 公开仓库" }, { status: 400 });
      }
      const { results } = await syncRepoForUser(owner, repoUrl);
      const okCount = results.filter((r) => r.ok).length;
      if (okCount === 0) {
        return NextResponse.json({ error: "未成功入库任何技能" }, { status: 400 });
      }
      return NextResponse.json({ ok: true, count: okCount });
    }

    if (body.type === "paste") {
      const parsed = z.object({ content: z.string().min(1).max(100_000) }).safeParse(body);
      if (!parsed.success) return NextResponse.json({ error: "内容为空或过长" }, { status: 400 });
      const result = await ingestTextForUser(owner, parsed.data.content);
      if (!result.ok) return NextResponse.json({ error: result.errors?.join("; ") }, { status: 400 });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "未知提交类型" }, { status: 400 });
  } catch (e) {
    const message = e instanceof Error ? e.message : "提交失败";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
