import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const songs = await prisma.worshipSong.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true } });
  return NextResponse.json({ songs });
}

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (session.isImpersonating) return NextResponse.json({ error: "read_only_preview" }, { status: 403 });
  const body = await req.json();
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 160) : "";
  if (!title) return NextResponse.json({ error: "title required" }, { status: 400 });
  const song = await prisma.worshipSong.upsert({ where: { title }, update: {}, create: { title }, select: { id: true, title: true } });
  return NextResponse.json({ song });
}
