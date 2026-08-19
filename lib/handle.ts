import { prisma } from "@/lib/db";

export async function generateUniqueHandle(suggestion: string): Promise<string> {
  const base =
    suggestion
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 30) || "user";
  let handle = base;
  let i = 1;
  while (await prisma.user.findUnique({ where: { handle } })) {
    handle = `${base}-${i++}`;
  }
  return handle;
}
