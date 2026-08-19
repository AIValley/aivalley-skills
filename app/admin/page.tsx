import Link from "next/link";
import { redirect } from "next/navigation";
import { Badge } from "@/components/badge";
import { ModerateButtons } from "@/components/moderate-buttons";
import { getCurrentUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") redirect("/");

  const pending = await prisma.skill.findMany({
    where: { status: "PENDING_REVIEW" },
    orderBy: { createdAt: "asc" },
    include: { user: { select: { handle: true, name: true } } },
  });

  const stats = await prisma.$transaction([
    prisma.skill.count({ where: { status: "PUBLISHED" } }),
    prisma.skill.count({ where: { status: "PENDING_REVIEW" } }),
    prisma.user.count(),
    prisma.installEvent.count(),
  ]);

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold">管理后台</h1>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["已发布技能", stats[0]],
          ["待审核", stats[1]],
          ["用户数", stats[2]],
          ["安装事件", stats[3]],
        ].map(([label, value]) => (
          <div key={label} className="rounded-lg border p-4">
            <div className="text-2xl font-bold">{value}</div>
            <div className="text-sm text-muted-foreground">{label}</div>
          </div>
        ))}
      </div>

      <section>
        <h2 className="mb-3 text-lg font-semibold">审核队列（{pending.length}）</h2>
        {pending.length === 0 ? (
          <p className="text-sm text-muted-foreground">没有待审核的技能。</p>
        ) : (
          <ul className="divide-y rounded-lg border">
            {pending.map((s) => (
              <li key={s.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <Link href={`/skills/${s.ownerHandle}/${s.name}`} className="font-medium hover:text-primary">
                    {s.ownerHandle}/{s.name}
                  </Link>
                  <p className="truncate text-sm text-muted-foreground">{s.description}</p>
                  <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge>{s.source === "GITHUB" ? "GitHub" : "手动"}</Badge>
                    <span>提交者：{s.user?.handle ?? "未知"}</span>
                  </div>
                </div>
                <ModerateButtons skillId={s.id} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
