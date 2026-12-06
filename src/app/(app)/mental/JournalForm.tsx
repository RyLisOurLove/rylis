"use client";

import { useMemo, useState } from "react";
import EmotionWheel from "./EmotionWheel";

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
  const [activeTab, setActiveTab] = useState<(typeof JOURNAL_TABS)[number]["key"]>("events");
  const dateIso = useMemo(() => displayDateToIso(dateText), [dateText]);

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

      <EmotionWheel />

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
