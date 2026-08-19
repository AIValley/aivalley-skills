import { createHmac, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth-helpers";
import { resyncRepoByUrl } from "@/lib/skills/ingest/sync";

function verifySignature(payload: string, signature: string, secret: string): boolean {
  const expected = `sha256=${createHmac("sha256", secret).update(payload).digest("hex")}`;
  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: Request) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;

  if (secret) {
    const payload = await req.text();
    const signature = req.headers.get("x-hub-signature-256") ?? "";
    if (!signature || !verifySignature(payload, signature, secret)) {
      return NextResponse.json({ error: "签名校验失败" }, { status: 401 });
    }
  } else {
    const user = await getCurrentUser();
    if (!user || user.role !== "ADMIN") {
      return NextResponse.json({ error: "无权限" }, { status: 403 });
    }
  }

  const url = new URL(req.url);
  const repoUrl = url.searchParams.get("repoUrl");
  const parsed = z.string().url().safeParse(repoUrl ?? "");
  if (!parsed.success) return NextResponse.json({ error: "缺少 repoUrl" }, { status: 400 });

  try {
    const result = await resyncRepoByUrl(parsed.data);
    return NextResponse.json({ ok: true, ...result });
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "同步失败" },
      { status: 500 },
    );
  }
}
