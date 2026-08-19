import { NextResponse } from "next/server";
import { listPublishedSkills, type ListParams } from "@/lib/queries";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const q = url.searchParams.get("q") ?? undefined;
  const category = url.searchParams.get("category") ?? undefined;
  const tag = url.searchParams.get("tag") ?? undefined;
  const agent = url.searchParams.get("agent") ?? undefined;
  const sortParam = url.searchParams.get("sort") ?? "latest";
  const sort: ListParams["sort"] =
    sortParam === "installs" || sortParam === "favorites" ? sortParam : "latest";
  const page = Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1;
  const pageSize = Math.min(100, Number.parseInt(url.searchParams.get("pageSize") ?? "20", 10) || 20);

  const result = await listPublishedSkills({ q, category, tag, agent, sort, page, pageSize });

  return NextResponse.json({
    data: result.skills.map((s) => ({
      owner: s.ownerHandle,
      name: s.name,
      slug: s.slug,
      description: s.description,
      license: s.license,
      source: s.source,
      installCount: s.installCount,
      favoriteCount: s.favoriteCount,
      featured: s.featured,
      createdAt: s.createdAt,
      compatibility: s.compatibility.map((c) => c.agent),
    })),
    meta: {
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
      totalPages: result.totalPages,
    },
  });
}
