import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { buildSkillWhere, type SearchParams } from "@/lib/search";

const skillCardInclude = {
  compatibility: true,
} satisfies Prisma.SkillInclude;

export type SkillCardItem = Prisma.SkillGetPayload<{ include: typeof skillCardInclude }>;

export interface ListParams extends SearchParams {
  page?: number;
  pageSize?: number;
  sort?: "latest" | "installs" | "favorites";
}

export async function listPublishedSkills(params: ListParams) {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(100, params.pageSize ?? 20);
  const where = buildSkillWhere({ ...params, status: "PUBLISHED" });

  const orderBy: Prisma.SkillOrderByWithRelationInput =
    params.sort === "installs"
      ? { installCount: "desc" }
      : params.sort === "favorites"
        ? { favoriteCount: "desc" }
        : { createdAt: "desc" };

  const [skills, total] = await prisma.$transaction([
    prisma.skill.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: skillCardInclude,
    }),
    prisma.skill.count({ where }),
  ]);

  return { skills, total, page, pageSize, totalPages: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function getSkillDetail(owner: string, name: string) {
  return prisma.skill.findUnique({
    where: { slug: `${owner}/${name}` },
    include: {
      user: { select: { name: true, image: true, handle: true, bio: true } },
      compatibility: true,
      tags: true,
      versions: {
        orderBy: { createdAt: "desc" },
        include: { files: { select: { path: true, sizeBytes: true, contentType: true } } },
      },
      reviews: {
        orderBy: { createdAt: "desc" },
        include: { user: { select: { name: true, image: true, handle: true } } },
      },
      _count: { select: { favorites: true } },
    },
  });
}

export async function getHomeSections() {
  const [latest, trending, featured] = await Promise.all([
    prisma.skill.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { createdAt: "desc" },
      take: 12,
      include: skillCardInclude,
    }),
    prisma.skill.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { installCount: "desc" },
      take: 12,
      include: skillCardInclude,
    }),
    prisma.skill.findMany({
      where: { status: "PUBLISHED", featured: true },
      orderBy: { createdAt: "desc" },
      take: 6,
      include: skillCardInclude,
    }),
  ]);
  return { latest, trending, featured };
}

export async function listCategories() {
  return prisma.tag.findMany({
    where: { kind: "CATEGORY" },
    orderBy: { name: "asc" },
  });
}

export async function listPublishedTags() {
  return prisma.tag.findMany({ where: { kind: "TAG" }, orderBy: { name: "asc" } });
}
