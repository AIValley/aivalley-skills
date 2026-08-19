import { notFound } from "next/navigation";
import { SkillCard } from "@/components/skill-card";
import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function ProfilePage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;
  const user = await prisma.user.findUnique({
    where: { handle },
    include: {
      skills: {
        where: { status: "PUBLISHED" },
        include: { compatibility: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });
  if (!user) notFound();

  const totalInstalls = user.skills.reduce((acc, s) => acc + s.installCount, 0);
  const totalFavorites = user.skills.reduce((acc, s) => acc + s.favoriteCount, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4 border-b pb-4">
        {user.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={user.image} alt={user.name ?? handle} className="h-14 w-14 rounded-full border" />
        ) : (
          <div className="flex h-14 w-14 items-center justify-center rounded-full border bg-secondary text-xl font-semibold">
            {(user.name ?? handle).slice(0, 1).toUpperCase()}
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold">{user.name ?? handle}</h1>
          <p className="text-sm text-muted-foreground">@{handle}</p>
          {user.bio && <p className="mt-1 text-sm">{user.bio}</p>}
          <p className="mt-1 text-xs text-muted-foreground">
            {user.skills.length} 个技能 · ⬇ {totalInstalls} 安装 · ★ {totalFavorites} 收藏
          </p>
        </div>
      </div>

      {user.skills.length === 0 ? (
        <p className="text-sm text-muted-foreground">该用户尚未发布任何技能。</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {user.skills.map((s) => (
            <SkillCard key={s.id} skill={s} />
          ))}
        </div>
      )}
    </div>
  );
}
