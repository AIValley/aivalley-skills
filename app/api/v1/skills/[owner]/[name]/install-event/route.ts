import { createHash } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(
  req: Request,
  { params }: { params: Promise<{ owner: string; name: string }> },
) {
  const { owner, name } = await params;
  const skill = await prisma.skill.findUnique({ where: { slug: `${owner}/${name}` } });
  if (!skill || skill.status !== "PUBLISHED") {
    return NextResponse.json({ error: "技能不存在" }, { status: 404 });
  }

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!rateLimit(`install:${ip}`, 20, 60_000)) {
    return NextResponse.json({ error: "请求过于频繁" }, { status: 429 });
  }

  let agent: string | null = null;
  try {
    const body = (await req.json()) as { agent?: string };
    agent = typeof body.agent === "string" ? body.agent.slice(0, 100) : null;
  } catch {
    // body 可为空
  }

  const ipHash = createHash("sha256").update(ip).digest("hex").slice(0, 24);
  let counted = false;
  await prisma.$transaction(async (tx) => {
    const recent = await tx.installEvent.findFirst({
      where: { ipHash, skillId: skill.id, createdAt: { gte: new Date(Date.now() - 3_600_000) } },
    });
    if (recent) return;
    await tx.installEvent.create({
      data: { skillId: skill.id, versionId: skill.latestVersionId, agent, ipHash },
    });
    await tx.skill.update({ where: { id: skill.id }, data: { installCount: { increment: 1 } } });
    counted = true;
  });

  return NextResponse.json({ ok: true, installCount: skill.installCount + (counted ? 1 : 0) });
}
