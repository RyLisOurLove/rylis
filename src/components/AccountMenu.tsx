"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";

type Props = {
  user: { name: string; emoji: string; loginId?: string };
  viewingAs?: boolean;
  viewingName?: string;
  collapsed?: boolean;
};

export default function AccountMenu({ user, viewingAs = false, viewingName = "Lisa", collapsed = false }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [viewPanelOpen, setViewPanelOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
    }
    function closeEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeEscape);
    };
  }, [open]);

  async function setImpersonation(action: "start" | "stop") {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/impersonation", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(action === "stop" ? { action: "stop" } : {}),
      });
      if (!response.ok) throw new Error();
      setOpen(false);
      setViewPanelOpen(false);
      if (action === "start") router.push("/today");
      else router.refresh();
    } catch {
      setError(action === "stop" ? "Could not switch back to Ryan." : "Could not open Lisa’s view.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => { setOpen((value) => !value); setError(""); }}
        className={`flex w-full items-center rounded-lg py-1.5 text-left transition ${collapsed ? "justify-center px-1" : "gap-2 px-2"} ${pathname === "/account" ? "bg-brand-100 text-brand-700" : "hover:bg-slate-100"}`}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-100 text-base">{user.emoji}</span>
        {!collapsed && <><span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">{user.name}</span><Icon name="settings" size={16} className="text-slate-400" /></>}
      </button>

      {open && (
        <div role="menu" aria-label="Account menu" className={`absolute bottom-[calc(100%+0.5rem)] z-[60] w-[min(18rem,calc(100vw-1rem))] rounded-2xl border border-slate-200 bg-white p-2 shadow-xl ${collapsed ? "left-0" : "left-0"}`}>
          <Link href="/account" role="menuitem" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-700 hover:bg-slate-50">
            <Icon name="settings" size={18} /><span className="flex-1">Account settings</span><Icon name="chevronRight" size={16} className="text-slate-400" />
          </Link>

          {user.loginId === "ryan" && (
            <>
              <div className="my-1 border-t border-slate-100" />
              {viewingAs ? (
                <div className="rounded-xl bg-brand-50 p-3">
                  <div className="flex items-center gap-2 text-sm font-semibold text-brand-900"><Icon name="eye" size={18} />Viewing as {viewingName}</div>
                  <p className="mt-1 text-xs text-brand-800">Read-only preview · signed in as {user.name}</p>
                  <button type="button" disabled={busy} onClick={() => void setImpersonation("stop")} className="btn-primary mt-3 w-full justify-center disabled:cursor-wait">{busy ? "Switching…" : `Switch back to ${user.name}`}</button>
                </div>
              ) : (
                <>
                  <button type="button" aria-expanded={viewPanelOpen} onClick={() => setViewPanelOpen((value) => !value)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-700 hover:bg-slate-50">
                    <Icon name="eye" size={18} /><span className="min-w-0 flex-1"><span className="block font-medium">View as / impersonate</span><span className="mt-0.5 block text-xs text-slate-500">Preview Lisa’s account without signing out</span></span><Icon name={viewPanelOpen ? "chevronLeft" : "chevronRight"} size={16} className="text-slate-400" />
                  </button>
                  {viewPanelOpen && <div className="mx-2 mb-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="text-sm font-semibold text-slate-800">Switch view</div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-600">You remain signed in as Ryan. Lisa’s screens open in read-only mode, so changes can’t be saved.</p>
                    <button type="button" disabled={busy} onClick={() => void setImpersonation("start")} className="btn-primary mt-3 w-full justify-center disabled:cursor-wait">{busy ? "Opening Lisa’s view…" : "View as Lisa"}</button>
                  </div>}
                </>
              )}
            </>
          )}
          {error && <p role="alert" className="px-3 py-2 text-xs text-rose-700">{error}</p>}
        </div>
      )}
    </div>
  );
}
