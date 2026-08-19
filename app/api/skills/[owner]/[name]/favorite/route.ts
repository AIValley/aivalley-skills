import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ owner: string; name: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

  const { owner, name } = await params;
  const skill = await prisma.skill.findUnique({ where: { slug: `${owner}/${name}` } });
  if (!skill) return NextResponse.json({ error: "技能不存在" }, { status: 404 });

  const existing = await prisma.favorite.findUnique({
    where: { skillId_userId: { skillId: skill.id, userId: user.id } },
  });

  let favorited: boolean;
  if (existing) {
    await prisma.favorite.delete({ where: { id: existing.id } });
    favorited = false;
  } else {
    await prisma.favorite.create({ data: { skillId: skill.id, userId: user.id } });
    favorited = true;
  }

  const count = await prisma.favorite.count({ where: { skillId: skill.id } });
  await prisma.skill.update({ where: { id: skill.id }, data: { favoriteCount: count } });

  return NextResponse.json({ favorited, count });
}
