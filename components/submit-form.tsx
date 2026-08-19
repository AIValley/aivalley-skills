"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";

type Mode = "github" | "zip" | "paste";

const modes: { key: Mode; label: string }[] = [
  { key: "github", label: "GitHub 仓库" },
  { key: "zip", label: "上传 ZIP" },
  { key: "paste", label: "粘贴 SKILL.md" },
];

export function SubmitForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("github");
  const [repoUrl, setRepoUrl] = useState("");
  const [content, setContent] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      let res: Response;
      if (mode === "github") {
        res = await fetch("/api/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "github", repoUrl }),
        });
      } else if (mode === "paste") {
        res = await fetch("/api/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "paste", content }),
        });
      } else {
        if (!file) {
          setError("请选择 ZIP 文件");
          setLoading(false);
          return;
        }
        const fd = new FormData();
        fd.append("file", file);
        res = await fetch("/api/submit", { method: "POST", body: fd });
      }

      const data = (await res.json()) as { error?: string; count?: number; slug?: string };
      if (!res.ok) {
        setError(data.error ?? "提交失败");
      } else {
        setSuccess(
          mode === "github"
            ? `已提交，发现并入库 ${data.count ?? 0} 个技能，等待审核。`
            : "提交成功，等待审核。",
        );
        if (data.slug) router.push(`/skills/${data.slug}`);
      }
    } catch {
      setError("网络错误，请稍后重试");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-4">
      <div className="flex gap-1 rounded-md border p-1">
        {modes.map((m) => (
          <button
            key={m.key}
            type="button"
            onClick={() => setMode(m.key)}
            className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              mode === m.key ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {mode === "github" && (
        <input
          required
          placeholder="https://github.com/owner/repo"
          value={repoUrl}
          onChange={(e) => setRepoUrl(e.target.value)}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
        />
      )}

      {mode === "zip" && (
        <input
          type="file"
          accept=".zip"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="w-full text-sm"
        />
      )}

      {mode === "paste" && (
        <textarea
          required
          placeholder={"---\nname: my-skill\ndescription: 描述\n---\n\n# 说明\n技能正文…"}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          className="min-h-64 w-full rounded-md border border-input bg-background p-3 font-mono text-sm outline-none focus:ring-2 focus:ring-ring"
        />
      )}

      {error && <p className="text-sm text-destructive">{error}</p>}
      {success && <p className="text-sm text-emerald-600">{success}</p>}

      <Button type="submit" disabled={loading}>
        {loading ? "提交中…" : "提交技能"}
      </Button>
    </form>
  );
}
