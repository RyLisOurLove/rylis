"use client";

import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import BibleReadingCard, { type BibleReading } from "./BibleReadingCard";

type FamilyPerson = { id: string; name: string; emoji: string; loginId: "ryan" | "lisa" };
type WorshipSong = { id: string; title: string };

function dateLabel(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { timeZone: "Asia/Jakarta", month: "short", day: "numeric" });
}
function dateKey(iso: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(iso));
  return `${parts.find((part) => part.type === "year")?.value}-${parts.find((part) => part.type === "month")?.value}-${parts.find((part) => part.type === "day")?.value}`;
}
export default function BibleReadingPlan({ readings, currentUserId, currentUserLoginId, todayKey, initialReadingId, family, songs }: {
  readings: BibleReading[];
  currentUserId: string;
  currentUserLoginId: "ryan" | "lisa";
  todayKey: string;
  initialReadingId: string | null;
  family: FamilyPerson[];
  songs: WorshipSong[];
}) {
  const firstIndex = Math.max(0, readings.findIndex((reading) => reading.id === initialReadingId));
  const [selectedIndex, setSelectedIndex] = useState(firstIndex);
  const [doneOverrides, setDoneOverrides] = useState<Record<string, boolean>>({});
  const selected = readings[selectedIndex];
  const tabListRef = useRef<HTMLDivElement>(null);
  const todayMarkerRef = useRef<HTMLDivElement>(null);

  const todayStart = new Date(`${todayKey}T00:00:00+07:00`).toISOString();
  const past = useMemo(() => readings.filter((reading) => new Date(reading.date).getTime() < new Date(todayStart).getTime()), [readings, todayStart]);
  const isDone = (reading: BibleReading) => doneOverrides[reading.id] ?? !!reading.progress.find((item) => item.user.id === currentUserId)?.doneAt;
  const missed = past.filter((reading) => !isDone(reading));
  useEffect(() => {
    const active = tabListRef.current?.querySelector<HTMLElement>(`[data-reading-index="${selectedIndex}"]`);
    active?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [selectedIndex]);
  useEffect(() => {
    if (!readings.some((reading) => dateKey(reading.date) === todayKey)) {
      todayMarkerRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
    }
  }, [readings, todayKey]);

  function resumeMissed() {
    if (!missed.length) return;
    const index = readings.findIndex((reading) => reading.id === missed[0].id);
    if (index >= 0) setSelectedIndex(index);
  }

  if (!readings.length) return <p className="rounded-lg bg-white p-3 text-sm text-slate-600">No readings are available yet.</p>;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-slate-900">📖 Bible reading plan</h2>
        {missed.length > 0 && <button type="button" onClick={resumeMissed} className="rounded-full border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100">Resume · {missed.length} to catch up</button>}
      </div>

      <div ref={tabListRef} className="-mx-1 flex snap-x gap-1.5 overflow-x-auto px-1 pb-1" aria-label="Reading days">
        {readings.map((reading, index) => {
          const readingKey = dateKey(reading.date);
          const today = readingKey === todayKey;
          const done = isDone(reading);
          const active = index === selectedIndex;
          const todayMarker = !today && readingKey > todayKey && !readings.some((item) => dateKey(item.date) === todayKey) && !readings.slice(0, index).some((item) => dateKey(item.date) > todayKey);
          return <Fragment key={reading.id}>
          {todayMarker && <div ref={todayMarkerRef} className="flex min-w-[5rem] snap-start flex-col items-start justify-center rounded-xl border border-dashed border-brand-400 bg-brand-50 px-2.5 py-1.5 text-left text-brand-800" aria-label={`Today, ${dateLabel(new Date(`${todayKey}T12:00:00+07:00`).toISOString())}, no reading scheduled`}><span className="text-[10px] font-semibold leading-tight">Today</span><span className="text-sm font-semibold leading-tight">{dateLabel(new Date(`${todayKey}T12:00:00+07:00`).toISOString())}</span><span className="text-[9px] leading-tight">Rest day</span></div>}
          <button data-reading-index={index} type="button" onClick={() => setSelectedIndex(index)} aria-current={active ? "date" : undefined}
            className={`relative flex min-w-[4.4rem] snap-start flex-col items-start rounded-xl border px-2.5 py-1.5 text-left transition ${active ? "border-brand-500 bg-brand-600 text-white shadow-sm" : done ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
            <span className="text-[10px] leading-tight opacity-75">{today ? "Today · " : ""}Day {reading.dayNumber}</span>
            <span className="text-sm font-semibold leading-tight">{dateLabel(reading.date)}</span>
            {done && <span className="absolute right-1.5 top-1.5 text-[10px]">✓</span>}
          </button></Fragment>;
        })}
      </div>

      {selected && <BibleReadingCard key={selected.id} reading={selected} currentUserId={currentUserId} currentUserLoginId={currentUserLoginId} family={family} songs={songs} onCompletionChange={(done) => setDoneOverrides((current) => ({ ...current, [selected.id]: done }))} />}
    </div>
  );
}
