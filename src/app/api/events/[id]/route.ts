import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (s.isImpersonating) return NextResponse.json({ error: "read_only_preview" }, { status: 403 });
  const { id } = await ctx.params;
  const b = await req.json();
  const existing = await prisma.event.findUnique({ where: { id }, select: { sourceKey: true, visibility: true } });
  if (!existing) return NextResponse.json({ error: "event not found" }, { status: 404 });
  if (existing.sourceKey?.startsWith("bible-reading-v2:")) {
    return NextResponse.json({ error: "reading plan events are managed by the Bible reading plan" }, { status: 409 });
  }
  if (existing.visibility !== "both" && existing.visibility !== s.loginId) return NextResponse.json({ error: "event not found" }, { status: 404 });
  await prisma.event.update({
    where: { id },
    data: {
      title: b.title,
      description: b.description || null,
      category: b.category,
      allDay: !!b.allDay,
      startAt: new Date(b.startAt),
      endAt: b.endAt ? new Date(b.endAt) : null,
      location: b.location || null,
      visibility: ["both", "ryan", "lisa"].includes(b.visibility) ? b.visibility : "both",
    },
  });
  // reset attendees
  await prisma.eventAttendee.deleteMany({ where: { eventId: id } });
  if (b.attendeeIds?.length) {
    await prisma.eventAttendee.createMany({
      data: b.attendeeIds.map((uid: string) => ({ eventId: id, userId: uid })),
    });
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (s.isImpersonating) return NextResponse.json({ error: "read_only_preview" }, { status: 403 });
  const { id } = await ctx.params;
  const existing = await prisma.event.findUnique({ where: { id }, select: { sourceKey: true, visibility: true } });
  if (!existing) return NextResponse.json({ error: "event not found" }, { status: 404 });
  if (existing.sourceKey?.startsWith("bible-reading-v2:")) {
    return NextResponse.json({ error: "reading plan events are managed by the Bible reading plan" }, { status: 409 });
  }
  if (existing.visibility !== "both" && existing.visibility !== s.loginId) return NextResponse.json({ error: "event not found" }, { status: 404 });
  await prisma.event.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
