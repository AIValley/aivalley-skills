import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";

const actionSchema = z.enum(["APPROVE", "REJECT", "ARCHIVE", "UNPUBLISH"]);

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") return NextResponse.json({ error: "无权限" }, { status: 403 });

  const body = await req.json();
  const parsed = actionSchema.safeParse(body?.action);
  if (!parsed.success) return NextResponse.json({ error: "未知操作" }, { status: 400 });
  const action = parsed.data;

  const { id } = await params;
  const skill = await prisma.skill.findUnique({ where: { id } });
  if (!skill) return NextResponse.json({ error: "技能不存在" }, { status: 404 });

  let update: Prisma.SkillUpdateInput;
  switch (action) {
    case "APPROVE":
      update = { status: "PUBLISHED", publishedAt: new Date() };
      break;
    case "REJECT":
      update = { status: "REJECTED" };
      break;
    case "ARCHIVE":
      update = { status: "ARCHIVED" };
      break;
    case "UNPUBLISH":
      update = { status: "DRAFT", publishedAt: null };
      break;
  }
  await prisma.skill.update({ where: { id }, data: update });

  await prisma.moderationLog.create({
    data: {
      skillId: skill.id,
      actorId: user.id,
      action,
      reason: typeof body?.reason === "string" ? body.reason : null,
    },
  });

  return NextResponse.json({ ok: true, status: update.status });
}
