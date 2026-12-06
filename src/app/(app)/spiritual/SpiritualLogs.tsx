"use client";

import { useState } from "react";
import WorshipPicker, { type WorshipSelection, type WorshipSong } from "./WorshipPicker";
import ReflectionActions, { type ReflectionField } from "./ReflectionActions";

type Devotion = { id: string; date: string; passage: string; mood: string | null; insight: string; prayer: string | null; actionToDo: string; isPrivate: boolean; user: { name: string; emoji: string }; worshipEntries: { key: string; song: { title: string } }[] };
type FamilyAltar = { id: string; date: string; passage: string; topic: string; notes: string; insight: string; prayerFor: string | null; actionToDo: string; isPrivate: boolean; ledBy: { name: string; emoji: string }; worshipEntries: { key: string; song: { title: string } }[] };
type ServerAction = (formData: FormData) => Promise<void>;

const FIELDS = [
  { id: "insight", placeholder: "What stood out to you?" },
  { id: "prayer", placeholder: "Prayer (optional)" },
  { id: "action", placeholder: "One response to carry into today" },
  { id: "worship", placeholder: "" },
] as const;
type FieldId = ReflectionField;
const MOODS = [
  { emoji: "😞", label: "Very low" },
  { emoji: "😕", label: "Low" },
  { emoji: "😐", label: "Okay" },
  { emoji: "🙂", label: "Good" },
  { emoji: "🤩", label: "Excited" },
];

function dateLabel(date: string) {
  return new Date(date).toLocaleDateString("en-US", { timeZone: "Asia/Jakarta", month: "short", day: "numeric", year: "numeric" });
}

