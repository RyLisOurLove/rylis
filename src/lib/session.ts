import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "./prisma";

const COOKIE = "rylis_session";
export const VIEW_AS_COOKIE = "rylis_view_as";
const ALG = "HS256";

function key() {
  return new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret");
}

export async function createSession(userId: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { sessionVersion: true } });
  if (!user) return;
  const token = await new SignJWT({ uid: userId, sv: user.sessionVersion })
    .setProtectedHeader({ alg: ALG })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(key());

  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  const jar = await cookies();
  jar.delete(COOKIE);
  jar.delete(VIEW_AS_COOKIE);
}

export async function getSession() {
  const jar = await cookies();
  const t = jar.get(COOKIE)?.value;
  if (!t) return null;
  try {
    const { payload } = await jwtVerify(t, key());
    const user = await prisma.user.findUnique({
      where: { id: payload.uid as string },
    });
    if (!user || (payload.sv ?? 0) !== user.sessionVersion) return null;
    const base = { userId: user.id, name: user.name, emoji: user.emoji, loginId: user.loginId, actorUserId: user.id, isImpersonating: false };
    const viewToken = jar.get(VIEW_AS_COOKIE)?.value;
    if (!viewToken) return base;
    try {
      const { payload: view } = await jwtVerify(viewToken, key());
      if (view.actorId !== user.id || view.targetId !== "lisa" || user.loginId !== "ryan") return base;
      const target = await prisma.user.findUnique({ where: { loginId: "lisa" } });
      if (!target) return base;
      return { userId: target.id, name: target.name, emoji: target.emoji, loginId: target.loginId, actorUserId: user.id, isImpersonating: true };
    } catch {
      return base;
    }
  } catch {
    return null;
  }
}

export async function requireSession() {
  const s = await getSession();
  if (!s) redirect("/login");
  return s;
}

export async function requireEditableSession() {
  const session = await requireSession();
  if (session.isImpersonating) redirect("/today?readonly=1");
  return session;
}
