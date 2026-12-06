import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (session.isImpersonating) return NextResponse.json({ error: "read_only_preview" }, { status: 403 });
  const { id } = await ctx.params;
  const body = await req.json();
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 160) : "";
  if (!title) return NextResponse.json({ error: "title required" }, { status: 400 });
  const existing = await prisma.worshipSong.findUnique({ where: { id }, select: { id: true } });
  if (!existing) return NextResponse.json({ error: "song not found" }, { status: 404 });
  const duplicate = await prisma.worshipSong.findUnique({ where: { title }, select: { id: true } });
  if (duplicate && duplicate.id !== id) return NextResponse.json({ error: "title already exists" }, { status: 409 });
  const song = await prisma.worshipSong.update({ where: { id }, data: { title }, select: { id: true, title: true } });
  return NextResponse.json({ song });
}
