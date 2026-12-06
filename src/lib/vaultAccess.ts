import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";

const COOKIE = "rylis_private_access";
const MAX_AGE_SECONDS = 15 * 60;

function key() {
  return new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret");
}

export async function hasPrivateAccess(userId: string) {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return false;
  try {
    const { payload } = await jwtVerify(token, key());
    return payload.uid === userId;
  } catch {
    return false;
  }
}

export async function grantPrivateAccess(userId: string) {
  const token = await new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(key());
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: MAX_AGE_SECONDS,
  });
}

export async function clearPrivateAccess() {
  const jar = await cookies();
  jar.delete(COOKIE);
}
