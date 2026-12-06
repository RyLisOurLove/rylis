"use client";
import { useState } from "react";
import Link from "next/link";

export default function NextReadingPreview({ reference, passage, text, date, isToday, done }: { reference: string; passage: string; text: string; date: string; isToday: boolean; done: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const fullText = reference === "Efesus 3:20"
    ? "Bagi Dialah, yang dapat melakukan jauh lebih banyak dari pada yang kita doakan atau pikirkan, seperti yang ternyata dari kuasa yang bekerja di dalam kita,"
    : text;
  return <div className="mt-3 rounded-xl border border-amber-200 bg-gradient-to-br from-amber-50 to-white p-3 sm:p-4">
    <button type="button" onClick={() => setExpanded((value) => !value)} aria-expanded={expanded} className="w-full text-left">
      <span className="block text-[10px] font-semibold uppercase tracking-wide text-amber-800">Verse to reflect on</span>
      <span className="mt-0.5 block text-lg font-bold text-slate-900 sm:text-xl">{reference}</span>
      {expanded && <span className="mt-1 block text-sm font-semibold leading-relaxed text-slate-800">“{fullText}”</span>}
    </button>
    <div className="mt-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-t border-amber-100 pt-2 text-xs">
      <span className="text-slate-600"><span className="font-medium text-slate-800">{passage}</span> · {isToday ? "Today" : `Next · ${date}`}{done ? " · completed ✓" : ""}</span>
      <Link href="/spiritual" className="font-medium text-amber-800 hover:underline">Bible reading plan · Open reading →</Link>
    </div>
  </div>;
}
