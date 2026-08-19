import Link from "next/link";
import { SkillCard } from "@/components/skill-card";
import { AGENTS } from "@/lib/constants";
import { listCategories, listPublishedSkills, type ListParams } from "@/lib/queries";

export const dynamic = "force-dynamic";

function str(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : "";
}

export default async function BrowsePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = str(sp.q);
  const category = str(sp.category);
  const agent = str(sp.agent);
  const sortParam = str(sp.sort);
  const sort: ListParams["sort"] =
    sortParam === "installs" || sortParam === "favorites" ? sortParam : "latest";
  const page = Number.parseInt(str(sp.page), 10) || 1;

  const [{ skills, total, totalPages }, categories] = await Promise.all([
    listPublishedSkills({ q, category, agent, sort, page, pageSize: 18 }),
    listCategories(),
  ]);

  const buildHref = (p: number) => {
    const params = new URLSearchParams();
    if (q) params.set("q", q);
    if (category) params.set("category", category);
    if (agent) params.set("agent", agent);
    if (sort !== "latest") params.set("sort", sort);
    if (p > 1) params.set("page", String(p));
    const s = params.toString();
    return `/browse${s ? `?${s}` : ""}`;
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold">浏览技能</h1>
        <p className="text-sm text-muted-foreground">共 {total} 个已发布技能</p>
      </div>

      <form action="/browse" method="get" className="flex flex-wrap items-center gap-2">
        <input
          name="q"
          defaultValue={q}
          placeholder="搜索名称 / 描述 / 作者…"
          className="h-9 w-full max-w-xs rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
        <select name="category" defaultValue={category} className="h-9 rounded-md border border-input bg-background px-2 text-sm">
          <option value="">全部分类</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <select name="agent" defaultValue={agent} className="h-9 rounded-md border border-input bg-background px-2 text-sm">
          <option value="">全部兼容</option>
          {AGENTS.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
        <select name="sort" defaultValue={sort} className="h-9 rounded-md border border-input bg-background px-2 text-sm">
          <option value="latest">最新</option>
          <option value="installs">最多安装</option>
          <option value="favorites">最多收藏</option>
        </select>
        <button type="submit" className="h-9 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:opacity-90">
          筛选
        </button>
      </form>

      {skills.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">没有符合条件的技能。</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((s) => (
            <SkillCard key={s.id} skill={s} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-3 pt-4 text-sm">
          {page > 1 ? (
            <Link href={buildHref(page - 1)} className="rounded-md border px-3 py-1.5 hover:bg-accent">
              上一页
            </Link>
          ) : (
            <span className="rounded-md border px-3 py-1.5 text-muted-foreground/50">上一页</span>
          )}
          <span className="text-muted-foreground">
            {page} / {totalPages}
          </span>
          {page < totalPages ? (
            <Link href={buildHref(page + 1)} className="rounded-md border px-3 py-1.5 hover:bg-accent">
              下一页
            </Link>
          ) : (
            <span className="rounded-md border px-3 py-1.5 text-muted-foreground/50">下一页</span>
          )}
        </div>
      )}
    </div>
  );
}
