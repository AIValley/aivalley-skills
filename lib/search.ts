import { Prisma } from "@prisma/client";
import type { SkillStatus } from "@prisma/client";

export interface SearchParams {
  q?: string;
  category?: string;
  tag?: string;
  agent?: string;
  owner?: string;
  status?: SkillStatus;
}

export function buildSkillWhere(params: SearchParams): Prisma.SkillWhereInput {
  const conditions: Prisma.SkillWhereInput[] = [];

  const q = params.q?.trim();
  if (q) {
    conditions.push({
      OR: [
        { name: { contains: q, mode: "insensitive" } },
        { description: { contains: q, mode: "insensitive" } },
        { ownerHandle: { contains: q, mode: "insensitive" } },
      ],
    });
  }

  if (params.category || params.tag) {
    const tagOr: Prisma.TagWhereInput[] = [];
    if (params.category) tagOr.push({ slug: params.category, kind: "CATEGORY" });
    if (params.tag) tagOr.push({ slug: params.tag, kind: "TAG" });
    conditions.push({ tags: { some: { OR: tagOr } } });
  }

  if (params.agent) conditions.push({ compatibility: { some: { agent: params.agent } } });
  if (params.owner) conditions.push({ ownerHandle: params.owner });
  if (params.status) conditions.push({ status: params.status });

  if (conditions.length === 0) return {};
  if (conditions.length === 1) return conditions[0];
  return { AND: conditions };
}
