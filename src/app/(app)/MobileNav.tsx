"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

const NAV = [
  { href: "/today", label: "Home", emoji: "🏠" },
  { href: "/calendar", label: "Calendar", emoji: "📆" },
  { href: "/spiritual", label: "Spiritual", emoji: "🙏" },
  { href: "/mental", label: "Mental", emoji: "🧠" },
  { href: "/fisik", label: "Physical", emoji: "💪" },
  { href: "/finansial", label: "Financial", emoji: "💰" },
  { href: "/vision", label: "Vision & Wishlist", emoji: "✨" },
  { href: "/phase", label: "Life Phase", emoji: "🌊" },
  { href: "/pipeline", label: "Pipeline", emoji: "📊" },
  { href: "/links", label: "Important Links", emoji: "🔗" },
  { href: "/vault", label: "Account Vault", emoji: "🔐" },
  { href: "/boardgames", label: "Board Game Notes", emoji: "🎲" },
];

export default function MobileNav({ user }: { user: { name: string; emoji: string } }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const active = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href));
  const bottom = [NAV[0], NAV[1], NAV[2], NAV[5], NAV[3]];

  return (
    <>
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-slate-200/70 bg-white/90 px-3 backdrop-blur md:hidden">
        <button onClick={() => setOpen(true)} aria-label="Open menu" className="rounded-lg p-2 text-slate-700 hover:bg-slate-100">
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true"><path d="M3 6h14M3 10h14M3 14h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>
        <Link href="/today" className="flex items-center gap-2"><span className="text-xl">💞</span><span className="font-bold">RyLis</span></Link>
      </header>
      <div className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity md:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`} onClick={() => setOpen(false)} />
      <aside className={`fixed bottom-0 left-0 top-0 z-50 flex w-[84%] max-w-sm flex-col transform border-r border-slate-200 bg-white shadow-xl transition-transform md:hidden ${open ? "translate-x-0" : "-translate-x-full"}`} aria-hidden={!open}>
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-slate-200/70 px-4">
          <div className="flex items-center gap-2"><span className="text-2xl">💞</span><span className="text-lg font-bold text-slate-900">RyLis</span></div>
          <button onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100">✕</button>
        </div>
        <nav className="min-h-0 flex-1 overflow-y-auto px-3 py-3 pb-5 text-sm">
          <Link href="/today" className={`mb-3 flex items-center gap-3 rounded-lg px-3 py-2.5 ${active("/today") ? "bg-brand-100 text-brand-700" : "text-slate-700"}`}>🏠 <span className="font-medium">Home</span></Link>
          <Link href="/calendar" className={`mb-3 flex items-center gap-3 rounded-lg px-3 py-2.5 ${active("/calendar") ? "bg-brand-100 text-brand-700" : "text-slate-700"}`}>📆 <span className="font-medium">Calendar</span></Link>
          {[
            { title: "Our Pillars", items: NAV.slice(2, 6) },
            { title: "Productivity", items: NAV.slice(6, 9) },
            { title: "Vault", items: NAV.slice(9) },
          ].map((group) => (
            <section key={group.title} className="mt-4">
              <h2 className="px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">{group.title}</h2>
              <div className="space-y-0.5">
                {group.items.map((item) => <Link key={item.href} href={item.href} className={`flex items-center gap-3 rounded-lg px-3 py-2.5 ${active(item.href) ? "bg-brand-100 text-brand-700" : "text-slate-700 active:bg-slate-100"}`}><span>{item.emoji}</span><span className="font-medium">{item.label}</span></Link>)}
              </div>
            </section>
          ))}
        </nav>
        <Link href="/account" className={`flex shrink-0 items-center gap-3 border-t border-slate-200/70 px-4 py-3 transition ${active("/account") ? "bg-brand-50 text-brand-700" : "hover:bg-slate-50"}`}>
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-100 text-lg">{user.emoji}</span>
          <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-slate-900">{user.name}</span><span className="block text-[11px] text-slate-500">Account settings</span></span><span aria-hidden className="text-slate-400">⚙</span>
        </Link>
      </aside>
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        {bottom.map((item) => <Link key={item.href} href={item.href} className={`flex flex-col items-center gap-0.5 py-1.5 text-[10px] ${active(item.href) ? "text-brand-600" : "text-slate-600"}`}><span className="text-lg leading-5">{item.emoji}</span><span className="font-medium">{item.label}</span></Link>)}
      </nav>
    </>
  );
}
