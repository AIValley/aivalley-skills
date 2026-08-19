import type { MetadataRoute } from "next";
import { prisma } from "@/lib/db";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const now = new Date();

  try {
    const skills = await prisma.skill.findMany({
      where: { status: "PUBLISHED" },
      select: { ownerHandle: true, name: true, updatedAt: true },
    });
    return [
      { url: base, lastModified: now },
      { url: `${base}/browse`, lastModified: now },
      ...skills.map((s) => ({
        url: `${base}/skills/${s.ownerHandle}/${s.name}`,
        lastModified: s.updatedAt,
      })),
    ];
  } catch {
    return [{ url: base, lastModified: now }, { url: `${base}/browse`, lastModified: now }];
  }
}
