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
    where: {
      ...(from && to ? { startAt: { gte: new Date(from), lt: new Date(to) } } : {}),
      OR: [{ visibility: "both" }, { visibility: s.loginId }],
    },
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
  // Collapse legacy morning/evening plan reminders into one 07:00 reading card.
  const dailyReadings = new Map<string, typeof events[number]>();
  const calendarEvents = events.filter((event) => {
    if (!event.bibleReadingDay) return true;
    if (dailyReadings.has(event.bibleReadingDay.id)) return false;
    dailyReadings.set(event.bibleReadingDay.id, event);
    return true;
  });
  for (const event of dailyReadings.values()) {
    const day = event.bibleReadingDay!;
    const parts = new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(day.date);
    const dateKey = `${parts.find((part) => part.type === "year")?.value}-${parts.find((part) => part.type === "month")?.value}-${parts.find((part) => part.type === "day")?.value}`;
    event.title = `Bible reading · ${day.passage}`;
    event.description = `${day.verseReference}: ${day.verseText}`;
    event.startAt = new Date(`${dateKey}T07:00:00+07:00`);
    event.endAt = null;
    event.allDay = false;
  }
  const importantDates = await prisma.importantDate.findMany({
    where: { OR: [{ visibility: "both" }, { visibility: s.loginId }] },
  });
  const rangeStart = from ? new Date(from) : new Date();
  const rangeEnd = to ? new Date(to) : new Date(rangeStart.getTime() + 90 * 86400000);
  const specialEvents = importantDates.flatMap((date) => {
    const years = date.repeatsYearly ? Array.from({ length: Math.max(0, rangeEnd.getUTCFullYear() - rangeStart.getUTCFullYear() + 1) }, (_, i) => rangeStart.getUTCFullYear() + i) : [date.year ?? rangeStart.getUTCFullYear()];
    return years.filter((year) => (!date.year || year >= date.year) && (date.repeatsYearly || date.year === null || year === date.year)).map((year) => {
      const startAt = new Date(Date.UTC(year, date.month - 1, date.day, 12));
      if (from && startAt < rangeStart || to && startAt >= rangeEnd) return null;
      let detail = date.notes ?? "";
      if (date.year && (date.kind === "birthday" || date.kind === "anniversary")) {
        const yearsCount = year - date.year;
        if (yearsCount >= 0) detail = [detail, date.kind === "birthday" ? `${date.isInMemory ? "Would have been " : "Turning "}${yearsCount}` : `${yearsCount} year${yearsCount === 1 ? "" : "s"} married`].filter(Boolean).join(" · ");
      } else if (date.kind === "memorial" && date.year && date.notes === null) {
        detail = `In loving memory · ${year - date.year} year${year - date.year === 1 ? "" : "s"} ago`;
      }
      return {
        id: `important-${date.id}-${year}`,
        importantDate: { id: date.id, kind: date.kind, year: date.year, occurrenceYear: year, visibility: date.visibility, notes: date.notes, displayDetail: detail },
        title: date.title,
        description: detail || null,
        category: date.kind === "birthday" ? "birthday" : date.kind === "anniversary" ? "anniversary" : "lainnya",
        allDay: true,
        startAt: startAt.toISOString(),
        endAt: startAt.toISOString(),
        location: null,
        createdById: date.createdById,
        attendees: [],
        bibleReadingDay: null,
      };
    }).filter((event): event is NonNullable<typeof event> => event !== null);
  });
  const readingIds = [...new Set(calendarEvents.flatMap((event) => event.bibleReadingDay ? [event.bibleReadingDay.id] : []))];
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
  const withReadingProgress = calendarEvents.map((event) => ({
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
  return NextResponse.json({ events: [...withReadingProgress, ...specialEvents].sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime()) });
}

export async function POST(req: Request) {
  const s = await getSession();
  if (!s) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  if (s.isImpersonating) return NextResponse.json({ error: "read_only_preview" }, { status: 403 });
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
      visibility: ["both", "ryan", "lisa"].includes(b.visibility) ? b.visibility : "both",
      createdById: s.userId,
      attendees: {
        create: (b.attendeeIds || []).map((id: string) => ({ userId: id })),
      },
    },
  });
  return NextResponse.json({ event: e });
}
