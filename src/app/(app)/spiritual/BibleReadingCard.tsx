"use client";

import { useState } from "react";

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
  worshipSong: { id: string; title: string } | null;
};
type CompletionSummary = { user: Person; doneAt: string };
type WorshipSong = { id: string; title: string };

export type BibleReading = {
  id: string;
  date: string;
  dayNumber: number;
  passage: string;
  verseReference: string;
  verseText: string;
  progress: ReadingProgress[];
  completionSummary?: CompletionSummary[];
};

const REFLECTIONS = [
  { id: "notes", label: "Notes", emoji: "✍️" },
  { id: "prayer", label: "Prayer", emoji: "🙏" },
  { id: "action", label: "Action to do", emoji: "✓" },
  { id: "worship", label: "Worship", emoji: "🎵" },
] as const;
type ReflectionId = typeof REFLECTIONS[number]["id"];
const KEYS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

function dateLabel(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", { timeZone: "Asia/Jakarta", weekday: "long", day: "numeric", month: "long" });
}
function markedAtLabel(iso: string) {
  return new Date(iso).toLocaleString("en-US", { timeZone: "Asia/Jakarta", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

export default function BibleReadingCard({ reading, currentUserId, currentUserLoginId, family, songs: initialSongs, onCompletionChange }: {
  reading: BibleReading;
  currentUserId: string;
  currentUserLoginId: "ryan" | "lisa";
  family: FamilyPerson[];
  songs: WorshipSong[];
  onCompletionChange?: (done: boolean) => void;
}) {
  const mine = reading.progress.find((progress) => progress.user.id === currentUserId);
  const [notes, setNotes] = useState(mine?.notes || mine?.reflection || "");
  const [prayer, setPrayer] = useState(mine?.prayer ?? "");
  const [actionToDo, setActionToDo] = useState(mine?.actionToDo ?? "");
  const [isPrivate, setIsPrivate] = useState(mine ? mine.isPrivate ?? true : false);
  const [songs, setSongs] = useState(initialSongs);
  const [worshipSongId, setWorshipSongId] = useState(mine?.worshipSongId ?? "");
  const [worshipKey, setWorshipKey] = useState(mine?.worshipKey ?? "D");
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
  const selectedSong = songs.find((song) => song.id === worshipSongId);
  const publicReflections = reading.progress.filter((progress) => progress.user.id !== currentUserId && !progress.isPrivate);

  async function saveReflection() {
    setBusy(true);
    setSaved(false);
    setError("");
    try {
      const response = await fetch(`/api/bible-readings/${reading.id}/progress`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ notes, prayer, actionToDo, isPrivate, worshipSongId: worshipSongId || null, worshipKey: worshipSongId ? worshipKey : null }),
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

  async function addSong() {
    const title = window.prompt("Song title");
    if (!title?.trim()) return;
    const response = await fetch("/api/worship-songs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title }) });
    if (!response.ok) { setError("Could not add this song."); return; }
    const result = await response.json();
    setSongs((current) => [...current.filter((song) => song.id !== result.song.id), result.song].sort((a, b) => a.title.localeCompare(b.title)));
    setWorshipSongId(result.song.id);
    setActivePanel("worship");
  }

  async function renameSong() {
    if (!selectedSong) return;
    const title = window.prompt("Rename song", selectedSong.title);
    if (!title?.trim() || title.trim() === selectedSong.title) return;
    const response = await fetch(`/api/worship-songs/${selectedSong.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ title }) });
    if (!response.ok) { setError("Could not rename this song. The title may already exist."); return; }
    const result = await response.json();
    setSongs((current) => current.map((song) => song.id === result.song.id ? result.song : song).sort((a, b) => a.title.localeCompare(b.title)));
  }

  return (
    <article className="space-y-3 p-1">
      <div className="flex items-start gap-3">
        <button type="button" aria-label={checked ? "Change or remove reading completion" : "Mark reading complete"} aria-pressed={checked} onClick={() => setCompletionOpen((open) => !open)}
          className={`mt-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs ${checked ? "border-emerald-600 bg-emerald-600 text-white" : "border-amber-500 bg-white text-amber-700"}`}>{checked ? "✓" : ""}</button>
        <div className="min-w-0 flex-1 text-left">
          <p className="text-[10px] text-slate-500">Day {reading.dayNumber} · {dateLabel(reading.date)}</p>
          <h3 className="text-base font-semibold text-slate-900">{reading.passage}</h3>
          <button type="button" onClick={() => setActivePanel((panel) => panel === "notes" ? null : "notes")} className="mt-1 flex w-full flex-wrap items-baseline gap-x-2 border-t border-slate-100 pt-2 text-left">
            <span className="shrink-0 text-[10px] font-semibold uppercase tracking-wide text-amber-800">Verse to reflect on · {reading.verseReference}</span>
            <span className="line-clamp-1 text-xs text-slate-600">“{reading.verseText}”</span>
          </button>
          {completionSummary.length > 0 && <p className="mt-1 text-[11px] text-emerald-700">{completionSummary.map((entry) => `${entry.user.emoji} ${entry.user.name} · ${markedAtLabel(entry.doneAt)}`).join("  ·  ")}</p>}
        </div>
      </div>

      {completionOpen && <section className="ml-9 space-y-2 rounded-lg bg-slate-50 p-2.5">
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

      <div className="flex flex-wrap gap-1.5 border-t border-slate-100 pt-2">
        {REFLECTIONS.map((item) => <button key={item.id} type="button" aria-expanded={activePanel === item.id} onClick={() => setActivePanel((panel) => panel === item.id ? null : item.id)}
          className={`rounded-full border px-2.5 py-1 text-xs transition ${activePanel === item.id ? "border-brand-300 bg-brand-50 text-brand-800" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>{item.emoji} {item.label}</button>)}
      </div>

      {activePanel && <section className="ml-9 space-y-2">
        {activePanel === "notes" && <textarea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} className="input" placeholder="Notes or questions (optional)" />}
        {activePanel === "prayer" && <textarea value={prayer} onChange={(event) => setPrayer(event.target.value)} rows={3} className="input" placeholder="Prayer (optional)" />}
        {activePanel === "action" && <textarea value={actionToDo} onChange={(event) => setActionToDo(event.target.value)} rows={2} className="input" placeholder="One action to carry into today (optional)" />}
        {activePanel === "worship" && <div className="flex flex-wrap items-center gap-2">
          <select aria-label="Worship song" className="input min-w-48 flex-1" value={worshipSongId} onChange={(event) => setWorshipSongId(event.target.value)}>
            <option value="">Choose a song</option>{songs.map((song) => <option key={song.id} value={song.id}>{song.title}</option>)}
          </select>
          <select aria-label="Song key" className="input !w-20" value={worshipKey} onChange={(event) => setWorshipKey(event.target.value)}>{KEYS.map((key) => <option key={key} value={key}>{key}</option>)}</select>
          <button type="button" onClick={() => void addSong()} className="btn-ghost !px-2.5 !py-2 !text-xs">＋ Song</button>
          {selectedSong && <button type="button" onClick={() => void renameSong()} className="btn-ghost !px-2.5 !py-2 !text-xs">Rename</button>}
        </div>}
        <label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={isPrivate} onChange={(event) => setIsPrivate(event.target.checked)} /> Private · only me</label>
      </section>}

      {publicReflections.length > 0 && <div className="ml-9 border-t border-slate-100 pt-2">
        {publicReflections.map((progress) => <div key={progress.user.id} className="text-xs text-slate-600">
          <span className="font-medium text-slate-800">{progress.user.emoji} {progress.user.name}</span>
          {[progress.notes || progress.reflection, progress.prayer, progress.actionToDo].filter(Boolean).map((text, index) => <p key={index} className="mt-0.5 whitespace-pre-wrap">{text}</p>)}
          {progress.worshipSong && <p className="mt-0.5">🎵 {progress.worshipSong.title}{progress.worshipKey ? ` · ${progress.worshipKey}` : ""}</p>}
        </div>)}
      </div>}

      {activePanel && <div className="ml-9 flex flex-wrap items-center justify-between gap-2">
        <p role="status" className="text-xs text-slate-500">{error || (saved ? "Saved" : busy ? "Saving…" : "")}</p>
        <button type="button" onClick={() => void saveReflection()} disabled={busy} className="btn-primary !py-1.5 !text-xs">Save reflection</button>
      </div>}
    </article>
  );
}
