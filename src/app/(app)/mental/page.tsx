import { requireSession, requireEditableSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { fmtDate, toInputDate } from "@/lib/fmt";
import { revalidatePath } from "next/cache";
import JournalForm from "./JournalForm";

export default async function MentalPage() {
  const s = await requireSession();
  const entries = await prisma.journalEntry.findMany({
    where: { userId: s.userId },
    orderBy: { date: "desc" },
    take: 30,
  });

  const last7 = entries.slice(0, 7).reverse();
  const avg7 = last7.length
    ? Math.round((last7.reduce((sum, entry) => sum + entry.moodScore, 0) / last7.length) * 10) / 10
    : null;

  async function add(formData: FormData) {
    "use server";
    await requireEditableSession();
    const session = await requireSession();
    const date = String(formData.get("date") || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return;
    const [year, month, day] = date.split("-").map(Number);
    const parsedDate = new Date(Date.UTC(year, month - 1, day));
    if (parsedDate.getUTCFullYear() !== year || parsedDate.getUTCMonth() !== month - 1 || parsedDate.getUTCDate() !== day) return;

    await prisma.journalEntry.create({
      data: {
        userId: session.userId,
        date: parsedDate,
        moodScore: Math.min(10, Math.max(1, Number(formData.get("moodScore")) || 7)),
        emotions: formData.getAll("emotions").map(String).join(","),
        events: String(formData.get("events") || ""),
        reflection: String(formData.get("reflection") || ""),
        gratitude: String(formData.get("gratitude") || "") || null,
      },
    });
    revalidatePath("/mental");
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">🧠 Mental</h1>
      </header>

      <section className="card p-4 sm:p-5">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">📝 Today’s journal</h2>
        <JournalForm action={add} today={toInputDate(new Date())} />
      </section>

      <section className="card grid gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(240px,0.75fr)_minmax(0,1.5fr)]">
        <div className="min-w-0">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-slate-900">Mood · last 7 days</h2>
            {avg7 !== null && <span className="pill bg-brand-100 text-brand-700">Avg {avg7}/10</span>}
          </div>
          {last7.length === 0 ? (
            <p className="text-sm text-slate-500">No journal entries this week.</p>
          ) : (
            <div className="flex h-28 items-end gap-2 sm:h-32">
              {last7.map((entry) => (
                <div key={entry.id} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                  <div className="flex h-full w-full items-end">
                    <div
                      className="w-full rounded-t bg-gradient-to-t from-brand-400 to-brand-200"
                      style={{ height: `${entry.moodScore * 10}%` }}
                      title={`${entry.moodScore}/10`}
                    />
                  </div>
                  <span className="text-[10px] text-slate-500">
                    {new Date(entry.date).toLocaleDateString("en-US", { weekday: "narrow", timeZone: "UTC" })}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="min-w-0 border-t border-slate-100 pt-4 lg:border-l lg:border-t-0 lg:pl-5 lg:pt-0">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Recent entries</h2>
            {entries.length > 5 && <span className="text-xs text-slate-500">Latest 5</span>}
          </div>
          {entries.length === 0 ? (
            <p className="text-sm text-slate-500">No journal entries yet.</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {entries.slice(0, 5).map((entry) => (
                <li key={entry.id} className="py-2.5 first:pt-1 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <p className="text-sm font-semibold text-slate-900">{fmtDate(entry.date)} · {entry.moodScore}/10</p>
                    <div className="flex flex-wrap gap-1">
                      {entry.emotions.split(",").filter(Boolean).slice(0, 4).map((emotion) => (
                        <span key={emotion} className="pill bg-slate-100 text-slate-600">{emotion.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase())}</span>
                      ))}
                      {entry.emotions.split(",").filter(Boolean).length > 4 && (
                        <span className="text-xs text-slate-400">+{entry.emotions.split(",").filter(Boolean).length - 4}</span>
                      )}
                    </div>
                  </div>
                  {(entry.events || entry.reflection || entry.gratitude) && (
                    <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-sm text-slate-600">
                      {[entry.events, entry.reflection, entry.gratitude].filter(Boolean).join(" · ")}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  );
}
