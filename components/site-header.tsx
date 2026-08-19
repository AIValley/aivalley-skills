import Link from "next/link";
import { LogoutButton } from "@/components/logout-button";
import { getCurrentUser } from "@/lib/auth-helpers";

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="shrink-0 font-semibold tracking-tight">
          AI Valley Skills
        </Link>
        <nav className="hidden items-center gap-3 text-sm sm:flex">
          <Link href="/browse" className="text-muted-foreground transition-colors hover:text-foreground">
            浏览
          </Link>
          <Link href="/browse?sort=installs" className="text-muted-foreground transition-colors hover:text-foreground">
            热门
          </Link>
          {user && (
            <Link href="/dashboard" className="text-muted-foreground transition-colors hover:text-foreground">
              仪表盘
            </Link>
          )}
        </nav>
        <form action="/browse" method="get" className="ml-auto flex w-full max-w-xs items-center">
          <input
            name="q"
            type="search"
            placeholder="搜索技能…"
            className="h-9 w-full rounded-md border border-input bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
        </form>
        <div className="flex shrink-0 items-center gap-3 text-sm">
          {user ? (
            <>
              <Link href="/submit" className="text-muted-foreground transition-colors hover:text-foreground">
                提交
              </Link>
              {user.role === "ADMIN" && (
                <Link href="/admin" className="text-muted-foreground transition-colors hover:text-foreground">
                  管理
                </Link>
              )}
              <LogoutButton />
            </>
          ) : (
            <>
              <Link href="/login" className="text-muted-foreground transition-colors hover:text-foreground">
                登录
              </Link>
              <Link
                href="/register"
                className="rounded-md bg-primary px-3 py-1.5 font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                注册
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
