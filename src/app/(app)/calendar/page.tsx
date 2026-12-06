import { requireSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import SharedCalendar from "./SharedCalendar";

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ date?: string; event?: string }> }) {
  const s = await requireSession();
  const params = await searchParams;
  const [people, songs] = await Promise.all([
    prisma.user.findMany({ select: { id: true, name: true, emoji: true, loginId: true }, orderBy: { name: "asc" } }),
    prisma.worshipSong.findMany({ orderBy: { title: "asc" }, select: { id: true, title: true } }),
  ]);
  return (
    <div className="min-h-0 md:h-full">
      <SharedCalendar people={people} songs={songs} meId={s.userId} currentUserLoginId={s.loginId === "lisa" ? "lisa" : "ryan"} readOnly={s.isImpersonating} canSeedStarterDates={s.loginId === "ryan" && !s.isImpersonating} initialDate={params.date} initialEventId={params.event} />
    </div>
  );
}
