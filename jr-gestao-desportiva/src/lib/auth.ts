import "server-only";

import bcrypt from "bcryptjs";
import { cookies } from "next/headers";

import { getPrisma } from "@/lib/prisma";
import { profileFromRoleSlug, type Profile } from "@/lib/roles";
import { createSessionToken, sessionCookieName, verifySessionToken, type SessionUser } from "@/lib/session";

export type { SessionUser } from "@/lib/session";

export async function createSession(user: SessionUser) {
  const token = await createSessionToken(user);

  (await cookies()).set(sessionCookieName, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  });
}

export async function clearSession() {
  (await cookies()).delete(sessionCookieName);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  return verifySessionToken((await cookies()).get(sessionCookieName)?.value);
}

export async function validateCredentials(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();

  if (process.env.DATABASE_URL) {
    const dbUser = await getPrisma().user.findUnique({
      where: { email: normalizedEmail },
      include: { role: true },
    });

    if (dbUser?.isActive) {
      const validPassword = await bcrypt.compare(password, dbUser.passwordHash);

      if (validPassword) {
        return {
          id: dbUser.id,
          name: dbUser.name,
          email: dbUser.email,
          role: profileFromRoleSlug(dbUser.role.slug),
        };
      }
    }
  }

  const fallbackEmail = process.env.ADMIN_EMAIL ?? "admin@jr.local";
  const fallbackPassword = process.env.ADMIN_PASSWORD ?? "admin123";

  if (normalizedEmail === fallbackEmail && password === fallbackPassword) {
    return {
      id: "dev-admin",
      name: "Administrador JR",
      email: fallbackEmail,
      role: "SUPER_ADMIN" as Profile,
    };
  }

  return null;
}
