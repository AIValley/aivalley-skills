import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";

const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  body: z.string().trim().max(2000).optional(),
});

export async function POST(
  req: Request,
  { params }: { params: Promise<{ owner: string; name: string }> },
) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求体格式错误" }, { status: 400 });
  }
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "评分不合法" }, { status: 400 });

  const { owner, name } = await params;
  const skill = await prisma.skill.findUnique({ where: { slug: `${owner}/${name}` } });
  if (!skill) return NextResponse.json({ error: "技能不存在" }, { status: 404 });

  const existing = await prisma.review.findUnique({
    where: { skillId_userId: { skillId: skill.id, userId: user.id } },
  });
  if (existing) return NextResponse.json({ error: "你已经评价过该技能" }, { status: 409 });

  const review = await prisma.review.create({
    data: {
      skillId: skill.id,
      userId: user.id,
      rating: parsed.data.rating,
      body: parsed.data.body || null,
    },
  });

  return NextResponse.json({ ok: true, id: review.id }, { status: 201 });
}
