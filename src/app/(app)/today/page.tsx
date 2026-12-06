import { requireSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { fmtDate, idr } from "@/lib/fmt";
import { addDateKey, jakartaDateKey, jakartaDayStart } from "@/lib/bibleDates";
import Link from "next/link";

const PILLAR_META: Record<string, { emoji: string; color: string; label: string }> = {
  spiritual: { emoji: "🙏", color: "bg-amber-100 text-amber-700", label: "Spiritual" },
  mental: { emoji: "🧠", color: "bg-sky-100 text-sky-700", label: "Mental" },
  fisik: { emoji: "💪", color: "bg-emerald-100 text-emerald-700", label: "Physical" },
  finansial: { emoji: "💰", color: "bg-violet-100 text-violet-700", label: "Financial" },
  revenue: { emoji: "📈", color: "bg-rose-100 text-rose-700", label: "Revenue" },
  family: { emoji: "💞", color: "bg-pink-100 text-pink-700", label: "Family" },
  personal: { emoji: "✨", color: "bg-fuchsia-100 text-fuchsia-700", label: "Personal" },
};

function calendarHref(date: Date, eventId: string) {
  const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
  return `/calendar?date=${dateKey}&event=${encodeURIComponent(eventId)}`;
}

export default async function TodayPage() {
  const s = await requireSession();
  const now = new Date();
  const bibleTodayKey = jakartaDateKey(now);
  const bibleTodayStart = jakartaDayStart(bibleTodayKey);
  const bibleTomorrowStart = jakartaDayStart(addDateKey(bibleTodayKey, 1));
  const today = new Date(now.toDateString());
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
  const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, 1);
  const weekAgo = new Date(today);
  weekAgo.setDate(weekAgo.getDate() - 7);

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
      where: { startAt: { gte: bibleTodayStart, lt: bibleTomorrowStart } },
      orderBy: { startAt: "asc" },
      include: { attendees: { include: { user: true } } },
    }),
    prisma.opportunity.findMany({
      where: { stage: { in: ["lead", "qualified", "proposal", "negotiation"] } },
    }),
    prisma.transaction.findMany({ where: { date: { gte: monthStart, lt: nextMonth } } }),
    prisma.journalEntry.findFirst({
      where: { userId: s.userId, date: { gte: today } },
    }),
    prisma.devotion.findFirst({
      where: { userId: s.userId, date: { gte: today } },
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
      where: { startAt: { gte: bibleTomorrowStart } },
      orderBy: { startAt: "asc" },
      take: 5,
      include: { attendees: { include: { user: true } } },
    }),
  ]);

  const income = monthTxns.filter((t) => t.kind === "income").reduce((a, b) => a + b.amount, 0);
  const expense = monthTxns.filter((t) => t.kind === "expense").reduce((a, b) => a + b.amount, 0);
  const stale = pipeline.filter((o) => {
    if (o.nextActionAt && new Date(o.nextActionAt) < now) return true;
    if (!o.nextActionAt && (now.getTime() - new Date(o.updatedAt).getTime()) / 86400000 > 5) return true;
    return false;
  });
  const monthDay = now.getDate();
  const monthLen = new Date(today.getFullYear(), today.getMonth() + 1, 0).getDate();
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
  if (!journalToday && now.getHours() >= 19) suggestions.push("It is evening — consider journaling about today.");
  if (workoutsThisWeek < 2 && now.getDay() >= 4) suggestions.push(`You have logged ${workoutsThisWeek} workouts this week. Consider a short session.`);
  const yIncomplete = yesterdayPrio.filter((p) => !p.done);
  if (yIncomplete.length > 0)
    suggestions.push(`${yIncomplete.length} priorities from yesterday are unfinished: “${yIncomplete[0].title}”. Carry them over?`);

  async function setPriorities(formData: FormData) {
    "use server";
    const ss = await requireSession();
    const today = new Date(new Date().toDateString());
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    await prisma.priority.deleteMany({
      where: { userId: ss.userId, date: { gte: today, lt: tomorrow } },
    });
    for (let i = 1; i <= 3; i++) {
      const title = String(formData.get(`title${i}`) || "").trim();
      if (!title) continue;
      const pillar = String(formData.get(`pillar${i}`) || "personal");
      await prisma.priority.create({
        data: { userId: ss.userId, date: today, rank: i, title, pillar },
      });
    }
    revalidatePath("/today");
  }

  async function togglePriority(formData: FormData) {
    "use server";
    const id = String(formData.get("id"));
    const p = await prisma.priority.findUnique({ where: { id } });
    if (p) {
      await prisma.priority.update({
        where: { id },
        data: { done: !p.done, doneAt: !p.done ? new Date() : null },
      });
    }
    revalidatePath("/today");
  }

  async function addLog(formData: FormData) {
    "use server";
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
    <div className="flex flex-col gap-3 sm:gap-5">
      <header className="order-0">
          <p className="text-xs uppercase tracking-wider text-slate-500">
          {now.toLocaleDateString("en-US", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          {" · "}
          {now.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
        </p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">
          Home, {s.emoji} {s.name}
        </h1>
        {phase && (
          <p className="mt-1 text-sm text-slate-600">
            Life phase: <Link href="/phase" className="font-medium text-brand-700 hover:underline">{phase.name}</Link>
            {phase.incomeTargetIdr && (
              <>
                {" · "}target {idr(phase.incomeTargetIdr)}{incomePct !== null && (
                  <span className={incomePct >= monthProgress ? "text-emerald-600" : "text-rose-600"}> ({incomePct}%)</span>
                )}
              </>
            )}
          </p>
        )}
      </header>

      <section className="order-3 grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Link href="/spiritual" className="card p-3 transition hover:shadow-md"><p className="text-xs text-slate-500">🙏 Spiritual</p><p className="mt-1 text-sm font-semibold text-slate-900">{devotionToday ? "Devotion logged today" : "Plan a daily devotion"}</p></Link>
        <Link href="/mental" className="card p-3 transition hover:shadow-md"><p className="text-xs text-slate-500">🧠 Mental</p><p className="mt-1 text-sm font-semibold text-slate-900">{journalToday ? `Journal · mood ${journalToday.moodScore}/10` : "Journal for two minutes"}</p></Link>
        <Link href="/fisik" className="card p-3 transition hover:shadow-md"><p className="text-xs text-slate-500">💪 Physical</p><p className="mt-1 text-sm font-semibold text-slate-900">{workoutsThisWeek} workouts this week</p></Link>
        <Link href="/finansial" className="card p-3 transition hover:shadow-md"><p className="text-xs text-slate-500">💰 Financial</p><p className="mt-1 text-sm font-semibold text-slate-900">Net {idr(income - expense)} this month</p></Link>
      </section>

      <section className="order-4 card p-3 sm:p-4">
        <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold text-slate-900">📆 Coming up</h2><Link href="/calendar" className="text-xs text-brand-700 hover:underline">Open →</Link></div>
        {nextActivities.length === 0 ? <p className="text-sm text-slate-500">No upcoming activities.</p> : <ul className="space-y-2">
          {nextActivities.map((event) => {
            const date = new Date(event.startAt);
            return <li key={event.id}><Link href={calendarHref(date, event.id)} className="flex items-center gap-2.5 rounded-lg border border-slate-100 bg-white/70 px-2.5 py-1.5 transition hover:bg-slate-50">
              <span className="flex h-9 w-10 shrink-0 flex-col items-center justify-center rounded-md bg-brand-50 text-brand-700"><span className="text-[9px] uppercase">{date.toLocaleDateString("en-US", { month: "short" })}</span><span className="text-base font-bold leading-none">{date.getDate()}</span></span>
              <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium text-slate-900">{event.title}</span><span className="block text-[11px] text-slate-500">{event.allDay ? "All day" : date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}{event.attendees.length ? ` · ${event.attendees.map((a) => a.user.emoji).join(" ")}` : ""}</span></span><span aria-hidden className="text-slate-400">→</span>
            </Link></li>;
          })}
        </ul>}
      </section>

      {/* Smart suggestions */}
      {suggestions.length > 0 && (
        <section className="order-2 rounded-2xl border border-brand-200 bg-gradient-to-br from-brand-50 to-violet-50 p-4">
          <h2 className="mb-2 text-sm font-semibold text-brand-800">💡 Today’s insights</h2>
          <ul className="space-y-1 text-sm text-slate-800">
            {suggestions.map((s, i) => (
              <li key={i}>· {s}</li>
            ))}
          </ul>
        </section>
      )}

      <div className="order-1 grid items-start gap-3 sm:gap-5 lg:grid-cols-2">
        {/* Priorities */}
        <section className="order-2 card p-3 sm:p-5">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">🎯 Today’s top three priorities</h2>
          {priorities.length === 0 ? (
            <form action={setPriorities} className="space-y-2">
              <p className="mb-2 text-xs text-slate-500">One for work, one for a pillar, and one to recharge.</p>
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex gap-2">
                  <input
                    name={`title${i}`}
                    placeholder={`#${i} — ${i === 1 ? "biggest needle mover" : i === 2 ? "pillar maintenance" : "refresh / personal"}`}
                    className="input flex-1"
                  />
                  <select name={`pillar${i}`} className="input !w-32" defaultValue={i === 1 ? "revenue" : i === 2 ? "spiritual" : "personal"}>
                    <option value="revenue">📈 Revenue</option>
                    <option value="spiritual">🙏 Spiritual</option>
                    <option value="mental">🧠 Mental</option>
                    <option value="fisik">💪 Physical</option>
                    <option value="finansial">💰 Financial</option>
                    <option value="family">💞 Family</option>
                    <option value="personal">✨ Personal</option>
                  </select>
                </div>
              ))}
              <button className="btn-primary mt-2">Save priorities</button>
            </form>
          ) : (
            <ul className="space-y-2">
              {priorities.map((p) => {
                const m = PILLAR_META[p.pillar] || PILLAR_META.personal;
                return (
                  <li key={p.id} className="flex items-start gap-3">
                    <form action={togglePriority}>
                      <input type="hidden" name="id" value={p.id} />
                      <button
                        className={`mt-0.5 flex h-6 w-6 items-center justify-center rounded-full border ${p.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300"}`}
                      >
                        {p.done ? "✓" : ""}
                      </button>
                    </form>
                    <div className="min-w-0 flex-1">
                      <p className={`text-sm font-medium ${p.done ? "text-slate-400 line-through" : "text-slate-900"}`}>
                        <span className="mr-1 text-xs text-slate-400">#{p.rank}</span>
                        {p.title}
                      </p>
                  <span className={`pill mt-1 ${m.color}`}>{m.emoji} {m.label}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Agenda hari ini */}
        <section className="order-1 card p-3 sm:p-5">
          <div className="mb-2 flex items-center justify-between gap-2"><h2 className="text-base font-semibold text-slate-900">📆 Today’s schedule</h2><Link href="/calendar" className="shrink-0 text-xs text-brand-700 hover:underline">Open calendar →</Link></div>
          {upcoming.length === 0 ? (
            <p className="text-sm text-slate-500">Nothing scheduled for today.</p>
          ) : (
            <ul className="space-y-2">
              {upcoming.map((e) => (
                <li key={e.id} className="rounded-lg border border-slate-100 transition hover:bg-slate-50">
                  <Link href={calendarHref(new Date(e.startAt), e.id)} className="flex items-center gap-3 p-2.5">
                  <div className="flex h-10 w-12 flex-col items-center justify-center rounded-md bg-brand-50 text-brand-700">
                    <span className="text-[9px] uppercase">{new Date(e.startAt).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{e.title}</p>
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
          {nextBibleReading && (
            <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50/70 p-3">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-800">
                {bibleReadingIsToday ? "📖 Today’s reading plan" : "📖 Next reading plan"}
                {bibleReadingDone ? " · completed ✓" : ""}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">{nextBibleReading.passage}</p>
              <div className="mt-2 rounded-lg bg-white/80 px-2.5 py-2">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-amber-800">Verse to reflect on · {nextBibleReading.verseReference}</p>
                <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{nextBibleReading.verseText}</p>
              </div>
              <Link href="/spiritual" className="mt-2 inline-block text-xs font-medium text-amber-800 hover:underline">Open reading &amp; reflection →</Link>
            </div>
          )}
        </section>

      </div>

      {/* Quick log shortcuts to pillars */}
      <section className="order-5 card p-3 sm:p-4">
        <h2 className="mb-2 text-base font-semibold text-slate-900">⚡ Quick actions</h2>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <QuickLink href="/spiritual" emoji="🙏" label="Log devotion" done={!!devotionToday} />
          <QuickLink href="/spiritual" emoji="📖" label="Read the Bible" done={bibleReadingDone} />
          <QuickLink href="/mental" emoji="🧠" label="Daily journal" done={!!journalToday} />
          <QuickLink href="/fisik" emoji="💪" label="Log workout" />
          <QuickLink href="/finansial" emoji="💰" label="Log transaction" />
        </div>
      </section>

      <div className="order-6 grid items-start gap-3 sm:gap-5 lg:grid-cols-2">
        <section className="card p-3 sm:p-5">
          <div className="mb-3 flex items-center justify-between"><div><h2 className="text-lg font-semibold text-slate-900">📊 Pipeline</h2><p className="text-xs text-slate-500">{pipeline.length} open · {idr(pipeline.reduce((a, o) => a + Math.round(o.estimatedValue * o.probability / 100), 0))} forecast</p></div><Link href="/pipeline" className="text-xs text-brand-700 hover:underline">View →</Link></div>
          {stale.length > 0 ? <div className="rounded-xl border border-amber-200 bg-amber-50 p-3"><p className="text-xs font-semibold text-amber-900">Needs a follow-up · {stale.length}</p><ul className="mt-2 space-y-1 text-xs text-amber-800">{stale.slice(0, 3).map((o) => <li key={o.id} className="truncate">{o.title} · {idr(o.estimatedValue)}</li>)}</ul></div> : <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800">No stale opportunities.</p>}
        </section>

        <section className="card p-3 sm:p-5">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">📝 Quick log</h2>
          <form action={addLog} className="space-y-2">
            <div className="flex gap-2"><select name="kind" aria-label="Log type" className="input !w-32"><option value="note">📒 Note</option><option value="meeting">👥 Meeting</option><option value="mom">📋 MoM</option><option value="accomplishment">🏆 Win</option><option value="blocker">🚧 Blocker</option><option value="decision">🧭 Decision</option></select><input name="title" placeholder="Short title" required className="input flex-1" /></div>
            <textarea name="body" rows={2} placeholder="Details (optional)" className="input" />
            <div className="flex gap-2"><input name="tag" placeholder="Tag (optional)" className="input flex-1" /><button className="btn-primary">Save log</button></div>
          </form>
          {todayLogs.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{todayLogs.slice(0, 3).map((l) => <span key={l.id} className="max-w-full truncate rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">{l.title}</span>)}</div>}
        </section>
      </div>
    </div>
  );
}

function QuickLink({ href, emoji, label, done }: { href: string; emoji: string; label: string; done?: boolean }) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-2 rounded-lg border p-3 text-sm transition ${
        done ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
      }`}
    >
      <span className="text-xl">{emoji}</span>
      <span className="flex-1">{label}</span>
      {done && <span className="text-xs">✓</span>}
    </Link>
  );
}
