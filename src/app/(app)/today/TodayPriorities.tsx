"use client";

import { useState } from "react";

type Priority = { id: string; rank: number; title: string; pillar: string; done: boolean };
type Action = (data: FormData) => Promise<void>;
const OPTIONS = [
  ["revenue", "📈 Revenue"], ["spiritual", "🙏 Spiritual"], ["mental", "🧠 Mental"],
  ["fisik", "💪 Physical"], ["finansial", "💰 Financial"], ["family", "💞 Family"], ["personal", "✨ Personal"],
];

export default function TodayPriorities({ priorities, save, toggle, remove }: { priorities: Priority[]; save: Action; toggle: Action; remove: Action }) {
  const [editing, setEditing] = useState(priorities.length === 0);
  const [items, setItems] = useState(() => [1, 2, 3].map((rank) => priorities.find((p) => p.rank === rank) ?? null));
  return <section className="card p-3 sm:p-5">
    <div className="mb-3 flex items-center justify-between gap-2"><h2 className="text-base font-semibold text-slate-900">🎯 Today’s top three priorities</h2>
      {editing ? <button form="today-priorities-form" className="btn-primary !px-3 !py-1.5 !text-xs">Save</button> : <button type="button" onClick={(event) => { setItems([1, 2, 3].map((rank) => priorities.find((p) => p.rank === rank) ?? null)); setEditing(true); event.currentTarget.blur(); }} className="rounded-md p-1.5 text-slate-500 active:bg-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400" aria-label="Edit priorities" title="Edit priorities">✎</button>}
    </div>
    {editing ? <form id="today-priorities-form" action={async (formData) => { await save(formData); setEditing(false); }} className="space-y-2">
      {[1, 2, 3].map((rank) => { const item = items[rank - 1]; return <div key={rank} className="flex gap-2">
        <input name={`title${rank}`} value={item?.title ?? ""} onChange={(event) => setItems((current) => current.map((value, index) => index === rank - 1 ? { id: value?.id ?? "", rank, title: event.target.value, pillar: value?.pillar ?? (rank === 1 ? "revenue" : rank === 2 ? "spiritual" : "personal"), done: value?.done ?? false } : value))} placeholder={`#${rank}`} className="input min-w-0 flex-1" />
        <select name={`pillar${rank}`} value={item?.pillar ?? (rank === 1 ? "revenue" : rank === 2 ? "spiritual" : "personal")} onChange={(event) => setItems((current) => current.map((value, index) => index === rank - 1 ? { id: value?.id ?? "", rank, title: value?.title ?? "", pillar: event.target.value, done: value?.done ?? false } : value))} className="input !w-32">{OPTIONS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
      </div>; })}
    </form> : <ul className="space-y-2">{priorities.map((p) => <li key={p.id} className="flex items-center gap-2.5">
      <form action={toggle}><input type="hidden" name="id" value={p.id} /><button aria-label={`Mark ${p.title} ${p.done ? "incomplete" : "complete"}`} className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-xs ${p.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300"}`}>{p.done ? "✓" : ""}</button></form>
      <span className={`min-w-0 flex-1 truncate text-sm ${p.done ? "text-slate-400 line-through" : "text-slate-800"}`}><span className="mr-1 text-xs text-slate-400">#{p.rank}</span>{p.title}</span>
      <form action={remove}><input type="hidden" name="id" value={p.id} /><button aria-label={`Delete ${p.title}`} title="Delete" className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600">×</button></form>
    </li>)}</ul>}
  </section>;
}
