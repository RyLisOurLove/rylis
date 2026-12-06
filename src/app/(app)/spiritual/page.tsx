import { requireSession, requireEditableSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { jakartaDateKey, jakartaDayStart } from "@/lib/bibleDates";
import { revalidatePath } from "next/cache";
import BibleReadingPlan from "./BibleReadingPlan";
import SpiritualLogs from "./SpiritualLogs";

async function readWorshipEntries(formData: FormData) {
  let raw: unknown;
  try { raw = JSON.parse(String(formData.get("worshipEntries") || "[]")); } catch { throw new Error("Invalid worship list."); }
  if (!Array.isArray(raw)) throw new Error("Invalid worship list.");
  const entries = raw.filter((entry): entry is { songId: string; key: string } => !!entry && typeof entry === "object" && "songId" in entry && typeof entry.songId === "string" && "key" in entry && typeof entry.key === "string" && /^[A-G](#|b)?$/.test(entry.key));
  if (entries.length !== raw.length) throw new Error("Choose a song and key for each worship selection.");
  const songIds = [...new Set(entries.map((entry) => entry.songId))];
  const songs = await prisma.worshipSong.findMany({ where: { id: { in: songIds } }, select: { id: true } });
  if (songs.length !== songIds.length) throw new Error("One or more selected songs no longer exist.");
  return entries;
}

export default async function SpiritualPage() {
  const s = await requireSession();
  const todayKey = jakartaDateKey();
  const todayStart = jakartaDayStart(todayKey);
  const [devotions, altars, readings, completedReadingProgress, family, worshipSongs] = await Promise.all([
    prisma.devotion.findMany({
      where: { OR: [{ userId: s.userId }, { isPrivate: false }] },
      orderBy: { date: "desc" },
      take: 15,
      include: { user: { select: { name: true, emoji: true } }, worshipEntries: { include: { song: { select: { title: true } } } } },
    }),
    prisma.familyAltar.findMany({
      where: { OR: [{ ledById: s.userId }, { isPrivate: false }] },
      orderBy: { date: "desc" },
      take: 10,
      include: { ledBy: true, worshipEntries: { include: { song: { select: { title: true } } } } },
    }),
    prisma.bibleReadingDay.findMany({
      orderBy: { date: "asc" },
      include: {
        progress: {
          where: { OR: [{ userId: s.userId }, { isPrivate: false }] },
          include: {
            user: { select: { id: true, name: true, emoji: true } },
            worshipSong: { select: { id: true, title: true } },
            worshipEntries: { include: { song: { select: { id: true, title: true } } } },
          },
        },
      },
    }),
    prisma.bibleReadingProgress.findMany({
      where: { doneAt: { not: null } },
      select: { readingDayId: true, doneAt: true, user: { select: { id: true, name: true, emoji: true } } },
    }),
    prisma.user.findMany({ where: { loginId: { in: ["ryan", "lisa"] } }, select: { id: true, loginId: true, name: true, emoji: true } }),
    prisma.worshipSong.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true } }),
  ]);
  const [readingWorshipEntries, legacyWorship] = await Promise.all([
    prisma.worshipEntry.findMany({
      include: {
        song: { select: { id: true, title: true } },
        bibleReadingProgress: { select: { readingDayId: true, userId: true, user: { select: { id: true, name: true, emoji: true } } } },
      },
    }),
    prisma.bibleReadingProgress.findMany({
      where: { worshipSongId: { not: null } },
      select: { id: true, readingDayId: true, userId: true, worshipKey: true, worshipSong: { select: { id: true, title: true } }, user: { select: { id: true, name: true, emoji: true } } },
    }),
  ]);
  type ReadingWorship = { id: string; songId: string; key: string; song: { id: string; title: string }; userId: string; user: { id: string; name: string; emoji: string } };
  const worshipByReading = new Map<string, ReadingWorship[]>();
  for (const entry of readingWorshipEntries) {
    const progress = entry.bibleReadingProgress;
    if (progress) worshipByReading.set(progress.readingDayId, [...(worshipByReading.get(progress.readingDayId) ?? []), {
      id: entry.id, songId: entry.songId, key: entry.key, song: entry.song, userId: progress.userId, user: progress.user,
    }]);
  }
  for (const entry of legacyWorship) {
    if (!entry.worshipSong) continue;
    worshipByReading.set(entry.readingDayId, [...(worshipByReading.get(entry.readingDayId) ?? []), {
      id: `legacy-${entry.id}`, songId: entry.worshipSong.id, key: entry.worshipKey ?? "D", song: entry.worshipSong, userId: entry.userId, user: entry.user,
    }]);
  }
  const completedByReading = new Map<string, { user: { id: string; name: string; emoji: string }; doneAt: string }[]>();
  for (const item of completedReadingProgress) {
    if (item.doneAt) completedByReading.set(item.readingDayId, [
      ...(completedByReading.get(item.readingDayId) ?? []),
      { user: item.user, doneAt: item.doneAt.toISOString() },
    ]);
  }
  const firstMissedReading = readings.find((reading) => reading.date < todayStart && !reading.progress.find((progress) => progress.userId === s.userId)?.doneAt);
  const initialReading = firstMissedReading
    ?? readings.find((reading) => reading.date.getTime() === todayStart.getTime())
    ?? readings.find((reading) => reading.date >= todayStart)
    ?? readings.at(-1);

  async function addDevotion(formData: FormData) {
    "use server";
    await requireEditableSession();
    const ss = await requireSession();
    await prisma.devotion.create({
      data: {
        userId: ss.userId,
        date: jakartaDayStart(String(formData.get("date"))),
        passage: String(formData.get("passage")),
        version: String(formData.get("version") || "TB"),
        insight: String(formData.get("insight")),
        prayer: String(formData.get("prayer") || "") || null,
        mood: String(formData.get("mood") || "") || null,
        isPrivate: formData.get("isPrivate") === "on",
      actionToDo: String(formData.get("actionToDo") || ""),
      worshipEntries: { create: (await readWorshipEntries(formData)).map((entry) => ({ key: entry.key, song: { connect: { id: entry.songId } } })) },
      },
    });
    revalidatePath("/spiritual");
  }

  async function addAltar(formData: FormData) {
    "use server";
    await requireEditableSession();
    const ss = await requireSession();
    await prisma.familyAltar.create({
      data: {
        date: jakartaDayStart(String(formData.get("date"))),
        ledById: ss.userId,
        passage: String(formData.get("passage")),
        topic: String(formData.get("topic")),
        notes: String(formData.get("insight") || ""),
        insight: String(formData.get("insight") || ""),
        actionToDo: String(formData.get("actionToDo") || ""),
        prayerFor: String(formData.get("prayerFor") || "") || null,
        isPrivate: formData.get("isPrivate") === "on",
        worshipEntries: { create: (await readWorshipEntries(formData)).map((entry) => ({ key: entry.key, song: { connect: { id: entry.songId } } })) },
      },
    });
    revalidatePath("/spiritual");
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">🙏 Spiritual</h1>
        <p className="mt-1 text-sm text-slate-600">Grow in faith through Scripture, reflection, and prayer.</p>
      </header>

      <section className="card border-amber-200 bg-gradient-to-br from-amber-50/70 to-white p-3 sm:p-4">
        <BibleReadingPlan
          readings={readings.map((reading) => ({
            ...reading,
            date: reading.date.toISOString(),
            progress: reading.progress.map((progress) => ({
              ...progress,
              doneAt: progress.doneAt?.toISOString() ?? null,
            })),
            completionSummary: completedByReading.get(reading.id) ?? [],
            worshipEntries: worshipByReading.get(reading.id) ?? [],
          }))}
          currentUserId={s.userId}
          currentUserLoginId={s.loginId === "lisa" ? "lisa" : "ryan"}
          todayKey={todayKey}
          initialReadingId={initialReading?.id ?? null}
          family={family.map((person) => ({ ...person, loginId: person.loginId === "lisa" ? "lisa" as const : "ryan" as const }))}
          songs={worshipSongs}
        />
      </section>

      <SpiritualLogs
        todayKey={todayKey}
        songs={worshipSongs}
        devotions={devotions.map((entry) => ({ ...entry, date: entry.date.toISOString() }))}
        altars={altars.map((entry) => ({ ...entry, date: entry.date.toISOString() }))}
        addDevotion={addDevotion}
        addAltar={addAltar}
      />
    </div>
  );
}
