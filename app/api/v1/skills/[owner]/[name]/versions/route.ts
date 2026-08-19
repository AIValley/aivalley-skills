import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ owner: string; name: string }> },
) {
  const { owner, name } = await params;
  const skill = await prisma.skill.findUnique({ where: { slug: `${owner}/${name}` } });
  if (!skill || skill.status !== "PUBLISHED") {
    return NextResponse.json({ error: "技能不存在" }, { status: 404 });
  }

  const versions = await prisma.skillVersion.findMany({
    where: { skillId: skill.id },
    orderBy: { createdAt: "desc" },
    select: {
      version: true,
      changelog: true,
      sourceRef: true,
      fileCount: true,
      sizeBytes: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ owner, name, versions });
}
