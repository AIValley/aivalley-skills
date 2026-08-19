"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { createBrowserSupabase } from "@/lib/supabase/client";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", handle: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  function set<K extends keyof typeof form>(key: K, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    const supabase = createBrowserSupabase();
    const { data, error } = await supabase.auth.signUp({
      email: form.email,
      password: form.password,
      options: { data: { name: form.name, handle: form.handle } },
    });

    if (error) {
      setError(error.message);
      setLoading(false);
      return;
    }

    if (data.session) {
      router.push("/");
      router.refresh();
    } else {
      setSuccess("注册成功！请查收邮箱中的确认邮件后登录。");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto mt-10 max-w-sm">
      <h1 className="text-2xl font-bold">注册</h1>
      <form onSubmit={onSubmit} className="mt-4 space-y-3">
        <input
          required
          placeholder="昵称"
          value={form.name}
          onChange={(e) => set("name", e.target.value)}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        />
        <input
          required
          placeholder="用户名（字母/数字/连字符）"
          value={form.handle}
          onChange={(e) => set("handle", e.target.value)}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        />
        <input
          type="email"
          required
          placeholder="邮箱"
          value={form.email}
          onChange={(e) => set("email", e.target.value)}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        />
        <input
          type="password"
          required
          minLength={6}
          placeholder="密码（至少 6 位）"
          value={form.password}
          onChange={(e) => set("password", e.target.value)}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
        />
        {error && <p className="text-sm text-destructive">{error}</p>}
        {success && <p className="text-sm text-emerald-600">{success}</p>}
        <Button type="submit" disabled={loading} className="w-full">
          {loading ? "注册中…" : "注册"}
        </Button>
      </form>
    </div>
  );
}
