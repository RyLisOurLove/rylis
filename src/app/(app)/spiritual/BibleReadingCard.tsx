"use client";

import { useState } from "react";

type ReadingProgress = {
  user: { id: string; name: string; emoji: string };
  doneAt: string | null;
  notes: string;
  reflection: string;
  prayer: string;
};
type CompletionSummary = {
  user: { id: string; name: string; emoji: string };
  doneAt: string;
};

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

function dateLabel(iso: string) {
  return new Date(iso).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", weekday: "long", day: "numeric", month: "long" });
}

export default function BibleReadingCard({ reading, currentUserId, compact = false }: {
  reading: BibleReading;
  currentUserId: string;
  compact?: boolean;
}) {
  const mine = reading.progress.find((p) => p.user.id === currentUserId);
  const [done, setDone] = useState(!!mine?.doneAt);
  const [notes, setNotes] = useState(mine?.notes ?? "");
  const [reflection, setReflection] = useState(mine?.reflection ?? "");
  const [prayer, setPrayer] = useState(mine?.prayer ?? "");
  const [open, setOpen] = useState(!compact);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const completedBy = reading.completionSummary ?? reading.progress.filter((p) => p.doneAt).map((p) => ({ user: p.user, doneAt: p.doneAt! }));

  async function save(nextDone = done) {
    setBusy(true);
    setSaved(false);
    setError("");
    try {
      const res = await fetch(`/api/bible-readings/${reading.id}/progress`, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ done: nextDone, notes, reflection, prayer }),
      });
      if (!res.ok) throw new Error("Catatan belum tersimpan. Coba lagi.");
      setDone(nextDone);
      setSaved(true);
      window.setTimeout(() => setSaved(false), 2200);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Catatan belum tersimpan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-4">
      <div className="flex items-start gap-3">
        <button
          type="button"
          aria-label={done ? "Tandai belum dibaca" : "Tandai sudah dibaca"}
          onClick={() => { const next = !done; setDone(next); void save(next); }}
          disabled={busy}
          className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-sm ${done ? "border-emerald-500 bg-emerald-500 text-white" : "border-amber-400 bg-white text-amber-700"}`}
        >{done ? "✓" : ""}</button>
        <button type="button" onClick={() => setOpen((v) => !v)} className="min-w-0 flex-1 text-left">
          <p className="text-[11px] font-medium uppercase tracking-wide text-amber-800">Hari ke-{reading.dayNumber} · {dateLabel(reading.date)}</p>
          <h3 className="mt-0.5 font-semibold text-slate-900">{reading.passage}</h3>
          <p className="mt-1 text-xs text-slate-600">{completedBy.length ? `Selesai: ${completedBy.map((p) => `${p.user.emoji} ${p.user.name}`).join(" · ")}` : done ? "Ditandai selesai olehmu" : "Belum ditandai selesai"}</p>
        </button>
      </div>
      {open && (
        <div className="mt-3 space-y-3 border-t border-amber-100 pt-3">
          <blockquote className="rounded-lg bg-white/80 p-3 text-sm text-slate-700">
            <p>“{reading.verseText}”</p>
            <cite className="mt-1 block text-xs not-italic text-slate-500">{reading.verseReference}</cite>
          </blockquote>
          <p className="text-xs text-slate-600">Baca → perhatikan satu hal → pilih respons kecil → tutup dengan doa. Tidak perlu mengejar streak; lanjutkan lagi saat siap.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-xs text-slate-600">Catatan / pertanyaan
              <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className="input mt-1" placeholder="Apa yang ingin kuingat atau kutanyakan?" />
            </label>
            <label className="text-xs text-slate-600">Respons hari ini
              <textarea value={reflection} onChange={(e) => setReflection(e.target.value)} rows={2} className="input mt-1" placeholder="Apa satu langkah kecil yang akan kulakukan?" />
            </label>
            <label className="text-xs text-slate-600 sm:col-span-2">Doa respons
              <textarea value={prayer} onChange={(e) => setPrayer(e.target.value)} rows={2} className="input mt-1" placeholder="Tulis doa singkat, bila ingin." />
            </label>
          </div>
          <div className="flex items-center justify-between gap-2">
            <p role="status" className="text-xs text-slate-500">{error || (saved ? "Tersimpan" : busy ? "Menyimpan…" : "Catatan pribadi · hanya terlihat olehmu")}</p>
            <button type="button" onClick={() => void save()} disabled={busy} className="btn-primary !py-1.5 !text-xs">Simpan refleksi</button>
          </div>
        </div>
      )}
    </article>
  );
}
