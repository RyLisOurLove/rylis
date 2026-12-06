"use client";

import { useMemo, useState } from "react";
import BibleReadingCard, { type BibleReading } from "./BibleReadingCard";

function dateLabel(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { timeZone: "Asia/Jakarta", month: "short", day: "numeric" });
}
function dateKey(iso: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(iso));
  const part = (name: string) => parts.find((item) => item.type === name)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export default function BibleReadingPlan({ readings, currentUserId, todayKey, initialReadingId }: {
  readings: BibleReading[];
  currentUserId: string;
  todayKey: string;
  initialReadingId: string | null;
}) {
  const firstIndex = Math.max(0, readings.findIndex((reading) => reading.id === initialReadingId));
  const [selectedIndex, setSelectedIndex] = useState(firstIndex);
  const [doneOverrides, setDoneOverrides] = useState<Record<string, boolean>>({});
  const selected = readings[selectedIndex];

  const todayStart = new Date(`${todayKey}T00:00:00+07:00`).toISOString();
  const past = useMemo(() => readings.filter((reading) => new Date(reading.date).getTime() < new Date(todayStart).getTime()), [readings, todayStart]);
  const isDone = (reading: BibleReading) => doneOverrides[reading.id] ?? !!reading.progress.find((item) => item.user.id === currentUserId)?.doneAt;
  const missed = past.filter((reading) => !isDone(reading));
  const selectedIsPast = !!selected && new Date(selected.date).getTime() < new Date(todayStart).getTime();
  const windowStart = Math.max(0, Math.min(selectedIndex - 2, readings.length - 7));
  const dayWindow = readings.slice(windowStart, Math.min(readings.length, windowStart + 7));

  function resumeMissed() {
    if (!missed.length) return;
    const index = readings.findIndex((reading) => reading.id === missed[0].id);
    if (index >= 0) setSelectedIndex(index);
  }

  if (!readings.length) return <p className="rounded-lg bg-white p-3 text-sm text-slate-600">No readings are available yet.</p>;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-slate-900">📖 Bible reading plan</h2>
          <p className="text-xs text-slate-500">{readings.length} daily readings · one completion per day</p>
        </div>
        {missed.length > 0 && <button type="button" onClick={resumeMissed} className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100">Resume · {missed.length} to catch up</button>}
        {missed.length === 0 && <span className="rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">On track</span>}
      </div>

      <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1" aria-label="Reading days">
        {dayWindow.map((reading, offset) => {
          const index = windowStart + offset;
          const done = isDone(reading);
          const active = index === selectedIndex;
          return <button key={reading.id} type="button" onClick={() => setSelectedIndex(index)} aria-current={active ? "date" : undefined}
            className={`flex min-w-[4.25rem] flex-col items-center rounded-xl border px-2 py-1.5 text-xs transition ${active ? "border-brand-500 bg-brand-600 text-white shadow-sm" : done ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
            <span className="flex w-full items-center justify-between gap-1 text-[10px] opacity-80"><span>{dateLabel(reading.date)}</span><span>{done ? "✓" : ""}</span></span>
            <span className="font-semibold">Day {reading.dayNumber}</span>
          </button>;
        })}
      </div>

      {selected && <div className="flex items-center justify-between gap-2 text-xs">
        <button type="button" disabled={selectedIndex === 0} onClick={() => setSelectedIndex((index) => Math.max(0, index - 1))} className="rounded-md px-2 py-1 text-slate-600 hover:bg-white disabled:opacity-40">← Older</button>
        <span className="min-w-0 truncate text-slate-500">{selectedIsPast ? "Past reading" : dateKey(selected.date) === todayKey ? "Today’s reading" : "Up next"} · {dateLabel(selected.date)}</span>
        <button type="button" disabled={selectedIndex >= readings.length - 1} onClick={() => setSelectedIndex((index) => Math.min(readings.length - 1, index + 1))} className="rounded-md px-2 py-1 text-slate-600 hover:bg-white disabled:opacity-40">Newer →</button>
      </div>}

      {selected && <BibleReadingCard key={selected.id} reading={selected} currentUserId={currentUserId} onDoneChange={(done) => setDoneOverrides((current) => ({ ...current, [selected.id]: done }))} />}
      <p className="text-[11px] text-slate-500">Your notes and prayers stay private. Mark one daily reading complete when you finish its passage.</p>
    </div>
  );
}
