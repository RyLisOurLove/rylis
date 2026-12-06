import { requireSession, requireEditableSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { idr } from "@/lib/fmt";
import { addDateKey, jakartaDateKey, jakartaDayStart } from "@/lib/bibleDates";
import Link from "next/link";
import LocalDateTime from "./LocalDateTime";
import NextReadingPreview from "./NextReadingPreview";
import TodayPriorities from "./TodayPriorities";

function calendarHref(date: Date, eventId: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(date);
  const dateKey = `${parts.find((p) => p.type === "year")?.value}-${parts.find((p) => p.type === "month")?.value}-${parts.find((p) => p.type === "day")?.value}`;
  return `/calendar?date=${dateKey}&event=${encodeURIComponent(eventId)}`;
}
function localDay(date: Date) {
  return new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jakarta", day: "numeric" }).format(date);
}
export default async function TodayPage() {
  const s = await requireSession();
  const now = new Date();
  const bibleTodayKey = jakartaDateKey(now);
  const bibleTodayStart = jakartaDayStart(bibleTodayKey);
  const bibleTomorrowStart = jakartaDayStart(addDateKey(bibleTodayKey, 1));
  const today = bibleTodayStart;
  const tomorrow = bibleTomorrowStart;
  const yesterday = jakartaDayStart(addDateKey(bibleTodayKey, -1));
  const monthKey = bibleTodayKey.slice(0, 7);
  const monthStart = jakartaDayStart(`${monthKey}-01`);
  const nextMonthDate = new Date(`${monthKey}-01T12:00:00+07:00`);
  nextMonthDate.setUTCMonth(nextMonthDate.getUTCMonth() + 1);
  const nextMonth = jakartaDayStart(`${nextMonthDate.toISOString().slice(0, 7)}-01`);
  const weekAgo = jakartaDayStart(addDateKey(bibleTodayKey, -7));

  const [
    phase,
    priorities,
    yesterdayPrio,
    upcoming,
    pipeline,
    monthTxns,
    journalToday,
    devotionToday,
    workoutsThisWeek,
    todayLogs,
    nextBibleReading,
    nextActivities,
    visionPreview,
  ] = await Promise.all([
    prisma.lifePhase.findFirst({ where: { active: true } }),
    prisma.priority.findMany({
      where: { userId: s.userId, date: { gte: today, lt: tomorrow } },
      orderBy: { rank: "asc" },
    }),
    prisma.priority.findMany({
      where: { userId: s.userId, date: { gte: yesterday, lt: today } },
    }),
    prisma.event.findMany({
      where: { startAt: { gte: bibleTodayStart, lt: bibleTomorrowStart }, AND: [{ OR: [{ visibility: "both" }, { visibility: s.loginId }] }, { OR: [{ bibleReadingDayId: null }, { sourceKey: { endsWith: ":daily" } }, { sourceKey: { endsWith: ":morning" } }] }] },
      orderBy: { startAt: "asc" },
      include: { attendees: { include: { user: true } }, bibleReadingDay: { select: { date: true, passage: true } } },
    }),
    prisma.opportunity.findMany({
      where: { stage: { in: ["lead", "qualified", "proposal", "negotiation"] } },
    }),
    prisma.transaction.findMany({ where: { date: { gte: monthStart, lt: nextMonth } } }),
    prisma.journalEntry.findFirst({
      where: { userId: s.userId, date: { gte: today, lt: tomorrow } },
    }),
    prisma.devotion.findFirst({
      where: { userId: s.userId, date: { gte: today, lt: tomorrow } },
    }),
    prisma.workoutLog.count({
      where: { userId: s.userId, date: { gte: weekAgo } },
    }),
    prisma.dailyLog.findMany({
      where: { userId: s.userId, date: { gte: today, lt: tomorrow } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.bibleReadingDay.findFirst({
      where: { date: { gte: bibleTodayStart } },
      orderBy: { date: "asc" },
      include: {
        progress: {
          where: { userId: s.userId },
          select: { doneAt: true },
        },
      },
    }),
    prisma.event.findMany({
      where: { startAt: { gte: bibleTomorrowStart }, AND: [{ OR: [{ visibility: "both" }, { visibility: s.loginId }] }, { OR: [{ bibleReadingDayId: null }, { sourceKey: { endsWith: ":daily" } }, { sourceKey: { endsWith: ":morning" } }] }] },
      orderBy: { startAt: "asc" },
      take: 5,
      include: { attendees: { include: { user: true } }, bibleReadingDay: { select: { date: true, passage: true } } },
    }),
    prisma.vision.findMany({ orderBy: [{ pinned: "desc" }, { createdAt: "desc" }], take: 3, select: { id: true, title: true, description: true, boardImageData: true } }),
  ]);

  const income = monthTxns.filter((t) => t.kind === "income").reduce((a, b) => a + b.amount, 0);
  const expense = monthTxns.filter((t) => t.kind === "expense").reduce((a, b) => a + b.amount, 0);
  const localHour = Number(new Intl.DateTimeFormat("en-US", { timeZone: "Asia/Jakarta", hour: "numeric", hourCycle: "h23" }).format(now));
  const weekday = new Date(`${bibleTodayKey}T12:00:00+07:00`).getUTCDay();
  const stale = pipeline.filter((o) => {
    if (o.nextActionAt && new Date(o.nextActionAt) < now) return true;
    if (!o.nextActionAt && (now.getTime() - new Date(o.updatedAt).getTime()) / 86400000 > 5) return true;
    return false;
  });
  const monthDay = Number(bibleTodayKey.slice(8, 10));
  const monthLen = new Date(Number(monthKey.slice(0, 4)), Number(monthKey.slice(5, 7)), 0).getDate();
  const monthProgress = Math.round((monthDay / monthLen) * 100);
  const incomePct = phase?.incomeTargetIdr
    ? Math.round((income / phase.incomeTargetIdr) * 100)
    : null;
  const bibleReadingIsToday = !!nextBibleReading && nextBibleReading.date >= bibleTodayStart && nextBibleReading.date < bibleTomorrowStart;
  const bibleReadingDone = bibleReadingIsToday && !!nextBibleReading?.progress[0]?.doneAt;

  // Smart suggestions — deterministic, no AI needed
  const suggestions: string[] = [];
  if (!phase) suggestions.push("Set a Life Phase so agent suggestions have context. Open /phase.");
  if (priorities.length === 0) suggestions.push("Your top three priorities are not set. Use the form below or ask Claude.");
  if (incomePct !== null && incomePct < monthProgress - 10)
    suggestions.push(`Revenue is behind: ${incomePct}% of target by day ${monthDay}/${monthLen}. Review the pipeline or look for a new opportunity.`);
  if (stale.length > 0) suggestions.push(`${stale.length} stale opportunities: ${stale.slice(0, 2).map(o => o.title).join(", ")}.`);
  if (!devotionToday) suggestions.push("You have not logged a daily devotion today.");
  if (bibleReadingIsToday && !bibleReadingDone) suggestions.push(`Today’s Bible reading: ${nextBibleReading.passage}. Open Spiritual to read and reflect.`);
  if (!journalToday && localHour >= 19) suggestions.push("It is evening — consider journaling about today.");
  if (workoutsThisWeek < 2 && weekday >= 4) suggestions.push(`You have logged ${workoutsThisWeek} workouts this week. Consider a short session.`);
  const yIncomplete = yesterdayPrio.filter((p) => !p.done);
  if (yIncomplete.length > 0)
    suggestions.push(`${yIncomplete.length} priorities from yesterday are unfinished: “${yIncomplete[0].title}”. Carry them over?`);

  async function setPriorities(formData: FormData) {
    "use server";
    await requireEditableSession();
    const ss = await requireSession();
    const key = jakartaDateKey();
    const today = jakartaDayStart(key);
    const tomorrow = jakartaDayStart(addDateKey(key, 1));

    for (let i = 1; i <= 3; i++) {
      const title = String(formData.get(`title${i}`) || "").trim();
      const current = await prisma.priority.findFirst({ where: { userId: ss.userId, date: { gte: today, lt: tomorrow }, rank: i } });
      if (!title) { if (current) await prisma.priority.delete({ where: { id: current.id } }); continue; }
      const pillar = String(formData.get(`pillar${i}`) || "personal");
      if (current) await prisma.priority.update({ where: { id: current.id }, data: { title, pillar } });
      else await prisma.priority.create({ data: { userId: ss.userId, date: today, rank: i, title, pillar } });
    }
    revalidatePath("/today");
  }

  async function togglePriority(formData: FormData) {
    "use server";
    await requireEditableSession();
    const ss = await requireSession();
    const id = String(formData.get("id"));
    const p = await prisma.priority.findFirst({ where: { id, userId: ss.userId } });
    if (p) {
      await prisma.priority.update({
        where: { id },
        data: { done: !p.done, doneAt: !p.done ? new Date() : null },
      });
    }
    revalidatePath("/today");
  }

  async function removePriority(formData: FormData) {
    "use server";
    await requireEditableSession();
    const ss = await requireSession();
    await prisma.priority.deleteMany({ where: { id: String(formData.get("id")), userId: ss.userId } });
    revalidatePath("/today");
  }

  async function addLog(formData: FormData) {
    "use server";
    await requireEditableSession();
    const ss = await requireSession();
    await prisma.dailyLog.create({
      data: {
        userId: ss.userId,
        date: new Date(),
        kind: String(formData.get("kind") || "note"),
        title: String(formData.get("title")),
        body: String(formData.get("body") || ""),
        tag: String(formData.get("tag") || "") || null,
      },
    });
    revalidatePath("/today");
  }

  return (
    <div className="flex min-w-0 max-w-full flex-col gap-3 overflow-x-clip sm:gap-5">
      <header className="order-0"><LocalDateTime /></header>

      <div className="order-2 grid min-w-0 grid-cols-1 items-stretch gap-3 lg:grid-cols-3">
        <section className="min-w-0 rounded-2xl border border-brand-200 bg-gradient-to-br from-brand-50 to-violet-50 p-3 sm:p-4">
          <div className="mb-2 flex items-center justify-between"><h2 className="text-sm font-semibold text-brand-800">💡 Today’s insights</h2><span className="text-[10px] text-brand-700">{suggestions.length}</span></div>
          {suggestions.length ? <ul className="list-disc space-y-1.5 pl-4 text-xs text-slate-700">{suggestions.map((item, i) => <li key={i}>{item}</li>)}</ul> : <p className="text-xs text-slate-600">You’re in a good rhythm today.</p>}
        </section>
        <section className="grid min-w-0 grid-cols-2 gap-2 lg:col-span-2">
          <Link href="/spiritual" className="card min-w-0 p-3 transition hover:shadow-md"><p className="text-xs text-slate-500">🙏 Spiritual</p><p className="mt-1 truncate text-sm font-semibold text-slate-900">{devotionToday ? "Devotion logged" : "Daily devotion"}</p></Link>
          <Link href="/mental" className="card min-w-0 p-3 transition hover:shadow-md"><p className="text-xs text-slate-500">🧠 Mental</p><p className="mt-1 truncate text-sm font-semibold text-slate-900">{journalToday ? `Journal · ${journalToday.moodScore}/10` : "Journal for two minutes"}</p></Link>
          <Link href="/fisik" className="card min-w-0 p-3 transition hover:shadow-md"><p className="text-xs text-slate-500">💪 Physical</p><p className="mt-1 truncate text-sm font-semibold text-slate-900">{workoutsThisWeek} workouts this week</p></Link>
          <Link href="/finansial" className="card min-w-0 p-3 transition hover:shadow-md"><p className="text-xs text-slate-500">💰 Financial</p><p className="mt-1 truncate text-sm font-semibold text-slate-900">Net {idr(income - expense)}</p></Link>
        </section>
      </div>

      <section className="order-3 grid min-w-0 grid-cols-1 items-start gap-3 lg:grid-cols-2">
      <div className="card min-w-0 max-w-full p-3 sm:p-4">
        <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold text-slate-900">📆 Coming up</h2><Link href="/calendar" className="text-xs text-brand-700 hover:underline">Open →</Link></div>
        {nextActivities.length === 0 ? <p className="text-sm text-slate-500">No upcoming activities.</p> : <ul className="space-y-2">
          {nextActivities.slice(0, 4).map((event) => {
            const date = event.bibleReadingDay ? new Date(`${jakartaDateKey(event.bibleReadingDay.date)}T07:00:00+07:00`) : new Date(event.startAt);
            return <li key={event.id}><Link href={calendarHref(date, event.id)} className="flex items-center gap-2.5 rounded-lg border border-slate-100 bg-white/70 px-2.5 py-1.5 transition hover:bg-slate-50">
              <span className="flex h-9 w-10 shrink-0 flex-col items-center justify-center rounded-md bg-brand-50 text-brand-700"><span className="text-[9px] uppercase">{date.toLocaleDateString("en-US", { timeZone: "Asia/Jakarta", month: "short" })}</span><span className="text-base font-bold leading-none">{localDay(date)}</span></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-slate-900">{event.bibleReadingDay ? `📖 Bible reading · ${event.bibleReadingDay.passage}` : event.title}</span><span className="block text-[11px] text-slate-500">{event.allDay ? "All day" : date.toLocaleTimeString("en-US", { timeZone: "Asia/Jakarta", hour: "numeric", minute: "2-digit", hour12: true })}{event.attendees.length ? ` · ${event.attendees.map((a) => a.user.emoji).join(" ")}` : ""}</span></span><span aria-hidden className="text-slate-400">→</span>
            </Link></li>;
          })}
        </ul>}
      </div>
      <Link href="/vision" className="card block min-w-0 max-w-full p-3 transition hover:shadow-md sm:p-4">
        <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold text-slate-900">✨ Vision board</h2><span className="text-xs text-brand-700">Open →</span></div>
        {visionPreview.length === 0 ? <p className="text-sm text-slate-500">Add a shared vision together.</p> : <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">{visionPreview.slice(0, 2).map((vision) => <div key={vision.id} className="min-w-0 overflow-hidden rounded-xl bg-slate-50">{vision.boardImageData && <img src={vision.boardImageData} alt="" className="h-20 w-full object-cover" />}<div className="min-w-0 p-3"><p className="truncate text-sm font-semibold text-slate-800">{vision.title}</p><p className="mt-1 line-clamp-2 break-words text-xs text-slate-500">{vision.description || "A shared dream"}</p></div></div>)}</div>}
      </Link>
      </section>

      {/* Smart suggestions */}
      <div className="order-1 grid min-w-0 grid-cols-1 items-start gap-3 sm:gap-5 lg:grid-cols-2">
        {/* Priorities */}
        <div className="order-2 min-w-0"><TodayPriorities priorities={priorities} save={setPriorities} toggle={togglePriority} remove={removePriority} /></div>

        {/* Agenda hari ini */}
        <section className="order-1 card min-w-0 max-w-full p-3 sm:p-5">
          <div className="mb-2 flex items-center justify-between gap-2"><h2 className="text-base font-semibold text-slate-900">📆 Today’s schedule</h2><Link href="/calendar" className="shrink-0 text-xs text-brand-700 hover:underline">Open calendar →</Link></div>
          {upcoming.length === 0 ? (
            <p className="text-sm text-slate-500">Nothing scheduled for today.</p>
          ) : (
            <ul className="space-y-2">
              {upcoming.map((e) => (
                <li key={e.id} className="rounded-lg border border-slate-100 transition hover:bg-slate-50">
                  <Link href={calendarHref(e.bibleReadingDay ? new Date(`${jakartaDateKey(e.bibleReadingDay.date)}T07:00:00+07:00`) : new Date(e.startAt), e.id)} className="flex items-center gap-3 p-2.5">
                  <div className="flex h-10 w-12 flex-col items-center justify-center rounded-md bg-brand-50 text-brand-700">
                    <span className="text-[9px] uppercase">{e.bibleReadingDay ? "7:00 AM" : new Date(e.startAt).toLocaleTimeString("en-US", { timeZone: "Asia/Jakarta", hour: "numeric", minute: "2-digit", hour12: true })}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{e.bibleReadingDay ? `📖 Bible reading · ${e.bibleReadingDay.passage}` : e.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {e.location || ""}
                      {e.attendees.length > 0 ? ` · ${e.attendees.map(a => a.user.emoji).join(" ")}` : ""}
                    </p>
                  </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {nextBibleReading && <NextReadingPreview reference={nextBibleReading.verseReference} passage={nextBibleReading.passage} text={nextBibleReading.verseText} date={new Date(nextBibleReading.date).toLocaleDateString("en-US", { timeZone: "Asia/Jakarta", month: "short", day: "numeric" })} isToday={bibleReadingIsToday} done={bibleReadingDone} />}
        </section>

      </div>

      <div className="order-6 grid min-w-0 grid-cols-1 items-start gap-3 sm:gap-5 lg:grid-cols-2">
        <section className="card min-w-0 p-3 sm:p-5">
          <div className="mb-3 flex items-center justify-between"><div><h2 className="text-lg font-semibold text-slate-900">📊 Pipeline</h2><p className="text-xs text-slate-500">{pipeline.length} open · {idr(pipeline.reduce((a, o) => a + Math.round(o.estimatedValue * o.probability / 100), 0))} forecast</p></div><Link href="/pipeline" className="text-xs text-brand-700 hover:underline">View →</Link></div>
          {stale.length > 0 ? <div className="rounded-xl border border-amber-200 bg-amber-50 p-3"><p className="text-xs font-semibold text-amber-900">Needs a follow-up · {stale.length}</p><ul className="mt-2 space-y-1 text-xs text-amber-800">{stale.slice(0, 3).map((o) => <li key={o.id} className="truncate">{o.title} · {idr(o.estimatedValue)}</li>)}</ul></div> : <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">No stale opportunities.</p>}
        </section>

        <section className="card min-w-0 p-3 sm:p-5">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">📝 Quick log</h2>
          <form action={addLog} className="space-y-2">
            <div className="flex min-w-0 gap-2"><select name="kind" aria-label="Log type" className="input !w-32 shrink-0"><option value="note">📒 Note</option><option value="meeting">👥 Meeting</option><option value="mom">📋 MoM</option><option value="accomplishment">🏆 Win</option><option value="blocker">🚧 Blocker</option><option value="decision">🧭 Decision</option></select><input name="title" placeholder="Short title" required className="input min-w-0 flex-1" /></div>
            <textarea name="body" rows={2} placeholder="Details (optional)" className="input" />
            <div className="flex min-w-0 gap-2"><input name="tag" placeholder="Tag (optional)" className="input min-w-0 flex-1" /><button className="btn-primary shrink-0">Save log</button></div>
          </form>
          {todayLogs.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{todayLogs.slice(0, 3).map((l) => <span key={l.id} className="max-w-full truncate rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">{l.title}</span>)}</div>}
        </section>
      </div>
    </div>
  );
}
