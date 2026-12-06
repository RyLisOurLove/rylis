import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function PUT(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (session.isImpersonating) return NextResponse.json({ error: "read_only_preview" }, { status: 403 });

  const { id } = await ctx.params;
  const reading = await prisma.bibleReadingDay.findUnique({ where: { id }, select: { id: true } });
  if (!reading) return NextResponse.json({ error: "reading not found" }, { status: 404 });

  const body = await req.json();
  const worshipSongId = typeof body.worshipSongId === "string" && body.worshipSongId ? body.worshipSongId : null;
  if (worshipSongId && !await prisma.worshipSong.findUnique({ where: { id: worshipSongId }, select: { id: true } })) {
    return NextResponse.json({ error: "song not found" }, { status: 400 });
  }
  let worshipEntries: { songId: string; key: string }[] | undefined;
  if (Array.isArray(body.worshipEntries)) {
    if (!body.worshipEntries.every((entry: unknown) => !!entry && typeof entry === "object" && "songId" in entry && typeof entry.songId === "string" && "key" in entry && typeof entry.key === "string" && /^[A-G](#|b)?$/.test(entry.key))) {
      return NextResponse.json({ error: "invalid worship selection" }, { status: 400 });
    }
    worshipEntries = body.worshipEntries as { songId: string; key: string }[];
    const songIds = [...new Set(worshipEntries.map((entry) => entry.songId))];
    const validSongs = await prisma.worshipSong.findMany({ where: { id: { in: songIds } }, select: { id: true } });
    if (validSongs.length !== songIds.length) return NextResponse.json({ error: "one or more songs were not found" }, { status: 400 });
  }
  const progressData = {
    ...(typeof body.notes === "string" ? { notes: body.notes.slice(0, 12000) } : {}),
    ...(typeof body.reflection === "string" ? { reflection: body.reflection.slice(0, 12000) } : {}),
    ...(typeof body.prayer === "string" ? { prayer: body.prayer.slice(0, 12000) } : {}),
    ...(typeof body.actionToDo === "string" ? { actionToDo: body.actionToDo.slice(0, 12000) } : {}),
    ...(typeof body.isPrivate === "boolean" ? { isPrivate: body.isPrivate } : {}),
    ...(Object.hasOwn(body, "worshipSongId") ? { worshipSongId } : {}),
    ...(Object.hasOwn(body, "worshipKey") ? { worshipKey: typeof body.worshipKey === "string" && /^[A-G](#|b)?$/.test(body.worshipKey) ? body.worshipKey : null } : {}),
    ...(worshipEntries !== undefined ? { worshipSongId: null, worshipKey: null } : {}),
  };
  const worshipEntryUpdate = worshipEntries !== undefined ? { deleteMany: {}, create: worshipEntries.map((entry) => ({ key: entry.key, song: { connect: { id: entry.songId } } })) } : undefined;
  const worshipEntryCreate = worshipEntries !== undefined ? { create: worshipEntries.map((entry) => ({ key: entry.key, song: { connect: { id: entry.songId } } })) } : undefined;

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
      ...(typeof body.done === "boolean" ? { doneAt: body.done ? new Date() : null } : {}),
      ...progressData,
      ...(worshipEntryUpdate ? { worshipEntries: worshipEntryUpdate } : {}),
    },
    create: {
      readingDayId: id,
      userId: session.userId,
      doneAt: Array.isArray(body.completedFor) ? (body.completedFor.includes(session.userId) ? new Date() : null) : (body.done ? new Date() : null),
      ...progressData,
      ...(worshipEntryCreate ? { worshipEntries: worshipEntryCreate } : {}),
    },
  });

  return NextResponse.json({ progress, ...(completionSummary ? { completionSummary } : {}) });
}
