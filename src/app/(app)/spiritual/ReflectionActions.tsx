"use client";

export const REFLECTION_FIELDS = [
  { id: "insight", label: "Insight", emoji: "✍️" },
  { id: "prayer", label: "Prayer", emoji: "🙏" },
  { id: "action", label: "Action to do", emoji: "✓" },
  { id: "worship", label: "Worship", emoji: "🎵" },
] as const;
export type ReflectionField = typeof REFLECTION_FIELDS[number]["id"];

export default function ReflectionActions({ active, onSelect, onSave, busy = false, saved = false, saveLabel = "Save" }: {
  active: ReflectionField | null;
  onSelect: (field: ReflectionField | null) => void;
  onSave: () => void;
  busy?: boolean;
  saved?: boolean;
  saveLabel?: string;
}) {
  return <div className="grid grid-cols-2 gap-1.5 border-t border-slate-100 pt-3 sm:grid-cols-[repeat(4,minmax(0,1fr))_minmax(0,1.333fr)] sm:items-stretch">
    {REFLECTION_FIELDS.map((field) => <button key={field.id} type="button" aria-expanded={active === field.id} onClick={() => onSelect(active === field.id ? null : field.id)} className={`min-h-10 min-w-0 rounded-full border px-2 py-1.5 text-center text-[11px] leading-tight transition sm:text-xs ${active === field.id ? "border-brand-300 bg-brand-50 text-brand-800" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}><span aria-hidden>{field.emoji} </span>{field.label}</button>)}
    <button type="button" onClick={onSave} disabled={busy} className="btn-primary col-span-2 min-h-10 !px-4 !py-1.5 text-xs sm:col-span-1 sm:text-sm">{busy ? "Saving…" : saved ? "Saved ✓" : saveLabel}</button>
  </div>;
}
