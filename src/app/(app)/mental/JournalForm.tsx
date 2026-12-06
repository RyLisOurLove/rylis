"use client";

import { useMemo, useState } from "react";

const EMOTION_GROUPS = [
  { name: "Happy", position: "left-1/2 top-[8%]", color: "bg-amber-100 text-amber-900 border-amber-200", emotions: ["Accepted", "Confident", "Content", "Curious", "Grateful", "Hopeful", "Joyful", "Loved", "Optimistic", "Peaceful", "Proud", "Thankful"] },
  { name: "Afraid", position: "left-[82%] top-[28%]", color: "bg-yellow-100 text-yellow-900 border-yellow-200", emotions: ["Anxious", "Exposed", "Helpless", "Insecure", "Nervous", "Overwhelmed", "Scared", "Stressed", "Worried"] },
  { name: "Angry", position: "left-[82%] top-[72%]", color: "bg-rose-100 text-rose-900 border-rose-200", emotions: ["Aggressive", "Annoyed", "Bitter", "Critical", "Frustrated", "Furious", "Irritated", "Jealous", "Resentful"] },
  { name: "Sad", position: "left-1/2 top-[92%]", color: "bg-sky-100 text-sky-900 border-sky-200", emotions: ["Abandoned", "Depressed", "Disappointed", "Grief", "Guilty", "Hurt", "Lonely", "Rejected", "Vulnerable"] },
  { name: "Disgusted", position: "left-[18%] top-[72%]", color: "bg-stone-200 text-stone-800 border-stone-300", emotions: ["Disapproving", "Embarrassed", "Judgmental", "Nauseated", "Repelled", "Uncomfortable"] },
  { name: "Surprised", position: "left-[18%] top-[28%]", color: "bg-violet-100 text-violet-900 border-violet-200", emotions: ["Amazed", "Confused", "Perplexed", "Shocked", "Startled"] },
] as const;

const JOURNAL_TABS = [
  { key: "events", label: "Things happened today", name: "events", placeholder: "What happened today?" },
  { key: "reflection", label: "Reflection / learnings", name: "reflection", placeholder: "What did you notice or learn?" },
  { key: "gratitude", label: "3 things to be grateful for", name: "gratitude", placeholder: "1. …   2. …   3. …" },
] as const;

type Props = {
  today: string;
  action: (formData: FormData) => Promise<void>;
};

function dateToDisplay(iso: string) {
  const [year, month, day] = iso.split("-");
  return `${day}/${month}/${year}`;
}

function formatDateInput(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function displayDateToIso(value: string) {
  const match = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value);
  if (!match) return "";
  const [, day, month, year] = match;
  const date = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  if (date.getUTCFullYear() !== Number(year) || date.getUTCMonth() !== Number(month) - 1 || date.getUTCDate() !== Number(day)) return "";
  return `${year}-${month}-${day}`;
}

