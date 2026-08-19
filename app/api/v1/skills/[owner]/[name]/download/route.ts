import { createHash } from "node:crypto";
import AdmZip from "adm-zip";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { rateLimit } from "@/lib/rate-limit";
import { storage } from "@/lib/skills/storage";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ owner: string; name: string }> },
) {
  const { owner, name } = await params;
  const skill = await prisma.skill.findUnique({
    where: { slug: `${owner}/${name}` },
    include: { versions: { orderBy: { createdAt: "desc" } } },
  });
  if (!skill || skill.status !== "PUBLISHED") {
    return NextResponse.json({ error: "技能不存在" }, { status: 404 });
  }

  const url = new URL(req.url);
  if (url.searchParams.get("format") === "tar.gz") {
    return NextResponse.json({ error: "暂不支持 tar.gz，请使用 format=zip" }, { status: 400 });
  }

  const versionParam = url.searchParams.get("version");
  const version = versionParam
    ? skill.versions.find((v) => v.version === versionParam)
    : skill.versions[0];
  if (!version) return NextResponse.json({ error: "版本不存在" }, { status: 404 });

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
  if (!rateLimit(`download:${ip}`, 30, 60_000)) {
    return NextResponse.json({ error: "请求过于频繁" }, { status: 429 });
  }

  const files = await prisma.skillFile.findMany({ where: { versionId: version.id } });
  const zip = new AdmZip();
  for (const f of files) {
    const data = await storage.download(f.storageKey);
    zip.addFile(f.path, Buffer.from(data));
  }
  const buffer = zip.toBuffer();

  const ipHash = createHash("sha256").update(ip).digest("hex").slice(0, 24);
  // Dedup check + count increment run in one transaction to shrink the
  // read-then-write race window (a DB-level uniqueness on a 1h bucket would
  // make it fully race-proof).
  await prisma.$transaction(async (tx) => {
    const recent = await tx.installEvent.findFirst({
      where: { ipHash, skillId: skill.id, createdAt: { gte: new Date(Date.now() - 3_600_000) } },
    });
    if (recent) return;
    await tx.installEvent.create({
      data: { skillId: skill.id, versionId: version.id, ipHash },
    });
    await tx.skill.update({ where: { id: skill.id }, data: { installCount: { increment: 1 } } });
  });

  return new Response(buffer, {
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename="${name}-${version.version}.zip"`,
      "Content-Length": String(buffer.length),
    },
  });
}
