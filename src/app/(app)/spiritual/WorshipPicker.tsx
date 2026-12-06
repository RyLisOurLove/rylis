"use client";

import { useState } from "react";

export type WorshipSong = { id: string; title: string };
export type WorshipSelection = { songId: string; key: string };

const KEYS = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

export default function WorshipPicker({ songs: initialSongs, value, onChange }: {
  songs: WorshipSong[];
  value: WorshipSelection[];
  onChange: (value: WorshipSelection[]) => void;
}) {
  const [songs, setSongs] = useState(initialSongs);
  const [error, setError] = useState("");

  async function addSong() {
    const title = window.prompt("Song title");
    if (!title?.trim()) return;
    const response = await fetch("/api/worship-songs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ title }) });
    if (!response.ok) { setError("Could not add song."); return; }
    const result = await response.json();
    setSongs((current) => [...current.filter((song) => song.id !== result.song.id), result.song].sort((a, b) => a.title.localeCompare(b.title)));
    onChange([...value, { songId: result.song.id, key: "D" }]);
    setError("");
  }

  async function renameSong(songId: string) {
    const song = songs.find((item) => item.id === songId);
    if (!song) return;
    const title = window.prompt("Rename song", song.title);
    if (!title?.trim() || title.trim() === song.title) return;
    const response = await fetch(`/api/worship-songs/${song.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ title }) });
    if (!response.ok) { setError("Could not rename song. The title may already exist."); return; }
    const result = await response.json();
    setSongs((current) => current.map((item) => item.id === result.song.id ? result.song : item).sort((a, b) => a.title.localeCompare(b.title)));
    setError("");
  }

  return <div className="space-y-2">
    {value.map((selection, index) => <div key={`${index}-${selection.songId}`} className="flex min-w-0 items-center gap-2">
      <span className="w-5 shrink-0 text-xs font-semibold text-slate-400">{index + 1}</span>
      <select aria-label={`Song ${index + 1}`} value={selection.songId} onChange={(event) => onChange(value.map((item, i) => i === index ? { ...item, songId: event.target.value } : item))} className="input min-w-0 flex-1 !py-1.5">
        <option value="">Choose a song</option>
        {songs.map((song) => <option key={song.id} value={song.id}>{song.title}</option>)}
      </select>
      <select aria-label={`Key for song ${index + 1}`} value={selection.key} onChange={(event) => onChange(value.map((item, i) => i === index ? { ...item, key: event.target.value } : item))} className="input !w-[4.5rem] !py-1.5">
        {KEYS.map((key) => <option key={key} value={key}>{key}</option>)}
      </select>
      <button type="button" disabled={!selection.songId} onClick={() => void renameSong(selection.songId)} aria-label={`Rename song ${index + 1}`} className="btn-ghost !px-2 !py-1.5 !text-xs">Rename</button>
      <button type="button" onClick={() => onChange(value.filter((_, i) => i !== index))} aria-label={`Remove song ${index + 1}`} className="rounded-md px-2 py-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600">×</button>
    </div>)}
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => onChange([...value, { songId: "", key: "D" }])} className="btn-ghost !px-2.5 !py-1.5 !text-xs">＋ Add song</button>
      <button type="button" onClick={() => void addSong()} className="btn-ghost !px-2.5 !py-1.5 !text-xs">＋ New song</button>
      {error && <span role="status" className="text-xs text-rose-600">{error}</span>}
    </div>
  </div>;
}