export default function JournalForm({ today, action }: Props) {
  const [dateText, setDateText] = useState(() => dateToDisplay(today));
  const [activeGroup, setActiveGroup] = useState<string>("");
  const [selected, setSelected] = useState<string[]>([]);
  const [activeTab, setActiveTab] = useState<(typeof JOURNAL_TABS)[number]["key"]>("events");
  const dateIso = useMemo(() => displayDateToIso(dateText), [dateText]);
  const group = EMOTION_GROUPS.find((item) => item.name === activeGroup);

  function toggleEmotion(emotion: string) {
    setSelected((current) => current.includes(emotion) ? current.filter((item) => item !== emotion) : [...current, emotion]);
  }

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="date" value={dateIso} />
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="journal-date">Date</label>
          <input
            id="journal-date"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            placeholder="DD/MM/YYYY"
            aria-describedby="journal-date-hint"
            value={dateText}
            onChange={(event) => {
              const nextValue = formatDateInput(event.target.value);
              setDateText(nextValue);
              event.currentTarget.setCustomValidity(nextValue.length === 10 && !displayDateToIso(nextValue) ? "Enter a real date in DD/MM/YYYY format." : "");
            }}
            pattern="[0-9]{2}/[0-9]{2}/[0-9]{4}"
            required
            className="input"
          />
          <span id="journal-date-hint" className="mt-1 block text-xs text-slate-400">DD / MM / YYYY</span>
        </div>
        <div>
          <label className="label" htmlFor="journal-mood">Mood score (1–10)</label>
          <input id="journal-mood" type="number" name="moodScore" min={1} max={10} defaultValue={7} required className="input" />
        </div>
      </div>

      <fieldset>
        <legend className="label mb-2">Emotion wheel · choose any that fit</legend>
        <div className="relative mx-auto my-2 h-[260px] w-full max-w-[280px] rounded-full border border-slate-200 bg-[radial-gradient(circle,_white_0_21%,_transparent_21.5%),conic-gradient(from_-30deg,_#fef3c7_0deg_60deg,_#fef9c3_60deg_120deg,_#ffe4e6_120deg_180deg,_#e0f2fe_180deg_240deg,_#e7e5e4_240deg_300deg,_#ede9fe_300deg_360deg)] shadow-inner sm:h-[280px] sm:max-w-[300px]">
          {EMOTION_GROUPS.map((item) => {
            const count = item.emotions.filter((emotion) => selected.includes(emotion)).length;
            const isOpen = activeGroup === item.name;
            return (
              <button
                key={item.name}
                type="button"
                aria-pressed={isOpen}
                onClick={() => setActiveGroup(isOpen ? "" : item.name)}
                className={`absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-full border px-2 py-2 text-center text-xs font-semibold shadow-sm transition sm:px-3 sm:text-sm ${item.position} ${item.color} ${isOpen ? "scale-105 ring-2 ring-brand-500 ring-offset-1" : "hover:scale-105"}`}
              >
                <span className="flex items-center gap-1">
                  {item.name}{count > 0 && <span className="rounded-full bg-white/70 px-1.5 text-[10px]">{count}</span>}
                </span>
              </button>
            );
          })}
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-0 flex h-[76px] w-[76px] -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-white bg-white/90 text-center text-[10px] font-semibold uppercase tracking-wide text-slate-500 shadow sm:h-[88px] sm:w-[88px]">
            Emotion<br />wheel
          </div>
        </div>
        {group && (
          <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <p className="mb-2 text-xs font-medium text-slate-500">{group.name} · select all that apply</p>
            <div className="flex flex-wrap gap-2">
              {group.emotions.map((emotion) => {
                const checked = selected.includes(emotion);
                return (
                  <button
                    key={emotion}
                    type="button"
                    aria-pressed={checked}
                    onClick={() => toggleEmotion(emotion)}
                    className={`rounded-full border px-3 py-1.5 text-xs transition ${checked ? "border-brand-500 bg-brand-100 font-medium text-brand-800" : "border-slate-200 bg-white text-slate-600 hover:border-slate-400"}`}
                  >
                    {checked ? "✓ " : ""}{emotion}
                  </button>
                );
              })}
            </div>
          </div>
        )}
        <div className="sr-only" aria-live="polite">{selected.join(", ")}</div>
        {selected.map((emotion) => <input key={emotion} type="hidden" name="emotions" value={emotion.toLowerCase()} />)}
        {selected.length > 0 && (
          <div className="mt-2 flex items-center gap-2">
            <span className="text-xs text-slate-500">Selected: {selected.join(" · ")}</span>
            <button type="button" onClick={() => setSelected([])} className="text-xs font-medium text-brand-700 hover:underline">Clear</button>
          </div>
        )}
      </fieldset>

      <div className="border-t border-slate-100 pt-3">
        <div className="flex gap-2 overflow-x-auto pb-1" role="tablist" aria-label="Journal prompts">
          {JOURNAL_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={`min-h-10 shrink-0 rounded-full border px-4 text-sm font-medium transition ${activeTab === tab.key ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}
            >
              {tab.label}
            </button>
          ))}
          <button type="submit" className="btn-primary ml-auto min-h-10 shrink-0 px-6">Save journal</button>
        </div>
        {JOURNAL_TABS.map((tab) => (
          <div key={tab.key} role="tabpanel" hidden={activeTab !== tab.key} className="pt-3">
            <label className="sr-only" htmlFor={`journal-${tab.key}`}>{tab.label}</label>
            <textarea
              id={`journal-${tab.key}`}
              name={tab.name}
              rows={4}
              placeholder={tab.placeholder}
              tabIndex={activeTab === tab.key ? 0 : -1}
              className="input min-h-28 resize-y"
            />
          </div>
        ))}
      </div>
    </form>
  );
}
