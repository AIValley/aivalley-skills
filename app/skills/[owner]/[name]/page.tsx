import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/badge";
import { FavoriteButton } from "@/components/favorite-button";
import { InstallCommands } from "@/components/install-commands";
import { Markdown } from "@/components/markdown";
import { ReviewForm } from "@/components/review-form";
import { getCurrentUser } from "@/lib/auth-helpers";
import { prisma } from "@/lib/db";
import { getSkillDetail } from "@/lib/queries";
import { buildInstallCommands } from "@/lib/skills/install";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ owner: string; name: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { owner, name } = await params;
  const skill = await getSkillDetail(owner, name);
  if (!skill) return {};
  return {
    title: `${owner}/${name}`,
    description: skill.description,
  };
}

export default async function SkillDetailPage({ params }: Props) {
  const { owner, name } = await params;
  const skill = await getSkillDetail(owner, name);
  if (!skill || skill.status !== "PUBLISHED") notFound();

  const currentUser = await getCurrentUser();
  let isFavorited = false;
  let hasReviewed = false;
  if (currentUser) {
    const [fav, rev] = await Promise.all([
      prisma.favorite.findUnique({
        where: { skillId_userId: { skillId: skill.id, userId: currentUser.id } },
      }),
      prisma.review.findUnique({
        where: { skillId_userId: { skillId: skill.id, userId: currentUser.id } },
      }),
    ]);
    isFavorited = !!fav;
    hasReviewed = !!rev;
  }

  const latest = skill.versions[0];
  const commands = buildInstallCommands({
    source: skill.source,
    owner: skill.ownerHandle,
    name: skill.name,
    sourceUrl: skill.sourceUrl ?? undefined,
    sourcePath: skill.sourcePath ?? undefined,
    version: latest?.version,
  });

  const avgRating =
    skill.reviews.length > 0
      ? (skill.reviews.reduce((acc, r) => acc + r.rating, 0) / skill.reviews.length).toFixed(1)
      : null;

  return (
    <div className="space-y-6">
      <div className="border-b pb-4">
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <Link href={`/u/${skill.ownerHandle}`} className="hover:text-foreground">
            {skill.ownerHandle}
          </Link>
          <span>/</span>
          <span className="font-semibold text-foreground">{skill.name}</span>
          {skill.status === "PUBLISHED" && <Badge>已发布</Badge>}
          {skill.featured && <Badge className="border-amber-500/40 bg-amber-500/10">精选</Badge>}
        </div>
        <h1 className="mt-2 text-2xl font-bold">{skill.name}</h1>
        <p className="mt-1 text-muted-foreground">{skill.description}</p>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>⬇ {skill.installCount} 安装</span>
          <span>★ {skill._count.favorites} 收藏</span>
          {avgRating && <span>评分 {avgRating}（{skill.reviews.length}）</span>}
          {skill.license && <Badge>{skill.license}</Badge>}
          {latest && <span>v{latest.version}</span>}
          <FavoriteButton
            owner={skill.ownerHandle}
            name={skill.name}
            initialFavorited={isFavorited}
            initialCount={skill._count.favorites}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          {latest?.body ? (
            <section>
              <h2 className="mb-2 text-lg font-semibold">说明文档（SKILL.md）</h2>
              <div className="rounded-lg border p-4">
                <Markdown>{latest.body}</Markdown>
              </div>
            </section>
          ) : (
            <p className="text-sm text-muted-foreground">暂无说明文档。</p>
          )}

          <section>
            <h2 className="mb-2 text-lg font-semibold">评价</h2>
            {skill.reviews.length > 0 ? (
              <div className="space-y-3">
                {skill.reviews.map((r) => (
                  <div key={r.id} className="rounded-lg border p-3">
                    <div className="flex items-center gap-2 text-sm">
                      <span className="font-medium">{r.user.name ?? r.user.handle ?? "匿名"}</span>
                      <span className="text-amber-500">{"★".repeat(r.rating)}</span>
                    </div>
                    {r.body && <p className="mt-1 text-sm text-muted-foreground">{r.body}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">暂无评价。</p>
            )}
            <div className="mt-4">
              {currentUser ? (
                hasReviewed ? (
                  <p className="text-sm text-muted-foreground">你已评价过该技能。</p>
                ) : (
                  <ReviewForm owner={skill.ownerHandle} name={skill.name} />
                )
              ) : (
                <p className="text-sm text-muted-foreground">
                  <Link href="/login" className="underline">
                    登录
                  </Link>
                  后即可评价。
                </p>
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase text-muted-foreground">安装</h2>
            <InstallCommands commands={commands} />
          </section>

          {skill.compatibility.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-semibold uppercase text-muted-foreground">兼容性</h2>
              <div className="flex flex-wrap gap-2">
                {skill.compatibility.map((c) => (
                  <Badge key={c.id}>
                    {c.agent}
                    {c.minVersion || c.maxVersion ? ` ${c.minVersion ?? "*"}${c.maxVersion ? `–${c.maxVersion}` : ""}` : ""}
                  </Badge>
                ))}
              </div>
            </section>
          )}

          {skill.tags.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-semibold uppercase text-muted-foreground">分类 / 标签</h2>
              <div className="flex flex-wrap gap-2">
                {skill.tags.map((t) => (
                  <Link key={t.id} href={`/browse?${t.kind === "CATEGORY" ? "category" : "tag"}=${t.slug}`}>
                    <Badge className="hover:border-primary">{t.name}</Badge>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {latest && latest.files.length > 0 && (
            <section>
              <h2 className="mb-2 text-sm font-semibold uppercase text-muted-foreground">文件（{latest.files.length}）</h2>
              <ul className="max-h-64 overflow-auto rounded-md border text-xs">
                {latest.files.map((f) => (
                  <li key={f.path} className="border-b px-3 py-1.5 last:border-0">
                    <code>{f.path}</code>
                    <span className="ml-2 text-muted-foreground">{f.sizeBytes} B</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {skill.versions.length > 1 && (
            <section>
              <h2 className="mb-2 text-sm font-semibold uppercase text-muted-foreground">版本历史</h2>
              <ul className="space-y-1 text-sm">
                {skill.versions.map((v) => (
                  <li key={v.id} className="flex items-center gap-2">
                    <code>v{v.version}</code>
                    <span className="text-xs text-muted-foreground">{v.createdAt.toISOString().slice(0, 10)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
