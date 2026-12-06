"use client";

import { useState } from "react";
import { CATEGORY_META } from "./SharedCalendar";

export type EventDraft = {
  id?: string;
  title: string;
  description: string;
  category: string;
  allDay: boolean;
  startAt: string;
  endAt: string | null;
  location: string;
  attendeeIds: string[];
  visibility: string;
};

type Person = { id: string; name: string; emoji: string };

// Convert ISO → "YYYY-MM-DDTHH:mm" local datetime-input string.
function toLocalInput(iso: string) {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth()+1).padStart(2,"0");
  const dd = String(d.getDate()).padStart(2,"0");
  const hh = String(d.getHours()).padStart(2,"0");
  const mm = String(d.getMinutes()).padStart(2,"0");
  return `${y}-${m}-${dd}T${hh}:${mm}`;
}
function fromLocalInput(v: string) {
  return new Date(v).toISOString();
}

export default function EventModal({
  draft, people, onClose, onSaved,
}: {
  draft: EventDraft; people: Person[]; onClose: () => void; onSaved: () => void;
}) {
  const [d, setD] = useState<EventDraft>(draft);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function save() {
    setBusy(true); setErr(null);
    const res = await fetch(d.id ? `/api/events/${d.id}` : "/api/events", {
      method: d.id ? "PUT" : "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(d),
    });
    setBusy(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setErr(j.error || "Could not save this activity.");
      return;
    }
    onSaved();
  }
  async function remove() {
    if (!d.id) return;
    if (!confirm("Delete this activity?")) return;
    setBusy(true);
    await fetch(`/api/events/${d.id}`, { method: "DELETE" });
    setBusy(false);
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/35" onClick={onClose}>
      <aside className="absolute inset-y-0 right-0 w-full max-w-lg overflow-y-auto border-l border-slate-200 bg-white p-5 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">{d.id ? "Edit activity" : "New activity"}</h2>
          <button onClick={onClose} aria-label="Close" className="text-slate-400 hover:text-slate-600">✕</button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="label">Title</label>
            <input className="input" value={d.title} onChange={(e) => setD({ ...d, title: e.target.value })} autoFocus />
          </div>
          <div>
            <label className="label">Category</label>
            <select className="input" value={d.category} onChange={(e) => setD({ ...d, category: e.target.value })}>
              {Object.entries(CATEGORY_META).map(([k, m]) => (
                <option key={k} value={k}>{m.emoji} {m.label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <input id="allday" type="checkbox" checked={d.allDay} onChange={(e) => setD({ ...d, allDay: e.target.checked })} />
            <label htmlFor="allday" className="text-sm text-slate-700">All day</label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label">Start</label>
              <input
                className="input"
                type={d.allDay ? "date" : "datetime-local"}
                value={d.allDay ? toLocalInput(d.startAt).slice(0,10) : toLocalInput(d.startAt)}
                onChange={(e) => setD({ ...d, startAt: fromLocalInput(d.allDay ? `${e.target.value}T00:00` : e.target.value) })}
              />
            </div>
            <div>
              <label className="label">End</label>
              <input
                className="input"
                type={d.allDay ? "date" : "datetime-local"}
                value={d.endAt ? (d.allDay ? toLocalInput(d.endAt).slice(0,10) : toLocalInput(d.endAt)) : ""}
                onChange={(e) => setD({ ...d, endAt: e.target.value ? fromLocalInput(d.allDay ? `${e.target.value}T23:59` : e.target.value) : null })}
              />
            </div>
          </div>
          <div>
            <label className="label">Location</label>
            <input className="input" value={d.location} onChange={(e) => setD({ ...d, location: e.target.value })} placeholder="Church / video call / home" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea className="input" rows={2} value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} />
          </div>
          <div>
            <label className="label">People</label>
            <div className="grid grid-cols-3 gap-2">
              <button type="button" onClick={() => setD({ ...d, attendeeIds: people.map((person) => person.id) })} aria-pressed={people.length > 0 && people.every((person) => d.attendeeIds.includes(person.id))} className={`min-h-11 rounded-xl border px-3 text-sm font-medium ${people.length > 0 && people.every((person) => d.attendeeIds.includes(person.id)) ? "border-brand-500 bg-brand-100 text-brand-700" : "border-slate-200 bg-white text-slate-700"}`}>Both</button>
              {people.map((p) => {
                const on = d.attendeeIds.includes(p.id);
                return (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() =>
                      setD({
                        ...d,
                        attendeeIds: on ? d.attendeeIds.filter((i) => i !== p.id) : [...d.attendeeIds, p.id],
                      })
                    }
                    className={`min-h-11 rounded-xl border px-3 text-sm font-medium ${on ? "border-brand-500 bg-brand-100 text-brand-700" : "border-slate-200 bg-white text-slate-600"}`}
                  >
                    {p.emoji} {p.name}
                  </button>
                );
              })}
            </div>
            <label className="label mt-3 block">Visibility<select className="input mt-1" value={d.visibility ?? "both"} onChange={(e) => setD({ ...d, visibility: e.target.value })}><option value="both">Ryan & Lisa</option><option value="ryan">Ryan only</option><option value="lisa">Lisa only</option></select></label>
          </div>

          {err && <p className="text-sm text-rose-600">{err}</p>}

          <div className="flex justify-between gap-2 pt-2">
            <div>
              {d.id && (
                <button onClick={remove} disabled={busy} className="btn-ghost !text-rose-600 hover:!bg-rose-50">
                  Delete
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <button onClick={onClose} className="btn-ghost">Cancel</button>
              <button onClick={save} disabled={busy || !d.title} className="btn-primary min-w-32 justify-center !px-6">
                {busy ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
