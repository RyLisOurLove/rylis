"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import Icon from "@/components/Icon";

export default function ViewAsBanner({ returnTo = "Ryan", viewingAs = "Lisa" }: { returnTo?: string; viewingAs?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  async function stop() {
    setBusy(true);
    const response = await fetch("/api/impersonation", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ action: "stop" }) });
    setBusy(false);
    if (response.ok) router.refresh();
  }
  return <div role="status" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-brand-300 bg-brand-50 px-3 py-2.5 text-brand-950 sm:px-4">
    <div className="flex min-w-0 items-center gap-2.5">
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-brand-700"><Icon name="eye" size={19} /></span>
      <span className="min-w-0"><span className="block text-sm font-bold uppercase tracking-wide">Viewing as {viewingAs}</span><span className="block text-xs text-brand-900">Read-only preview · signed in as {returnTo}</span></span>
    </div>
    <button type="button" onClick={stop} disabled={busy} className="btn-ghost !border-brand-300 !text-brand-900 hover:!bg-white disabled:cursor-wait">{busy ? "Switching…" : `Switch back to ${returnTo}`}</button>
  </div>;
}
