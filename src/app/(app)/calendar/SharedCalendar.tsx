"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import EventModal, { type EventDraft } from "./EventModal";
import BibleReadingCard, { type BibleReading } from "../spiritual/BibleReadingCard";
import ImportantDatesManager from "./ImportantDatesManager";
import Icon, { type IconName } from "@/components/Icon";

type Person = { id: string; name: string; emoji: string; loginId?: string };
type Attendee = { user: Person };
type ApiEvent = {
  id: string;
  title: string;
  description: string | null;
  category: string;
  allDay: boolean;
  startAt: string;
  endAt: string | null;
  location: string | null;
  visibility: string;
  createdById: string;
  attendees: Attendee[];
  bibleReadingDay: BibleReading | null;
  importantDate?: { id: string; kind: string; year: number | null; occurrenceYear: number; visibility: string; notes: string | null; displayDetail: string };
};

type View = "day" | "week" | "month";

export const CATEGORY_META: Record<string, { icon: IconName; block: string; dot: string; label: string }> = {
  spiritual: { icon: "book", label: "Spiritual", block: "bg-amber-100 text-amber-800 ring-amber-200", dot: "bg-amber-500" },
  mental: { icon: "brain", label: "Mental", block: "bg-sky-100 text-sky-800 ring-sky-200", dot: "bg-sky-500" },
  fisik: { icon: "dumbbell", label: "Physical", block: "bg-emerald-100 text-emerald-800 ring-emerald-200", dot: "bg-emerald-500" },
  finansial: { icon: "wallet", label: "Financial", block: "bg-violet-100 text-violet-800 ring-violet-200", dot: "bg-violet-500" },
  lainnya: { icon: "sparkles", label: "Other", block: "bg-slate-100 text-slate-700 ring-slate-300", dot: "bg-slate-500" },
  birthday: { icon: "cake", label: "Birthday", block: "bg-rose-100 text-rose-800 ring-rose-200", dot: "bg-rose-500" },
  anniversary: { icon: "anniversary", label: "Anniversary", block: "bg-brand-100 text-brand-800 ring-brand-300", dot: "bg-brand-500" },
};
const CATEGORY_KEYS = Object.keys(CATEGORY_META);
const categoryKey = (value: string) => CATEGORY_META[value] ? value : "lainnya";
const categoryMeta = (value: string) => CATEGORY_META[categoryKey(value)];

const HOUR_H = 48;
const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

function startOfDay(d: Date) { const x = new Date(d); x.setHours(0,0,0,0); return x; }
function addDays(d: Date, n: number) { const x = new Date(d); x.setDate(x.getDate()+n); return x; }
function startOfWeek(d: Date) { const x = startOfDay(d); const off = (x.getDay()+6)%7; return addDays(x, -off); }
function sameDay(a: Date, b: Date) { return a.toDateString() === b.toDateString(); }
function minutes(d: Date) { return d.getHours()*60 + d.getMinutes(); }
function fmtTime(d: Date) { return `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`; }

