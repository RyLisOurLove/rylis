"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type NavItem = { href: string; label: string; emoji: string };
type NavGroup = { id: string; label: string; items: NavItem[] };

const GROUPS: NavGroup[] = [
  {
    id: "pillars",
    label: "Our Pillars",
    items: [
      { href: "/spiritual", label: "Spiritual", emoji: "🙏" },
      { href: "/mental", label: "Mental", emoji: "🧠" },
      { href: "/fisik", label: "Physical", emoji: "💪" },
      { href: "/finansial", label: "Financial", emoji: "💰" },
    ],
  },
  {
    id: "productivity",
    label: "Productivity",
    items: [
      { href: "/phase", label: "Life Phase", emoji: "🌊" },
      { href: "/vision", label: "Vision & Wishlist", emoji: "✨" },
      { href: "/pipeline", label: "Pipeline", emoji: "📊" },
    ],
  },
  {
    id: "shared",
    label: "Vault",
    items: [
      { href: "/links", label: "Important Links", emoji: "🔗" },
      { href: "/vault", label: "Account Vault", emoji: "🔐" },
      { href: "/boardgames", label: "Board Game Notes", emoji: "🎲" },
    ],
  },
];

const LS_KEY = "rylis_sidebar_collapsed_v2";

export default function Sidebar({ user }: { user: { name: string; emoji: string } }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) setCollapsed(JSON.parse(raw));
    } catch {}
    setReady(true);
  }, []);

  function toggle(id: string) {
    setCollapsed((current) => {
      const next = { ...current, [id]: !current[id] };
      try { localStorage.setItem(LS_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }

  const active = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href));

  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-slate-200/70 bg-white/60 backdrop-blur md:flex">
      <div className="px-5 py-5">
        <Link href="/today" className="flex items-center gap-2">
          <span className="text-2xl">💞</span>
          <span className="text-xl font-bold tracking-tight text-slate-900">RyLis</span>
        </Link>
      </div>

      <nav className="min-h-0 flex-1 space-y-1 overflow-y-auto px-3 pb-4 text-sm">
        <Link href="/today" className={`mb-4 flex items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium transition ${active("/today") || pathname === "/" ? "bg-brand-100 text-brand-700" : "text-slate-700 hover:bg-brand-50 hover:text-brand-700"}`}>
          <span>🏠</span><span>Home</span>
        </Link>
        <Link href="/calendar" className={`mb-4 flex items-center gap-2.5 rounded-lg px-2.5 py-2 font-medium transition ${active("/calendar") ? "bg-brand-100 text-brand-700" : "text-slate-700 hover:bg-brand-50 hover:text-brand-700"}`}>
          <span>📆</span><span>Calendar</span>
        </Link>
        {GROUPS.map((group) => {
          const isCollapsed = ready && !!collapsed[group.id];
          return (
            <div key={group.id} className="mt-3">
              <button onClick={() => toggle(group.id)} className="flex w-full items-center justify-between rounded px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 transition hover:text-slate-600">
                <span>{group.label}</span>
                <span aria-hidden className={`transition-transform ${isCollapsed ? "-rotate-90" : "rotate-0"}`}>▾</span>
              </button>
              <div className={`grid overflow-hidden transition-all ${isCollapsed ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"}`}>
                <div className="min-h-0 space-y-0.5">
                  {group.items.map((item) => (
                    <Link key={item.href} href={item.href} className={`flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 transition ${active(item.href) ? "bg-brand-100 text-brand-700" : "text-slate-700 hover:bg-brand-50 hover:text-brand-700"}`}>
                      <span>{item.emoji}</span><span>{item.label}</span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      <div className="border-t border-slate-200/70 px-3 py-3">
        <Link href="/account" className={`flex items-center gap-2 rounded-lg px-2 py-1.5 transition ${active("/account") ? "bg-brand-100 text-brand-700" : "hover:bg-slate-100"}`}>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-100 text-base">{user.emoji}</span>
          <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-800">{user.name}</span>
          <span aria-hidden className="text-xs text-slate-400">⚙</span>
        </Link>
      </div>
    </aside>
  );
}
