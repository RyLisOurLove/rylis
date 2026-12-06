"use client";

import { useEffect, useState } from "react";

type DateRow = { id: string; title: string; kind: string; month: number; day: number; year: number | null; repeatsYearly: boolean; visibility: string; isInMemory: boolean; notes: string | null; seedKey: string | null };
type Draft = { id?: string; title: string; kind: string; date: string; yearKnown: boolean; repeatsYearly: boolean; visibility: string; isInMemory: boolean; notes: string };

function blankDraft(): Draft {
  const now = new Date();
  const date = `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,"0")}-${String(now.getDate()).padStart(2,"0")}`;
  return { title: "", kind: "birthday", date, yearKnown: true, repeatsYearly: true, visibility: "both", isInMemory: false, notes: "" };
}
const monthName = (month: number) => new Intl.DateTimeFormat("en", { month: "short" }).format(new Date(2026, month - 1, 1));

export default function ImportantDatesManager({ open, canManage, canSeed, onClose, onChanged }: { open: boolean; canManage: boolean; canSeed: boolean; onClose: () => void; onChanged: () => void }) {
  const [rows, setRows] = useState<DateRow[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function load() {
    setLoading(true);
    const response = await fetch("/api/important-dates", { cache: "no-store" });
    const payload = await response.json().catch(() => ({}));
    setRows(payload.dates ?? []);
    setLoading(false);
  }
  useEffect(() => { if (open) void load(); }, [open]);
  if (!open) return null;

  function edit(row: DateRow) {
    setDraft({ id: row.id, title: row.title, kind: row.kind, date: `${row.year ?? new Date().getFullYear()}-${String(row.month).padStart(2,"0")}-${String(row.day).padStart(2,"0")}`, yearKnown: row.year !== null, repeatsYearly: row.repeatsYearly, visibility: row.visibility, isInMemory: row.isInMemory, notes: row.notes ?? "" });
    setError("");
  }
  async function save() {
    if (!draft) return;
    const [, m, d] = draft.date.split("-").map(Number);
    setBusy(true); setError("");
    const response = await fetch(draft.id ? `/api/important-dates/${draft.id}` : "/api/important-dates", {
      method: draft.id ? "PUT" : "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ title: draft.title, kind: draft.kind, month: m, day: d, year: draft.yearKnown ? Number(draft.date.slice(0,4)) : null, repeatsYearly: draft.repeatsYearly, visibility: draft.visibility, isInMemory: draft.isInMemory, notes: draft.notes }),
    });
    const payload = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) { setError(payload.error ?? "Could not save this date."); return; }
    setDraft(null); await load(); onChanged();
  }
  async function remove(row: DateRow) {
    if (!confirm(`Remove ${row.title}?`)) return;
    const response = await fetch(`/api/important-dates/${row.id}`, { method: "DELETE" });
    if (response.ok) { await load(); onChanged(); }
    else setError("Could not remove this date.");
  }
  async function addStarterDates() {
    setBusy(true); setError("");
    const response = await fetch("/api/important-dates", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "add-starter-dates" }) });
    const payload = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) { setError(payload.error ?? "Could not add the dates."); return; }
    await load(); onChanged();
  }

  return <div className="fixed inset-0 z-40 bg-slate-950/25" onClick={onClose}>
    <aside className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-slate-200 bg-white shadow-2xl" onClick={(event) => event.stopPropagation()}>
      <header className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
        <div><h2 className="font-semibold text-slate-900">Important dates</h2><p className="text-xs text-slate-500">Birthdays, anniversaries, and family milestones</p></div>
        <button onClick={onClose} aria-label="Close important dates" className="rounded-lg px-2 py-1 text-slate-500 hover:bg-slate-100">✕</button>
      </header>
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {canSeed && rows.filter((row) => row.seedKey).length < 11 && <div className="rounded-xl border border-brand-200 bg-brand-50 p-4">
          <p className="text-sm font-medium text-slate-900">Add the family dates you shared</p>
          <p className="mt-1 text-xs text-slate-600">Eleven family birthdays and milestones, visible to Ryan and Lisa. You can edit or remove them later.</p>
          <button onClick={addStarterDates} disabled={busy} className="btn-primary mt-3">{busy ? "Adding…" : "Add family dates"}</button>
        </div>}
        {canSeed && <section className="rounded-xl border border-slate-200 p-4">
          <p className="text-sm font-medium text-slate-900">December plans</p>
          <p className="mt-1 text-xs text-slate-600">Add the counseling, fellowships, and orchestra concert to the calendar.</p>
          <button onClick={async () => { setBusy(true); setError(""); const response = await fetch("/api/events/seed", { method: "POST" }); const payload = await response.json().catch(() => ({})); setBusy(false); if (!response.ok) setError(payload.error ?? "Could not add the plans."); else { setError(`${payload.added} new calendar activities added.`); onChanged(); } }} disabled={busy} className="btn-ghost mt-3">{busy ? "Adding…" : "Add requested December plans"}</button>
        </section>}
        {error && !draft && <p role="status" className="text-sm text-slate-600">{error}</p>}
        {loading ? <p className="text-sm text-slate-500">Loading…</p> : <div className="space-y-2">
          {rows.map((row) => <div key={row.id} className="flex items-center gap-3 rounded-xl border border-slate-200 px-3 py-2.5">
            <span className="w-12 shrink-0 rounded-lg bg-brand-50 py-1 text-center text-xs font-semibold text-brand-700">{monthName(row.month)} {row.day}</span>
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-800">{row.title}</p><p className="text-[11px] text-slate-500">{row.year ?? "Year unknown"}{row.repeatsYearly ? " · yearly" : " · one-time"} · {row.visibility === "both" ? "Both" : row.visibility === "ryan" ? "Ryan" : "Lisa"}</p></div>
            {canManage && <div className="flex gap-1"><button onClick={() => edit(row)} className="rounded px-2 py-1 text-xs text-slate-600 hover:bg-slate-100">Edit</button><button onClick={() => remove(row)} className="rounded px-2 py-1 text-xs text-rose-600 hover:bg-rose-50">×</button></div>}
          </div>)}
          {!loading && rows.length === 0 && <p className="py-6 text-center text-sm text-slate-500">No important dates yet.</p>}
        </div>}
        {canManage && <button onClick={() => { setDraft(blankDraft()); setError(""); }} className="btn-ghost w-full">＋ Add a date</button>}
      </div>
      {draft && <div className="absolute inset-0 z-10 overflow-y-auto bg-white p-5">
        <div className="mb-4 flex items-center justify-between"><h3 className="font-semibold text-slate-900">{draft.id ? "Edit date" : "New important date"}</h3><button onClick={() => setDraft(null)} className="rounded px-2 py-1 text-slate-500 hover:bg-slate-100">✕</button></div>
        <div className="space-y-3">
          <label className="label block">Name<input className="input mt-1" maxLength={120} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Lisa’s birthday" /></label>
          <label className="label block">Type<select className="input mt-1" value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value, repeatsYearly: e.target.value !== "memorial" })}><option value="birthday">Birthday</option><option value="anniversary">Anniversary</option><option value="memorial">Memorial</option><option value="important">Important date</option></select></label>
          <label className="label block">Date<input type="date" className="input mt-1" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></label>
          <label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={draft.yearKnown} onChange={(e) => setDraft({ ...draft, yearKnown: e.target.checked })} />Include year to calculate age or anniversary count</label>
          <label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={draft.repeatsYearly} onChange={(e) => setDraft({ ...draft, repeatsYearly: e.target.checked })} />Repeat every year</label>
          <label className="label block">Who can see it?<select className="input mt-1" value={draft.visibility} onChange={(e) => setDraft({ ...draft, visibility: e.target.value })}><option value="both">Ryan & Lisa</option><option value="ryan">Ryan only</option><option value="lisa">Lisa only</option></select></label>
          <label className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={draft.isInMemory} onChange={(e) => setDraft({ ...draft, isInMemory: e.target.checked })} />Remembering someone who has passed away</label>
          <label className="label block">Note (optional)<textarea className="input mt-1" rows={2} maxLength={500} value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} /></label>
          {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
          <div className="flex justify-end gap-2 pt-2"><button onClick={() => setDraft(null)} className="btn-ghost">Cancel</button><button onClick={save} disabled={busy || !draft.title || !draft.date} className="btn-primary">{busy ? "Saving…" : "Save date"}</button></div>
        </div>
      </div>}
    </aside>
  </div>;
}
