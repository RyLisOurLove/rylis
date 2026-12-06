"use client";

import { useState } from "react";
import WorshipPicker, { type WorshipSelection, type WorshipSong } from "./WorshipPicker";
import ReflectionActions, { type ReflectionField } from "./ReflectionActions";

type Person = { id: string; name: string; emoji: string };
type FamilyPerson = Person & { loginId: string };
type ReadingProgress = {
  user: Person;
  doneAt: string | null;
  notes: string;
  reflection: string;
  prayer: string;
  actionToDo: string;
  isPrivate: boolean | null;
  worshipSongId: string | null;
  worshipKey: string | null;
};
type CompletionSummary = { user: Person; doneAt: string };
type ReadingWorshipEntry = { id: string; songId: string; key: string; song: WorshipSong; userId: string; user: Person };

export type BibleReading = {
  id: string;
  date: string;
  dayNumber: number;
  passage: string;
  verseReference: string;
  verseText: string;
  progress: ReadingProgress[];
  worshipEntries?: ReadingWorshipEntry[];
  completionSummary?: CompletionSummary[];
};

type ReflectionId = ReflectionField;
function dateLabel(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { timeZone: "Asia/Jakarta", weekday: "long", day: "numeric", month: "long" });
}
function markedAtLabel(iso: string) {
  return new Date(iso).toLocaleString("en-US", { timeZone: "Asia/Jakarta", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function BibleReadingCard({ reading, currentUserId, currentUserLoginId, family, songs: initialSongs, onCompletionChange, readOnly = false }: {
  reading: BibleReading;
  currentUserId: string;
  currentUserLoginId: "ryan" | "lisa";
  family: FamilyPerson[];
  songs: WorshipSong[];
  onCompletionChange?: (done: boolean) => void;
  readOnly?: boolean;
}) {
  const mine = reading.progress.find((progress) => progress.user.id === currentUserId);
  const [notes, setNotes] = useState(mine?.notes || mine?.reflection || "");
  const [prayer, setPrayer] = useState(mine?.prayer ?? "");
  const [actionToDo, setActionToDo] = useState(mine?.actionToDo ?? "");
  const [isPrivate, setIsPrivate] = useState(mine ? mine.isPrivate ?? true : false);
  const [worshipEntries, setWorshipEntries] = useState<WorshipSelection[]>(() => {
    const entries = reading.worshipEntries?.filter((entry) => entry.userId === currentUserId).map(({ songId, key }) => ({ songId, key })) ?? [];
    return entries.length ? entries : mine?.worshipSongId ? [{ songId: mine.worshipSongId, key: mine.worshipKey ?? "D" }] : [];
  });
  const [activePanel, setActivePanel] = useState<ReflectionId | null>(null);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [completionSummary, setCompletionSummary] = useState(reading.completionSummary ?? []);
  const [completionOpen, setCompletionOpen] = useState(false);
  const existingTargets = completionSummary.map((entry) => entry.user.id);
  const [completionMode, setCompletionMode] = useState<"ryan" | "lisa" | "both" | "remove">(() => {
    if (family.length === 2 && family.every((person) => existingTargets.includes(person.id))) return "both";
    const existing = family.find((person) => existingTargets.includes(person.id));
    return existing?.loginId === "lisa" ? "lisa" : existing?.loginId === "ryan" ? "ryan" : currentUserLoginId;
  });
  const checked = completionSummary.length > 0;
  const publicReflections = reading.progress.filter((progress) => progress.user.id !== currentUserId && !progress.isPrivate);
  const sharedWorshipEntries = reading.worshipEntries?.filter((entry) => entry.userId !== currentUserId) ?? [];

  async function saveReflection() {
    setBusy(true);
    setSaved(false);
    setError("");
    try {
      const response = await fetch(`/api/bible-readings/${reading.id}/progress`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          notes, prayer, actionToDo,
          ...(activePanel === "worship" ? {} : { isPrivate }),
          worshipEntries: worshipEntries.filter((entry) => entry.songId),
        }),
      });
      if (!response.ok) throw new Error("Could not save this reflection. Please try again.");
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2200);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not save this reflection.");
    } finally {
      setBusy(false);
    }
  }

  async function saveCompletion() {
    setBusy(true);
    setError("");
    const selectedIds = completionMode === "remove" ? [] : family.filter((person) => completionMode === "both" || person.loginId === completionMode).map((person) => person.id);
    try {
      const response = await fetch(`/api/bible-readings/${reading.id}/progress`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ completedFor: selectedIds }),
      });
      if (!response.ok) throw new Error("Could not update completion. Please try again.");
      const result = await response.json();
      setCompletionSummary(result.completionSummary ?? []);
      setCompletionOpen(false);
      onCompletionChange?.(selectedIds.includes(currentUserId));
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Could not update completion.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="space-y-3 p-1">
      <div className="flex items-start gap-3">
        {readOnly ? <span aria-label={checked ? "Completed" : "Not completed"} className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs ${checked ? "border-emerald-600 bg-emerald-600 text-white" : "border-slate-300 bg-white text-slate-400"}`}>{checked ? "✓" : ""}</span> : <button type="button" aria-label={checked ? "Change or remove reading completion" : "Mark reading complete"} aria-pressed={checked} onClick={() => setCompletionOpen((open) => !open)}
          className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs ${checked ? "border-emerald-600 bg-emerald-600 text-white" : "border-amber-500 bg-white text-amber-700"}`}>{checked ? "✓" : ""}</button>}
        <div className="min-w-0 flex-1 text-left">
          <p className="text-[10px] text-slate-500">Day {reading.dayNumber} · {dateLabel(reading.date)}</p>
          <h3 className="text-base font-semibold text-slate-900">{reading.passage}</h3>
          <button type="button" onClick={() => setActivePanel((panel) => panel === "insight" ? null : "insight")} className="mt-1 flex w-full flex-wrap items-baseline gap-x-2 border-t border-slate-100 pt-2 text-left">
            <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-amber-800">Verse to reflect on · {reading.verseReference}</span>
            <span className="line-clamp-1 text-xs text-slate-600">“{reading.verseText}”</span>
          </button>
          {completionSummary.length > 0 && <p className="mt-1 text-[11px] text-emerald-700">{completionSummary.map((entry) => `${entry.user.emoji} ${entry.user.name} · ${markedAtLabel(entry.doneAt)}`).join("  ·  ")}</p>}
        </div>
      </div>

      {!readOnly && completionOpen && <section className="ml-9 space-y-2 rounded-lg bg-slate-50 p-2.5">
        <fieldset>
          <legend className="mb-1.5 text-xs font-medium text-slate-700">Mark as read for</legend>
          <div className="flex flex-wrap gap-1.5">
            {([
              ["ryan", "Ryan only"], ["lisa", "Lisa only"], ["both", "Both"], ["remove", "Remove mark"],
            ] as const).map(([value, label]) => <label key={value} className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs ${completionMode === value ? "border-brand-400 bg-brand-50 text-brand-800" : "border-slate-200 bg-white text-slate-600"}`}>
              <input type="radio" name={`completion-${reading.id}`} value={value} checked={completionMode === value} onChange={() => setCompletionMode(value)} className="sr-only" />{label}
            </label>)}
          </div>
        </fieldset>
        <div className="flex items-center justify-between gap-2"><p className="text-[11px] text-slate-500">{error}</p><button type="button" onClick={() => void saveCompletion()} disabled={busy} className="btn-primary !px-3 !py-1.5 !text-xs">Save</button></div>
      </section>}

      {!readOnly && <ReflectionActions active={activePanel} onSelect={setActivePanel} onSave={() => void saveReflection()} busy={busy} saved={saved} />}

      {!readOnly && activePanel && <section className="ml-9 space-y-2">
        {activePanel === "insight" && <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} className="input" placeholder="What stood out to you? (optional)" />}
        {activePanel === "prayer" && <textarea value={prayer} onChange={(event) => setPrayer(event.target.value)} rows={3} className="input" placeholder="Prayer (optional)" />}
        {activePanel === "action" && <textarea value={actionToDo} onChange={(event) => setActionToDo(event.target.value)} rows={2} className="input" placeholder="One action to carry into today (optional)" />}
        {activePanel === "worship" && <WorshipPicker songs={initialSongs} value={worshipEntries} onChange={setWorshipEntries} />}
        {activePanel !== "worship" && <label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={isPrivate} onChange={(event) => setIsPrivate(event.target.checked)} /> Private · only me</label>}
      </section>}

      {readOnly && <section className="ml-9 space-y-2 border-t border-slate-100 pt-2">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">Read-only preview</p>
        {notes && <p className="whitespace-pre-wrap text-xs text-slate-700"><span className="font-medium">Insight · </span>{notes}</p>}
        {prayer && <p className="whitespace-pre-wrap text-xs text-slate-700"><span className="font-medium">Prayer · </span>{prayer}</p>}
        {actionToDo && <p className="whitespace-pre-wrap text-xs text-slate-700"><span className="font-medium">Action · </span>{actionToDo}</p>}
        {worshipEntries.filter((entry) => entry.songId).map((entry) => <p key={`${entry.songId}-${entry.key}`} className="text-xs text-slate-700">Worship · {initialSongs.find((song) => song.id === entry.songId)?.title} · {entry.key}</p>)}
      </section>}

      {publicReflections.length > 0 && <div className="ml-9 border-t border-slate-100 pt-2">
        {publicReflections.map((progress) => <div key={progress.user.id} className="text-xs text-slate-600">
          <span className="font-medium text-slate-800">{progress.user.emoji} {progress.user.name}</span>
          {[progress.notes || progress.reflection, progress.prayer, progress.actionToDo].filter(Boolean).map((text, index) => <p key={index} className="mt-0.5 whitespace-pre-wrap">{text}</p>)}
        </div>)}
      </div>}

      {sharedWorshipEntries.length > 0 && <div className="ml-9 space-y-0.5 text-xs text-slate-600">
        {sharedWorshipEntries.map((entry) => <p key={entry.id}>🎵 {entry.user.emoji} {entry.user.name} · {entry.song.title} · {entry.key}</p>)}
      </div>}

      {!readOnly && (error || saved) && <p role="status" className="ml-9 text-xs text-slate-500">{error || "Saved"}</p>}
    </article>
  );
}
