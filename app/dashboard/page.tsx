import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge } from "@/components/badge";
import { SkillCard } from "@/components/skill-card";
import { getCurrentUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const statusLabel: Record<string, string> = {
  DRAFT: "草稿",
  PENDING_REVIEW: "待审核",
  PUBLISHED: "已发布",
  REJECTED: "已驳回",
  ARCHIVED: "已归档",
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const [mySkills, favorites] = await Promise.all([
    prisma.skill.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
      include: { compatibility: true },
    }),
    prisma.favorite.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: { skill: { include: { compatibility: true } } },
    }),
  ]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">仪表盘</h1>
        <p className="text-sm text-muted-foreground">@{user.handle}</p>
      </div>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">我的技能（{mySkills.length}）</h2>
          <Link href="/submit" className="rounded-md bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90">
            提交技能
          </Link>
        </div>
        {mySkills.length === 0 ? (
          <p className="text-sm text-muted-foreground">你还没有提交过技能。</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {mySkills.map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <Link href={`/skills/${s.ownerHandle}/${s.name}`} className="font-medium hover:text-primary">
                    {s.name}
                  </Link>
                  <p className="truncate text-sm text-muted-foreground">{s.description}</p>
                </div>
                <Badge>{statusLabel[s.status] ?? s.status}</Badge>
                <span className="text-xs text-muted-foreground">⬇ {s.installCount}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-lg font-semibold">我的收藏（{favorites.length}）</h2>
        {favorites.length === 0 ? (
          <p className="text-sm text-muted-foreground">你还没有收藏任何技能。</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {favorites.map((f) => (
              <SkillCard key={f.id} skill={f.skill} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
