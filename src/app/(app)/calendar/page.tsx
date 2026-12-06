import { requireSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import SharedCalendar from "./SharedCalendar";

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ date?: string; event?: string }> }) {
  const s = await requireSession();
  const params = await searchParams;
  const people = await prisma.user.findMany({
    select: { id: true, name: true, emoji: true },
    orderBy: { name: "asc" },
  });
  return (
    <div className="space-y-3">
      <header className="flex items-baseline justify-between">
        <h1 className="text-3xl font-bold text-slate-900">📆 Calendar</h1>
        <p className="text-sm text-slate-500">A shared calendar for Ryan &amp; Lisa.</p>
      </header>
      <SharedCalendar people={people} meId={s.userId} initialDate={params.date} initialEventId={params.event} />
    </div>
  );
}
