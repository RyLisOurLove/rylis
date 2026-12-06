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
    <div className="min-h-0 md:h-full">
      <SharedCalendar people={people} meId={s.userId} initialDate={params.date} initialEventId={params.event} />
    </div>
  );
}
