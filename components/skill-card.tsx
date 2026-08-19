import Link from "next/link";
import { Badge } from "@/components/badge";

export interface SkillCardData {
  ownerHandle: string;
  name: string;
  description: string;
  installCount: number;
  favoriteCount: number;
  compatibility: { id: string; agent: string }[];
}

export function SkillCard({ skill }: { skill: SkillCardData }) {
  return (
    <Link
      href={`/skills/${skill.ownerHandle}/${skill.name}`}
      className="group flex flex-col rounded-lg border bg-card p-4 transition-colors hover:border-primary/60"
    >
      <h3 className="font-medium group-hover:text-primary">
        {skill.ownerHandle}/<span className="font-semibold">{skill.name}</span>
      </h3>
      <p className="mt-1 line-clamp-2 flex-1 text-sm text-muted-foreground">{skill.description}</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {skill.compatibility.slice(0, 3).map((c) => (
          <Badge key={c.id}>{c.agent}</Badge>
        ))}
        <span className="ml-auto text-xs text-muted-foreground">
          ⬇ {skill.installCount} · ★ {skill.favoriteCount}
        </span>
      </div>
    </Link>
  );
}
