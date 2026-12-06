"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ViewAsBanner() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function stop() {
    setBusy(true);
    const response = await fetch("/api/impersonation", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "stop" }) });
    setBusy(false);
    if (response.ok) router.refresh();
  }
  return <div className="mb-4 flex items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm text-amber-950">
    <span>👁 Viewing as Lisa <span className="text-amber-800">· read-only</span></span>
    <button type="button" onClick={stop} disabled={busy} className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold hover:bg-amber-100">{busy ? "Returning…" : "Return to Ryan"}</button>
  </div>;
}
