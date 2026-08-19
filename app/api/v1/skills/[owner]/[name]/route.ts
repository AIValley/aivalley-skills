import { NextResponse } from "next/server";
import { getSkillDetail } from "@/lib/queries";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ owner: string; name: string }> },
) {
  const { owner, name } = await params;
  const skill = await getSkillDetail(owner, name);
  if (!skill || skill.status !== "PUBLISHED") {
    return NextResponse.json({ error: "技能不存在" }, { status: 404 });
  }

  const latest = skill.versions[0];

  return NextResponse.json({
    owner: skill.ownerHandle,
    name: skill.name,
    slug: skill.slug,
    description: skill.description,
    license: skill.license,
    homepage: skill.homepage,
    source: skill.source,
    sourceUrl: skill.sourceUrl,
    status: skill.status,
    installCount: skill.installCount,
    favoriteCount: skill.favoriteCount,
    featured: skill.featured,
    createdAt: skill.createdAt,
    updatedAt: skill.updatedAt,
    publishedAt: skill.publishedAt,
    author: skill.user ? { handle: skill.user.handle, name: skill.user.name } : null,
    compatibility: skill.compatibility.map((c) => ({
      agent: c.agent,
      minVersion: c.minVersion,
      maxVersion: c.maxVersion,
    })),
    tags: skill.tags.map((t) => ({ slug: t.slug, name: t.name, kind: t.kind })),
    latestVersion: latest
      ? {
          version: latest.version,
          changelog: latest.changelog,
          fileCount: latest.fileCount,
          sizeBytes: latest.sizeBytes,
          createdAt: latest.createdAt,
        }
      : null,
  });
}
