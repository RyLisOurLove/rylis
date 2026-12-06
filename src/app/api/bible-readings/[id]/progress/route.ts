import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const { id } = await ctx.params;
  const reading = await prisma.bibleReadingDay.findUnique({ where: { id }, select: { id: true } });
  if (!reading) return NextResponse.json({ error: "reading not found" }, { status: 404 });

  const body = await req.json();
  const worshipSongId = typeof body.worshipSongId === "string" && body.worshipSongId ? body.worshipSongId : null;
  if (worshipSongId && !await prisma.worshipSong.findUnique({ where: { id: worshipSongId }, select: { id: true } })) {
    return NextResponse.json({ error: "song not found" }, { status: 400 });
  }
  const progressData = {
    ...(typeof body.notes === "string" ? { notes: body.notes.slice(0, 12000) } : {}),
    ...(typeof body.reflection === "string" ? { reflection: body.reflection.slice(0, 12000) } : {}),
    ...(typeof body.prayer === "string" ? { prayer: body.prayer.slice(0, 12000) } : {}),
    ...(typeof body.actionToDo === "string" ? { actionToDo: body.actionToDo.slice(0, 12000) } : {}),
    ...(typeof body.isPrivate === "boolean" ? { isPrivate: body.isPrivate } : {}),
    ...(Object.hasOwn(body, "worshipSongId") ? { worshipSongId } : {}),
    ...(Object.hasOwn(body, "worshipKey") ? { worshipKey: typeof body.worshipKey === "string" && /^[A-G](#|b)?$/.test(body.worshipKey) ? body.worshipKey : null } : {}),
  };

  let completionSummary;
  if (Array.isArray(body.completedFor)) {
    const family = await prisma.user.findMany({ where: { loginId: { in: ["ryan", "lisa"] } }, select: { id: true, name: true, emoji: true } });
    const validIds = new Set(family.map((user) => user.id));
    const selectedIds: string[] = [...new Set<string>((body.completedFor as unknown[]).filter((value): value is string => typeof value === "string"))];
    if (selectedIds.some((userId) => !validIds.has(userId))) {
      return NextResponse.json({ error: "invalid completion target" }, { status: 400 });
    }
    const completedAt = new Date();
    const updates = await Promise.all(family.map(async (user) => {
      const done = selectedIds.includes(user.id);
      const progress = await prisma.bibleReadingProgress.upsert({
        where: { readingDayId_userId: { readingDayId: id, userId: user.id } },
        update: { doneAt: done ? completedAt : null },
        create: { readingDayId: id, userId: user.id, doneAt: done ? completedAt : null },
        select: { userId: true, doneAt: true },
      });
      return { user, doneAt: progress.doneAt?.toISOString() ?? null };
    }));
    completionSummary = updates.filter((item) => item.doneAt);
  }

  const progress = await prisma.bibleReadingProgress.upsert({
    where: { readingDayId_userId: { readingDayId: id, userId: session.userId } },
    update: {
      ...(Array.isArray(body.completedFor) ? {} : { doneAt: body.done ? new Date() : null }),
      ...progressData,
    },
    create: {
      readingDayId: id,
      userId: session.userId,
      doneAt: Array.isArray(body.completedFor) ? (body.completedFor.includes(session.userId) ? new Date() : null) : (body.done ? new Date() : null),
      ...progressData,
    },
  });

  return NextResponse.json({ progress, ...(completionSummary ? { completionSummary } : {}) });
}
