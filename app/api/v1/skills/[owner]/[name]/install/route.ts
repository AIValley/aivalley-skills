import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { buildInstallCommands } from "@/lib/skills/install";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ owner: string; name: string }> },
) {
  const { owner, name } = await params;
  const skill = await prisma.skill.findUnique({ where: { slug: `${owner}/${name}` } });
  if (!skill || skill.status !== "PUBLISHED") {
    return NextResponse.json({ error: "技能不存在" }, { status: 404 });
  }

  const commands = buildInstallCommands({
    source: skill.source,
    owner,
    name,
    sourceUrl: skill.sourceUrl ?? undefined,
    sourcePath: skill.sourcePath ?? undefined,
  });

  return NextResponse.json({ owner, name, commands });
}
