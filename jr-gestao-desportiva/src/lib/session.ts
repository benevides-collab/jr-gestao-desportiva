import { SignJWT, jwtVerify } from "jose";

import { profiles, type Profile } from "@/lib/roles";

export const sessionCookieName = "jr_session";

const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET ?? "jr-dev-secret-change-me"
);

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  role: Profile;
};

export function createSessionToken(user: SessionUser) {
  return new SignJWT(user)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("8h")
    .sign(secret);
}

export async function verifySessionToken(token: string | undefined): Promise<SessionUser | null> {
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, secret, { algorithms: ["HS256"] });
    if (
      typeof payload.id !== "string" ||
      typeof payload.name !== "string" ||
      typeof payload.email !== "string" ||
      !profiles.includes(payload.role as Profile) ||
      typeof payload.exp !== "number"
    ) {
      return null;
    }

    return {
      id: payload.id,
      name: payload.name,
      email: payload.email,
      role: payload.role as Profile,
    };
  } catch {
    return null;
  }
}
