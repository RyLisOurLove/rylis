import { NextRequest, NextResponse } from "next/server";
import { jwtVerify } from "jose";

const COOKIE = "rylis_view_as";
const key = () => new TextEncoder().encode(process.env.AUTH_SECRET || "dev-secret");

export async function middleware(request: NextRequest) {
  if (["GET", "HEAD", "OPTIONS"].includes(request.method)) return NextResponse.next();
  if (request.nextUrl.pathname === "/api/impersonation") return NextResponse.next();
  const token = request.cookies.get(COOKIE)?.value;
  if (!token) return NextResponse.next();
  try {
    await jwtVerify(token, key());
    return NextResponse.json({ error: "read_only_view_as_lisa", message: "Stop viewing as Lisa before making changes." }, { status: 403 });
  } catch {
    return NextResponse.next();
  }
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
