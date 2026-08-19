import type { User } from "@prisma/client";
import { prisma } from "@/lib/db";
import { generateUniqueHandle } from "@/lib/handle";
import { createServerSupabase } from "@/lib/supabase/server";

interface AuthUser {
  id: string;
  email?: string | null;
  user_metadata?: Record<string, unknown>;
}

async function ensureUser(authUser: AuthUser): Promise<User | null> {
  const id = authUser.id;
  const email = authUser.email ?? null;
  const metadata = authUser.user_metadata ?? {};
  const name =
    (typeof metadata.name === "string" && metadata.name) ||
    email?.split("@")[0] ||
    "user";
  const preferredHandle =
    typeof metadata.handle === "string" && metadata.handle ? metadata.handle : null;
  const image = typeof metadata.avatar_url === "string" ? metadata.avatar_url : null;

  let user = await prisma.user.findUnique({ where: { id } });
  if (!user) {
    const handle = await generateUniqueHandle(preferredHandle ?? name);
    user = await prisma.user.create({ data: { id, email, name, image, handle } });
  } else {
    const changed =
      user.email !== email ||
      user.name !== name ||
      (image && user.image !== image);
    if (changed) {
      user = await prisma.user.update({
        where: { id },
        data: {
          email: email ?? user.email,
          name: name ?? user.name,
          ...(image ? { image } : {}),
        },
      });
    }
  }
  return user;
}

export async function getCurrentUser(): Promise<User | null> {
  const supabase = await createServerSupabase();
  const {
    data: { user: authUser },
    error,
  } = await supabase.auth.getUser();
  if (error || !authUser) return null;
  return ensureUser(authUser);
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) throw new Error("UNAUTHORIZED");
  return user;
}

export async function requireAdmin(): Promise<User> {
  const user = await getCurrentUser();
  if (!user || user.role !== "ADMIN") throw new Error("FORBIDDEN");
  return user;
}