export default function SpiritualLogs({ todayKey, songs, devotions, altars, addDevotion, addAltar }: {
  todayKey: string;
  songs: WorshipSong[];
  devotions: Devotion[];
  altars: FamilyAltar[];
  addDevotion: ServerAction;
  addAltar: ServerAction;
}) {
  const [tab, setTab] = useState<"devotion" | "altar">("devotion");
  const [devotionField, setDevotionField] = useState<FieldId | null>(null);
  const [altarField, setAltarField] = useState<FieldId | null>(null);
  const [devotionValues, setDevotionValues] = useState({ insight: "", prayer: "", action: "" });
  const [altarValues, setAltarValues] = useState({ insight: "", prayer: "", action: "" });
  const [mood, setMood] = useState("");
  const [devotionPrivate, setDevotionPrivate] = useState(false);
  const [altarPrivate, setAltarPrivate] = useState(false);
  const [devotionWorship, setDevotionWorship] = useState<WorshipSelection[]>([]);
  const [altarWorship, setAltarWorship] = useState<WorshipSelection[]>([]);

  return <section className="card overflow-hidden">
    <div role="tablist" aria-label="Spiritual logs" className="flex border-b border-slate-200 bg-white/70 px-3 sm:px-5">
      <button type="button" role="tab" aria-selected={tab === "devotion"} onClick={() => setTab("devotion")} className={`border-b-2 px-3 py-3 text-sm font-medium ${tab === "devotion" ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}>Daily Devotion</button>
      <button type="button" role="tab" aria-selected={tab === "altar"} onClick={() => setTab("altar")} className={`border-b-2 px-3 py-3 text-sm font-medium ${tab === "altar" ? "border-brand-600 text-brand-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}>Family Altar</button>
    </div>

    {tab === "devotion" ? <div role="tabpanel" className="space-y-4 p-3 sm:p-5">
      <form action={addDevotion} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="label">Date<input type="date" name="date" defaultValue={todayKey} required className="input mt-1" /></label>
          <label className="label">Passage<input name="passage" required placeholder="Mazmur 23:1-6" className="input mt-1" /></label>
          <fieldset><legend className="label">Mood</legend><div className="flex items-center justify-between gap-1">
            {MOODS.map((item) => <label key={item.label} title={item.label} className={`flex min-w-0 flex-1 cursor-pointer flex-col items-center rounded-lg border px-1 py-1.5 text-center ${mood === item.label ? "border-brand-300 bg-brand-50" : "border-transparent hover:bg-slate-50"}`}>
              <input className="sr-only" type="radio" name="mood" value={item.label} checked={mood === item.label} onChange={() => setMood(item.label)} />
              <span className="text-lg leading-5">{item.emoji}</span><span className="mt-0.5 truncate text-[9px] text-slate-500">{item.label}</span>
            </label>)}
          </div></fieldset>
        </div>
        <input type="hidden" name="insight" value={devotionValues.insight} />
        <input type="hidden" name="prayer" value={devotionValues.prayer} />
        <input type="hidden" name="actionToDo" value={devotionValues.action} />
        <input type="hidden" name="worshipEntries" value={JSON.stringify(devotionWorship.filter((entry) => entry.songId))} />
        <input type="hidden" name="isPrivate" value={devotionPrivate ? "on" : ""} />
        <ReflectionActions active={devotionField} onSelect={setDevotionField} onSave={() => document.getElementById("devotion-submit")?.click()} saveLabel="Save devotion" />
        {devotionField && <div className="pt-1">
          {devotionField === "worship" ? <WorshipPicker songs={songs} value={devotionWorship} onChange={setDevotionWorship} /> : <textarea rows={devotionField === "action" ? 2 : 3} value={devotionValues[devotionField]} onChange={(event) => setDevotionValues((values) => ({ ...values, [devotionField]: event.target.value }))} className="input" placeholder={FIELDS.find((field) => field.id === devotionField)?.placeholder} />}
        </div>}
        {devotionField && devotionField !== "worship" && <label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={devotionPrivate} onChange={(event) => setDevotionPrivate(event.target.checked)} /> Private · only me</label>}
        <button id="devotion-submit" className="hidden">Save devotion</button>
      </form>
      <div className="border-t border-slate-100 pt-3">
        <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Recent daily devotions</h3>
        {devotions.length === 0 ? <p className="text-xs text-slate-500">No entries yet.</p> : <ul className="divide-y divide-slate-100">{devotions.map((entry) => <li key={entry.id} className="py-2 text-sm">
          <div className="flex items-center justify-between gap-2"><span className="font-medium text-slate-800">{entry.user.emoji} {entry.user.name} · {entry.passage}{entry.mood && <span className="ml-2 text-xs text-slate-500">{entry.mood}</span>}{entry.isPrivate && <span className="ml-1 text-xs text-slate-400">Private</span>}</span><span className="shrink-0 text-xs text-slate-500">{dateLabel(entry.date)}</span></div>
          {entry.insight && <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">{entry.insight}</p>}
          {entry.prayer && <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">🙏 {entry.prayer}</p>}
          {entry.actionToDo && <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">✓ {entry.actionToDo}</p>}
          {entry.worshipEntries.map((song, index) => <p key={index} className="mt-1 text-xs text-slate-600">🎵 {song.song.title} · {song.key}</p>)}
        </li>)}</ul>}
      </div>
    </div> : <div role="tabpanel" className="space-y-4 p-3 sm:p-5">
      <form action={addAltar} className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="label">Date<input type="date" name="date" defaultValue={todayKey} required className="input mt-1" /></label>
          <label className="label">Passage<input name="passage" required placeholder="Yohanes 15:1-8" className="input mt-1" /></label>
          <label className="label">Topic<input name="topic" required placeholder="Hidup berbuah" className="input mt-1" /></label>
        </div>
        <input type="hidden" name="insight" value={altarValues.insight} />
        <input type="hidden" name="prayerFor" value={altarValues.prayer} />
        <input type="hidden" name="actionToDo" value={altarValues.action} />
        <input type="hidden" name="worshipEntries" value={JSON.stringify(altarWorship.filter((entry) => entry.songId))} />
        <input type="hidden" name="isPrivate" value={altarPrivate ? "on" : ""} />
        <ReflectionActions active={altarField} onSelect={setAltarField} onSave={() => document.getElementById("altar-submit")?.click()} saveLabel="Save altar" />
        {altarField && <div className="pt-1">
          {altarField === "worship" ? <WorshipPicker songs={songs} value={altarWorship} onChange={setAltarWorship} /> : <textarea rows={altarField === "action" ? 2 : 3} value={altarValues[altarField]} onChange={(event) => setAltarValues((values) => ({ ...values, [altarField]: event.target.value }))} className="input" placeholder={FIELDS.find((field) => field.id === altarField)?.placeholder} />}
        </div>}
        {altarField && altarField !== "worship" && <label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={altarPrivate} onChange={(event) => setAltarPrivate(event.target.checked)} /> Private · only me</label>}
        <button id="altar-submit" className="hidden">Save family altar</button>
      </form>
      <div className="border-t border-slate-100 pt-3">
        <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">Recent family altars</h3>
        {altars.length === 0 ? <p className="text-xs text-slate-500">No entries yet.</p> : <ul className="divide-y divide-slate-100">{altars.map((entry) => <li key={entry.id} className="py-2 text-sm">
          <div className="flex items-center justify-between gap-2"><span className="font-medium text-slate-800">{entry.passage} · {entry.topic}</span><span className="shrink-0 text-xs text-slate-500">{dateLabel(entry.date)}</span></div>
          {(entry.insight || entry.notes) && <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">{entry.insight || entry.notes}</p>}
          {entry.prayerFor && <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">🙏 {entry.prayerFor}</p>}
          {entry.actionToDo && <p className="mt-1 whitespace-pre-wrap text-xs text-slate-600">✓ {entry.actionToDo}</p>}
          {entry.worshipEntries.map((song, index) => <p key={index} className="mt-1 text-xs text-slate-600">🎵 {song.song.title} · {song.key}</p>)}
          <p className="mt-1 text-[10px] text-slate-400">Led by {entry.ledBy.emoji} {entry.ledBy.name}</p>
        </li>)}</ul>}
      </div>
    </div>}
  </section>;
}
