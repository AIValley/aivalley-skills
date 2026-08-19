import { redirect } from "next/navigation";
import { SubmitForm } from "@/components/submit-form";
import { getCurrentUser } from "@/lib/auth-helpers";

export const dynamic = "force-dynamic";

export default async function SubmitPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-bold">提交技能</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        通过 GitHub 仓库、ZIP 上传或粘贴 SKILL.md 提交技能，审核通过后进入公共目录。
      </p>
      <SubmitForm />
    </div>
  );
}