export default function SharedCalendar({ people, songs, meId, currentUserLoginId, readOnly = false, canSeedStarterDates = false, initialDate, initialEventId }: { people: (Person & { loginId: string })[]; songs: { id: string; title: string; loginId?: string }[]; meId: string; currentUserLoginId: "ryan" | "lisa"; readOnly?: boolean; canSeedStarterDates?: boolean; initialDate?: string; initialEventId?: string }) {
  const [view, setView] = useState<View>("week");
  const [cursor, setCursor] = useState<Date>(() => startOfDay(initialDate ? new Date(`${initialDate}T12:00:00`) : new Date()));
  const [events, setEvents] = useState<ApiEvent[]>([]);
  const [draft, setDraft] = useState<EventDraft | null>(null);
  const [readingDialog, setReadingDialog] = useState<BibleReading | null>(null);
  const [importantDateDialog, setImportantDateDialog] = useState<(NonNullable<ApiEvent["importantDate"]> & { title: string }) | null>(null);
  const [importantDatesOpen, setImportantDatesOpen] = useState(false);
  const [visibleCategories, setVisibleCategories] = useState<Record<string, boolean>>(
    Object.fromEntries(CATEGORY_KEYS.map((key) => [key, true])),
  );
  const [sidebarVisible, setSidebarVisible] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const pendingEventId = useRef(initialEventId);
  const now = new Date();

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia("(max-width: 639.98px)").matches) setView("day");
    setSidebarVisible(window.matchMedia("(min-width: 1024px)").matches);
  }, []);

  const days = useMemo(() => {
    if (view === "day") return [cursor];
    if (view === "week") {
      const s = startOfWeek(cursor);
      return Array.from({ length: 7 }, (_, i) => addDays(s, i));
    }
    const first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    const gridStart = startOfWeek(first);
    return Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  }, [view, cursor]);

  const reload = useCallback(async () => {
    const from = startOfDay(days[0]);
    const to = addDays(startOfDay(days[days.length - 1]), 1);
    const res = await fetch(`/api/events?from=${from.toISOString()}&to=${to.toISOString()}`);
    if (res.ok) {
      const d = await res.json();
      setEvents(d.events ?? []);
    }
  }, [days]);
  const reloadEvents = useCallback(() => { void reload(); }, [reload]);

  useEffect(() => { reload(); }, [reload]);
  const starterSeedAttempted = useRef(false);
  useEffect(() => {
    if (!canSeedStarterDates || starterSeedAttempted.current) return;
    starterSeedAttempted.current = true;
    const marker = "rylis_calendar_seeded_v1";
    try { if (localStorage.getItem(marker) === "true") return; } catch {}

    void (async () => {
      const [datesResponse, eventsResponse] = await Promise.all([
        fetch("/api/important-dates", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ action: "add-starter-dates" }),
        }),
        fetch("/api/events/seed", { method: "POST" }),
      ]);
      if (datesResponse.ok && eventsResponse.ok) {
        try { localStorage.setItem(marker, "true"); } catch {}
        void reload();
      }
    })().catch(() => {});
  }, [canSeedStarterDates, reload]);
  useEffect(() => {
    if (!pendingEventId.current || events.length === 0) return;
    const match = events.find((event) => event.id === pendingEventId.current);
    if (!match) return;
    pendingEventId.current = undefined;
    openFromAgenda(match);
    // Open the event once the requested calendar range has loaded.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [events]);
  useEffect(() => {
    if ((view === "week" || view === "day") && gridRef.current) gridRef.current.scrollTop = 48 + 28 + 6.5 * HOUR_H;
  }, [view]);

  const title = useMemo(() => {
    if (view === "day") return `${DOW[(cursor.getDay()+6)%7]}, ${cursor.getDate()} ${MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}`;
    if (view === "week") return `${MONTHS[days[0].getMonth()]} ${days[0].getFullYear()}`;
    return `${MONTHS[cursor.getMonth()]} ${cursor.getFullYear()}`;
  }, [view, cursor, days]);
  const visibleEvents = useMemo(
    () => events.filter((event) => visibleCategories[categoryKey(event.category)]),
    [events, visibleCategories],
  );

  function navigate(dir: -1 | 1) {
    if (view === "day") setCursor((c) => addDays(c, dir));
    else if (view === "week") setCursor((c) => addDays(c, dir * 7));
    else setCursor((c) => new Date(c.getFullYear(), c.getMonth() + dir, 1));
  }

  function openNew(at: Date, allDay = false) {
    if (readOnly) return;
    setDraft({
      title: "",
      description: "",
      category: "lainnya",
      allDay,
      startAt: new Date(at).toISOString(),
      endAt: null,
      location: "",
      attendeeIds: [meId],
      visibility: "both",
    });
  }
  function openFromAgenda(ev: ApiEvent) {
    if (ev.bibleReadingDay) setReadingDialog(ev.bibleReadingDay);
    else if (ev.importantDate) setImportantDateDialog({ ...ev.importantDate, title: ev.title });
    else setDraft({ id: ev.id, title: ev.title, description: ev.description ?? "", category: categoryKey(ev.category), allDay: ev.allDay, startAt: ev.startAt, endAt: ev.endAt, location: ev.location ?? "", attendeeIds: ev.attendees.map((a) => a.user.id), visibility: ev.visibility ?? "both" });
  }
  function openEdit(ev: ApiEvent) {
    if (ev.bibleReadingDay) {
      setReadingDialog(ev.bibleReadingDay);
      return;
    }
    if (ev.importantDate) { setImportantDateDialog({ ...ev.importantDate, title: ev.title }); return; }
    if (readOnly) return;
    setDraft({
      id: ev.id,
      title: ev.title,
      description: ev.description ?? "",
      category: categoryKey(ev.category),
      allDay: ev.allDay,
      startAt: ev.startAt,
      endAt: ev.endAt,
      location: ev.location ?? "",
      attendeeIds: ev.attendees.map((a) => a.user.id),
      visibility: ev.visibility ?? "both",
    });
  }

  return (
    <div className="flex h-[calc(100dvh-14.5rem)] min-h-0 flex-col gap-2 sm:gap-3 md:h-full md:min-h-0">
      <div className="flex shrink-0 flex-col gap-1.5 sm:gap-2">
        <h1 className="text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{title}</h1>
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" onClick={() => setSidebarVisible((visible) => !visible)} aria-label={sidebarVisible ? "Hide activity list" : "Show activity list"} title={sidebarVisible ? "Hide activity list" : "Show activity list"} aria-pressed={sidebarVisible} className={`flex h-9 w-9 items-center justify-center rounded-lg border transition ${sidebarVisible ? "border-brand-200 bg-brand-50 text-brand-700" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="none"><rect x="2.5" y="3" width="15" height="14" rx="2" stroke="currentColor" strokeWidth="1.5"/><path d={sidebarVisible ? "M8 3v14M5 6h1M5 9h1M5 12h1" : "M6 3v14"} stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
          </button>
          <button type="button" onClick={() => setCursor(startOfDay(new Date()))} className="btn-ghost h-9 !px-3 !py-1.5 !text-xs">Today</button>
          <div className="flex h-9 overflow-hidden rounded-lg border border-slate-200 bg-white">
            <button aria-label="Previous period" title="Previous period" onClick={() => navigate(-1)} className="w-9 text-lg text-slate-600 transition hover:bg-slate-50">‹</button>
            <button aria-label="Next period" title="Next period" onClick={() => navigate(1)} className="w-9 border-l border-slate-200 text-lg text-slate-600 transition hover:bg-slate-50">›</button>
          </div>
          <div className="flex h-9 overflow-hidden rounded-lg border border-slate-200 bg-white text-xs font-medium">
            {(["day","week","month"] as View[]).map((v) => (
              <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={`px-3 capitalize transition ${view===v ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>
                {v === "day" ? "Day" : v === "week" ? "Week" : "Month"}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setFiltersOpen((open) => !open)} aria-expanded={filtersOpen} className="flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs text-slate-600 md:hidden"><span aria-hidden>☷</span>Filters</button>
          <button type="button" onClick={() => setImportantDatesOpen(true)} className="btn-ghost h-9 !px-3 !py-1.5 !text-xs">Important dates</button>
          <div className={`w-full flex-wrap items-center gap-1 md:flex md:w-auto ${filtersOpen ? "flex" : "hidden"}`}>
          {CATEGORY_KEYS.map((key) => {
            const meta = CATEGORY_META[key];
            const active = visibleCategories[key];
            return (
              <button key={key} type="button" aria-pressed={active}
                onClick={() => setVisibleCategories((v) => ({ ...v, [key]: !v[key] }))}
                className={`flex h-8 items-center gap-1 rounded-full border px-2.5 text-xs transition ${active ? `${meta.block} ring-1 ring-inset` : "border-slate-200 bg-white text-slate-400 opacity-70"}`}>
                <Icon name={meta.icon} size={15} /><span>{meta.label}</span>
              </button>
            );
          })}
          </div>
          {!readOnly && <button onClick={() => openNew(new Date(new Date().setMinutes(0,0,0)))} className="btn-primary ml-auto flex h-9 items-center gap-1.5 !px-3 !py-1.5 !text-xs"><span className="text-base leading-none">＋</span><span>Activity</span></button>}
        </div>
      </div>

      <ImportantDatesManager open={importantDatesOpen} canManage={!readOnly} canSeed={canSeedStarterDates} onClose={() => setImportantDatesOpen(false)} onChanged={reloadEvents} />
      {importantDateDialog && <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/30 p-4" onClick={() => setImportantDateDialog(null)}>
        <section className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl" onClick={(event) => event.stopPropagation()}>
          <div className="flex items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-wide text-brand-700">{importantDateDialog.kind}</p><h2 className="mt-1 text-lg font-semibold text-slate-900">{importantDateDialog.title}</h2></div><button onClick={() => setImportantDateDialog(null)} aria-label="Close" className="text-slate-400">✕</button></div>
          {importantDateDialog.displayDetail && <p className="mt-2 text-sm text-slate-600">{importantDateDialog.displayDetail}</p>}
          {importantDateDialog.notes && <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">{importantDateDialog.notes}</p>}
          <p className="mt-3 text-xs text-slate-500">Visible to {importantDateDialog.visibility === "both" ? "Ryan & Lisa" : importantDateDialog.visibility === "ryan" ? "Ryan only" : "Lisa only"}.</p>
          <div className="mt-4 flex justify-end"><button onClick={() => { setImportantDateDialog(null); setImportantDatesOpen(true); }} className="btn-ghost">Manage important dates</button></div>
        </section>
      </div>}

      <div className="flex min-h-0 flex-1 flex-col gap-3 lg:flex-row">
          {sidebarVisible && <aside className="flex max-h-52 w-full shrink-0 gap-3 overflow-hidden lg:h-full lg:max-h-none lg:w-56 lg:flex-col">
            <MiniMonth cursor={cursor} events={visibleEvents} now={now} onPick={(d) => setCursor(startOfDay(d))} />
            <ActivityList events={visibleEvents} onOpen={openFromAgenda} />
          </aside>}
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            {view === "month" ? <MonthGrid days={days} cursorMonth={cursor.getMonth()} events={visibleEvents} now={now}
              onAdd={(d) => openNew(new Date(d.getFullYear(), d.getMonth(), d.getDate(), 9, 0), false)} onOpen={openEdit} /> :
            <TimeGrid gridRef={gridRef} days={days} events={visibleEvents} now={now}
              onAddSlot={(d, h) => openNew(new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, 0))}
              onAddAllDay={(d) => openNew(startOfDay(d), true)}
              onOpen={openEdit} />}
          </div>
      </div>

      {draft && !readOnly && (
        <EventModal
          draft={draft}
          people={people}
          onClose={() => setDraft(null)}
          onSaved={() => { setDraft(null); reload(); }}
        />
      )}
      {readingDialog && (
        <div className="fixed inset-0 z-50 bg-black/35" onClick={() => setReadingDialog(null)}>
          <aside className="absolute inset-y-0 right-0 w-full max-w-xl overflow-y-auto border-l border-slate-200 bg-white p-4 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">🙏 Bible reading</h2>
              <button type="button" onClick={() => setReadingDialog(null)} className="text-slate-400 hover:text-slate-600" aria-label="Close">✕</button>
            </div>
            <BibleReadingCard reading={readingDialog} currentUserId={meId} currentUserLoginId={currentUserLoginId} family={people.map((person) => ({ ...person, loginId: person.loginId === "lisa" ? "lisa" : "ryan" }))} songs={songs} readOnly={readOnly} />
          </aside>
        </div>
      )}
    </div>
  );
}

function ActivityList({ events, onOpen }: { events: ApiEvent[]; onOpen: (event: ApiEvent) => void }) {
  const sorted = [...events].sort((a, b) => new Date(a.startAt).getTime() - new Date(b.startAt).getTime());
  return (
    <div className="card flex min-h-0 flex-1 flex-col p-3">
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">Activities</p>
      {sorted.length === 0 ? <p className="text-xs text-slate-500">No activities in this view.</p> : <ul className="min-h-0 flex-1 space-y-1 overflow-y-auto">
        {sorted.map((event) => {
          const meta = categoryMeta(event.category);
          const when = new Date(event.startAt);
          return <li key={event.id}><button onClick={() => onOpen(event)} className="flex w-full items-start gap-2 rounded-lg px-1.5 py-2 text-left hover:bg-slate-50">
            <span className="mt-0.5"><Icon name={meta.icon} size={16} /></span><span className="min-w-0 flex-1"><span className="block truncate text-xs font-medium text-slate-800">{event.title}</span><span className="block text-[10px] text-slate-500">{when.toLocaleDateString("en-US", { month: "short", day: "numeric" })}{!event.allDay && ` · ${fmtTime(when)}`}</span></span>
          </button></li>;
        })}
      </ul>}
    </div>
  );
}

function TimeGrid({ gridRef, days, events, now, onAddSlot, onAddAllDay, onOpen }: {
  gridRef: React.RefObject<HTMLDivElement | null>;
  days: Date[]; events: ApiEvent[]; now: Date;
  onAddSlot: (d: Date, h: number) => void; onAddAllDay: (d: Date) => void; onOpen: (e: ApiEvent) => void;
}) {
  const allDay = (d: Date) => events.filter((e) => e.allDay && eventCoversDay(e, d));
  const timed = (d: Date) => events.filter((e) => !e.allDay && sameDay(new Date(e.startAt), d));
  const gridMinWidth = days.length === 1 ? 360 : 840;
  const gridColumns = `64px repeat(${days.length}, minmax(0, 1fr))`;

  return (
    <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
      <div ref={gridRef} className="min-h-0 flex-1 overflow-auto">
      <div className="min-h-full" style={{ minWidth: gridMinWidth }}>
      <div className="sticky top-0 z-20 grid h-12 border-b border-slate-200 bg-white" style={{ gridTemplateColumns: gridColumns }}>
        <div className="border-r border-slate-200" />
        {days.map((d) => {
          const today = sameDay(d, now);
          return (
            <div key={d.toISOString()} className="flex min-w-0 flex-col items-center justify-center border-r border-slate-200 px-2 text-center last:border-r-0">
              <div className="w-full text-center text-[10px] font-semibold uppercase tracking-wide text-slate-500">{DOW[(d.getDay()+6)%7]}</div>
              <div className={`mx-auto mt-0.5 flex h-6 w-6 items-center justify-center rounded-full text-sm font-semibold ${today ? "bg-brand-600 text-white" : "text-slate-700"}`}>
                {d.getDate()}
              </div>
            </div>
          );
        })}
      </div>

      <div className="sticky top-12 z-10 grid min-h-7 border-b border-slate-200 bg-slate-50/95 backdrop-blur" style={{ gridTemplateColumns: gridColumns }}>
        <div className="flex items-center justify-center border-r border-slate-200 py-1 text-[9px] font-medium uppercase tracking-wide text-slate-500">All day</div>
        {days.map((d) => (
          <div key={d.toISOString()} onClick={() => onAddAllDay(d)} className="min-h-7 cursor-pointer space-y-0.5 border-r border-slate-200 p-1 last:border-r-0 hover:bg-slate-50">
            {allDay(d).map((e) => {
              const m = categoryMeta(e.category);
              return (
                <button key={e.id} onClick={(ev) => { ev.stopPropagation(); onOpen(e); }} className={`block w-full truncate rounded px-1.5 py-0.5 text-left text-[11px] ring-1 ring-inset ${m.block}`}>
                  <Icon name={m.icon} size={13} className="inline" /> {e.title}
                </button>
              );
            })}
          </div>
        ))}
      </div>

        <div className="relative grid" style={{ gridTemplateColumns: gridColumns }}>
          <div className="border-r border-slate-200">
            {Array.from({ length: 24 }, (_, h) => (
              <div key={h} style={{ height: HOUR_H }} className="relative border-b border-slate-100">
                <span className="absolute -top-2 right-1 text-[10px] text-slate-400">
                  {h === 0 ? "" : `${String(h).padStart(2,"0")}:00`}
                </span>
              </div>
            ))}
          </div>
          {days.map((d) => {
            const today = sameDay(d, now);
            return (
              <div key={d.toISOString()} className="relative border-r border-slate-200 last:border-r-0">
                {Array.from({ length: 24 }, (_, h) => (
                  <div key={h} style={{ height: HOUR_H }} onClick={() => onAddSlot(d, h)} className="border-b border-slate-100 hover:bg-brand-50/40" />
                ))}
                {today && (
                  <div className="pointer-events-none absolute left-0 right-0 z-10 border-t-2 border-rose-500" style={{ top: (minutes(now)/60)*HOUR_H }}>
                    <span className="absolute -left-0 -top-1 h-2 w-2 rounded-full bg-rose-500" />
                  </div>
                )}
                {timed(d).map((e) => {
                  const s = new Date(e.startAt);
                  const en = e.endAt ? new Date(e.endAt) : new Date(s.getTime()+3600000);
                  const top = (minutes(s)/60)*HOUR_H;
                  const height = Math.max(18, ((en.getTime()-s.getTime())/3600000)*HOUR_H - 2);
                  const m = categoryMeta(e.category);
                  return (
                    <button key={e.id} onClick={() => onOpen(e)} style={{ top, height }}
                      className={`absolute left-0.5 right-0.5 z-[5] overflow-hidden rounded-md px-1.5 py-0.5 text-left text-[11px] leading-tight ring-1 ring-inset ${m.block}`}>
                      <span className="block truncate font-medium"><Icon name={m.icon} size={13} className="mr-1 inline" />{e.title}</span>
                      <span className="block truncate opacity-80">
                        {fmtTime(s)}{e.location ? ` · ${e.location}` : ""}
                      </span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
      </div>
    </div>
  );
}

function MonthGrid({ days, cursorMonth, events, now, onAdd, onOpen }: {
  days: Date[]; cursorMonth: number; events: ApiEvent[]; now: Date;
  onAdd: (d: Date) => void; onOpen: (e: ApiEvent) => void;
}) {
  return (
    <div className="card flex min-h-0 flex-1 flex-col overflow-hidden">
      <div className="grid grid-cols-7 border-b border-slate-200 text-xs">
        {DOW.map((d) => (
          <div key={d} className="border-r border-slate-200 bg-slate-50 px-2 py-1 font-medium uppercase tracking-wide text-slate-500 last:border-r-0">{d}</div>
        ))}
      </div>
      <div className="grid min-h-0 flex-1 grid-cols-7 grid-rows-6">
        {days.map((d) => {
          const inMonth = d.getMonth() === cursorMonth;
          const today = sameDay(d, now);
          const dayEvents = events.filter((e) => eventCoversDay(e, d));
          return (
            <div key={d.toISOString()} onClick={() => onAdd(d)}
              className={`group min-h-0 cursor-pointer border-b border-r border-slate-200 p-1 last:border-r-0 hover:bg-slate-50 ${inMonth ? "" : "opacity-40"}`}>
              <div className="mb-1 flex items-center gap-1 text-[11px]">
                <span className={today ? "rounded-full bg-brand-600 px-1.5 text-white font-bold" : "text-slate-500"}>{d.getDate()}</span>
                <span className="ml-auto opacity-0 transition group-hover:opacity-100 text-brand-500">+</span>
              </div>
              <div className="space-y-0.5">
                {dayEvents.slice(0,3).map((e) => {
                  const m = categoryMeta(e.category);
                  return (
                    <button key={e.id} onClick={(ev) => { ev.stopPropagation(); onOpen(e); }}
                      className="flex w-full items-center gap-1 truncate rounded px-1 py-0.5 text-left text-[11px] hover:bg-white">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${m.dot}`} />
                      <span className="truncate text-slate-700">
                        {!e.allDay && <span className="tabular-nums text-slate-500">{fmtTime(new Date(e.startAt))} </span>}
                        {e.title}
                      </span>
                    </button>
                  );
                })}
                {dayEvents.length > 3 && <span className="px-1 text-[10px] text-slate-400">+{dayEvents.length - 3} lagi</span>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function MiniMonth({ cursor, events, now, onPick }: { cursor: Date; events: ApiEvent[]; now: Date; onPick: (d: Date) => void }) {
  const [displayMonth, setDisplayMonth] = useState<Date>(() => new Date(cursor.getFullYear(), cursor.getMonth(), 1));
  useEffect(() => {
    if (displayMonth.getFullYear() !== cursor.getFullYear() || displayMonth.getMonth() !== cursor.getMonth()) {
      setDisplayMonth(new Date(cursor.getFullYear(), cursor.getMonth(), 1));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor]);

  const gridStart = startOfWeek(displayMonth);
  const days = Array.from({ length: 42 }, (_, i) => addDays(gridStart, i));
  const monthLabel = `${MONTHS[displayMonth.getMonth()]} ${displayMonth.getFullYear()}`;

  const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  const eventDays = useMemo(() => {
    const s = new Set<string>();
    for (const e of events) {
      const st = startOfDay(new Date(e.startAt));
      const en = e.endAt ? startOfDay(new Date(e.endAt)) : st;
      const span = Math.min(7, Math.floor((en.getTime()-st.getTime())/86400000)+1);
      for (let i = 0; i < span; i++) s.add(dayKey(addDays(st, i)));
    }
    return s;
  }, [events]);

  return (
    <div className="card p-3">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="truncate text-sm font-semibold text-slate-800">{monthLabel}</p>
        <div className="flex shrink-0 items-center gap-0.5 text-slate-500">
          <button onClick={() => setDisplayMonth(new Date(displayMonth.getFullYear(), displayMonth.getMonth()-1, 1))} className="rounded px-1.5 py-0.5 text-xs hover:bg-slate-100">‹</button>
          <button onClick={() => setDisplayMonth(new Date(now.getFullYear(), now.getMonth(), 1))} className="rounded px-1.5 py-0.5 text-[10px] uppercase hover:bg-slate-100">·</button>
          <button onClick={() => setDisplayMonth(new Date(displayMonth.getFullYear(), displayMonth.getMonth()+1, 1))} className="rounded px-1.5 py-0.5 text-xs hover:bg-slate-100">›</button>
        </div>
      </div>
      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[9px] font-medium uppercase tracking-wide text-slate-400">
        {DOW.map((d) => <span key={d}>{d.slice(0,1)}</span>)}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const inMonth = d.getMonth() === displayMonth.getMonth();
          const today = sameDay(d, now);
          const selected = sameDay(d, cursor);
          const hasEvent = eventDays.has(dayKey(d));
          return (
            <button key={d.toISOString()} onClick={() => onPick(d)}
              className={`relative flex h-6 w-6 items-center justify-center rounded-full text-[11px] transition ${
                today ? "bg-brand-600 text-white" :
                selected ? "ring-1 ring-inset ring-brand-500/60 text-slate-800" :
                inMonth ? "text-slate-700 hover:bg-slate-100" : "text-slate-400 hover:bg-slate-50"
              }`}>
              {d.getDate()}
              {hasEvent && !today && <span className="absolute bottom-0.5 h-1 w-1 rounded-full bg-brand-500" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function eventCoversDay(e: ApiEvent, d: Date) {
  const s = startOfDay(new Date(e.startAt));
  const en = e.endAt ? startOfDay(new Date(e.endAt)) : s;
  const day = startOfDay(d);
  return day >= s && day <= en;
}
