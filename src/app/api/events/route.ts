import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export async function GET(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const url = new URL(req.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const events = await prisma.event.findMany({
    where: from && to ? { startAt: { gte: new Date(from), lt: new Date(to) } } : {},
    orderBy: { startAt: "asc" },
    include: {
      attendees: { include: { user: { select: { id: true, name: true, emoji: true } } } },
      bibleReadingDay: {
        include: {
          progress: {
            where: { userId: s.userId },
            include: {
              user: { select: { id: true, name: true, emoji: true } },
              worshipSong: { select: { id: true, title: true } },
            },
          },
        },
      },
    },
  });
  const readingIds = [...new Set(events.flatMap((event) => event.bibleReadingDay ? [event.bibleReadingDay.id] : []))];
  const completed = readingIds.length ? await prisma.bibleReadingProgress.findMany({
    where: { readingDayId: { in: readingIds }, doneAt: { not: null } },
    select: {
      readingDayId: true,
      doneAt: true,
      user: { select: { id: true, name: true, emoji: true } },
    },
  }) : [];
  const worshipEntries = readingIds.length ? await prisma.worshipEntry.findMany({
    where: { bibleReadingProgress: { readingDayId: { in: readingIds } } },
    include: {
      song: { select: { id: true, title: true } },
      bibleReadingProgress: { select: { readingDayId: true, userId: true, user: { select: { id: true, name: true, emoji: true } } } },
    },
  }) : [];
  const legacyWorship = readingIds.length ? await prisma.bibleReadingProgress.findMany({
    where: { readingDayId: { in: readingIds }, worshipSongId: { not: null } },
    select: { id: true, readingDayId: true, userId: true, worshipKey: true, worshipSong: { select: { id: true, title: true } }, user: { select: { id: true, name: true, emoji: true } } },
  }) : [];
  const summaries = new Map<string, typeof completed>();
  for (const item of completed) summaries.set(item.readingDayId, [...(summaries.get(item.readingDayId) ?? []), item]);
  const withReadingProgress = events.map((event) => ({
    ...event,
    bibleReadingDay: event.bibleReadingDay ? {
      ...event.bibleReadingDay,
      completionSummary: summaries.get(event.bibleReadingDay.id) ?? [],
      worshipEntries: [
        ...worshipEntries.filter((entry) => entry.bibleReadingProgress?.readingDayId === event.bibleReadingDay?.id).map((entry) => ({
        id: entry.id,
        songId: entry.songId,
        key: entry.key,
        song: entry.song,
        userId: entry.bibleReadingProgress!.userId,
        user: entry.bibleReadingProgress!.user,
        })),
        ...legacyWorship.filter((entry) => entry.readingDayId === event.bibleReadingDay?.id && entry.worshipSong).map((entry) => ({
          id: `legacy-${entry.id}`,
          songId: entry.worshipSong!.id,
          key: entry.worshipKey ?? "D",
          song: entry.worshipSong!,
          userId: entry.userId,
          user: entry.user,
        })),
      ],
    } : null,
  }));
  return NextResponse.json({ events: withReadingProgress });
}

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const b = await req.json();
  if (!b.title || !b.startAt) return NextResponse.json({ error: "title & startAt required" }, { status: 400 });
  const e = await prisma.event.create({
    data: {
      title: b.title,
      description: b.description || null,
      category: b.category || "personal",
      allDay: !!b.allDay,
      startAt: new Date(b.startAt),
      endAt: b.endAt ? new Date(b.endAt) : null,
      location: b.location || null,
      createdById: s.userId,
      attendees: {
        create: (b.attendeeIds || []).map((id: string) => ({ userId: id })),
      },
    },
  });
  return NextResponse.json({ event: e });
}
