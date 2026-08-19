import Link from "next/link";
import { SkillCard } from "@/components/skill-card";
import { getHomeSections, type SkillCardItem } from "@/lib/queries";

export const dynamic = "force-dynamic";

function Section({ title, skills, empty }: { title: string; skills: SkillCardItem[]; empty: string }) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {skills.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {skills.map((s) => (
            <SkillCard key={s.id} skill={s} />
          ))}
        </div>
      )}
    </section>
  );
}

export default async function HomePage() {
  const { latest, trending, featured } = await getHomeSections();

  return (
    <div>
      <div className="rounded-xl border bg-card p-8 text-center">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">AI Valley Skills</h1>
        <p className="mx-auto mt-2 max-w-2xl text-muted-foreground">
          发现、分享与安装 AI Agent 技能（SKILL.md）。从 GitHub 同步或直接上传，跨 Claude Code、Cursor、Codex、Windsurf 等工具使用。
        </p>
        <div className="mt-5 flex justify-center gap-3">
          <Link href="/browse" className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90">
            浏览技能
          </Link>
          <Link href="/submit" className="rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent">
            提交技能
          </Link>
        </div>
      </div>

      <Section title="精选" skills={featured} empty="暂无精选技能。" />
      <Section title="最新发布" skills={latest} empty="暂无已发布技能。" />
      <Section title="最受欢迎" skills={trending} empty="暂无热门技能。" />
    </div>
  );
}
