import { NextResponse } from "next/server";
import { SignJWT } from "jose";
import { cookies } from "next/headers";
import { getSession, VIEW_AS_COOKIE } from "@/lib/session";
import { prisma } from "@/lib/prisma";

const key = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret");

export async function POST(request: Request) {
  const session = await getSession();
  const jar = await cookies();
  const body = await request.json().catch(() => ({}));
  if (body.action === "stop") {
    if (!session?.isImpersonating) return NextResponse.json({ error: "no_view_as_session" }, { status: 400 });
    jar.delete(VIEW_AS_COOKIE);
    return NextResponse.json({ ok: true });
  }
  if (!session || session.loginId !== "ryan" || session.isImpersonating) return NextResponse.json({ error: "forbidden" }, { status: 403 });
  const lisa = await prisma.user.findUnique({ where: { loginId: "lisa" }, select: { id: true } });
  if (!lisa) return NextResponse.json({ error: "lisa_not_found" }, { status: 404 });
  const token = await new SignJWT({ actorId: session.userId, targetId: "lisa" })
    .setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("30m").sign(key());
  jar.set(VIEW_AS_COOKIE, token, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 30 * 60 });
  return NextResponse.json({ ok: true });
}
