"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import Icon, { type IconName } from "@/components/Icon";
import AccountMenu from "@/components/AccountMenu";

type NavItem = { href: string; label: string; icon: IconName };
type NavGroup = { id: string; label: string; items: NavItem[] };

const GROUPS: NavGroup[] = [
  {
    id: "pillars",
    label: "Our Pillars",
    items: [
      { href: "/spiritual", label: "Spiritual", icon: "book" },
      { href: "/mental", label: "Mental", icon: "brain" },
      { href: "/fisik", label: "Physical", icon: "dumbbell" },
      { href: "/finansial", label: "Financial", icon: "wallet" },
    ],
  },
  {
    id: "productivity",
    label: "Productivity",
    items: [
      { href: "/phase", label: "Life Phase", icon: "waves" },
      { href: "/vision", label: "Vision & Wishlist", icon: "sparkles" },
      { href: "/pipeline", label: "Pipeline", icon: "chart" },
    ],
  },
  {
    id: "shared",
    label: "Vault",
    items: [
      { href: "/links", label: "Important Links", icon: "link" },
      { href: "/vault", label: "Account Vault", icon: "lock" },
      { href: "/boardgames", label: "Board Game Notes", icon: "dice" },
    ],
  },
];

const LS_KEY = "rylis_sidebar_collapsed_v2";
const NAV_COLLAPSED_KEY = "rylis_sidebar_nav_collapsed_v1";

export default function Sidebar({ user, viewingAs = false, viewingName }: { user: { name: string; emoji: string; loginId?: string }; viewingAs?: boolean; viewingName?: string }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [navCollapsed, setNavCollapsed] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(LS_KEY);
      if (raw) setCollapsed(JSON.parse(raw));
      setNavCollapsed(localStorage.getItem(NAV_COLLAPSED_KEY) === "true");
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

  function toggleNav() {
    setNavCollapsed((current) => {
      const next = !current;
      try { localStorage.setItem(NAV_COLLAPSED_KEY, String(next)); } catch {}
      return next;
    });
  }

  const active = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(href));

  return (
    <aside className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-slate-200/70 bg-white/70 backdrop-blur transition-[width] duration-200 md:flex ${navCollapsed ? "w-14" : "w-60"}`}>
      <div className={`flex items-center py-4 ${navCollapsed ? "flex-col gap-3 px-2" : "justify-between px-4"}`}>
        <Link href="/today" title="RyLis Home" className="flex items-center gap-2 overflow-hidden">
          <span className="shrink-0 text-2xl">💞</span>
          {!navCollapsed && <span className="text-xl font-bold tracking-tight text-slate-900">RyLis</span>}
        </Link>
        <button
          type="button"
          onClick={toggleNav}
          aria-label={navCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={navCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          className={`${navCollapsed ? "w-full" : ""} flex h-8 items-center justify-center gap-2 rounded-lg px-2 text-sm text-slate-500 hover:bg-brand-50 hover:text-brand-700`}
        >
          <span aria-hidden className="text-lg leading-none">{navCollapsed ? "›" : "‹"}</span>
          {navCollapsed && <span className="sr-only">Expand sidebar</span>}
        </button>
      </div>

      <nav className={`min-h-0 flex-1 space-y-1 overflow-y-auto pb-4 text-sm ${navCollapsed ? "px-2" : "px-3"}`}>
        <Link href="/today" title={navCollapsed ? "Home" : undefined} className={`mb-3 flex items-center rounded-lg py-2 font-medium transition ${navCollapsed ? "justify-center px-1" : "gap-2.5 px-2.5"} ${active("/today") || pathname === "/" ? "bg-brand-100 text-brand-700" : "text-slate-700 hover:bg-brand-50 hover:text-brand-700"}`}>
          <Icon name="home" />{!navCollapsed && <span>Home</span>}
        </Link>
        <Link href="/calendar" title={navCollapsed ? "Calendar" : undefined} className={`mb-3 flex items-center rounded-lg py-2 font-medium transition ${navCollapsed ? "justify-center px-1" : "gap-2.5 px-2.5"} ${active("/calendar") ? "bg-brand-100 text-brand-700" : "text-slate-700 hover:bg-brand-50 hover:text-brand-700"}`}>
          <Icon name="calendar" />{!navCollapsed && <span>Calendar</span>}
        </Link>
        {GROUPS.map((group) => {
          const isCollapsed = ready && !!collapsed[group.id];
          return (
            <div key={group.id} className="mt-3">
              {!navCollapsed && <button onClick={() => toggle(group.id)} aria-expanded={!isCollapsed} className="flex w-full items-center justify-between rounded px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400 transition hover:text-slate-600">
                <span>{group.label}</span>
                <span aria-hidden className={`transition-transform ${isCollapsed ? "-rotate-90" : "rotate-0"}`}>▾</span>
              </button>}
              <div className={`grid overflow-hidden transition-all ${!navCollapsed && isCollapsed ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"}`}>
                <div className="min-h-0 space-y-0.5">
                  {group.items.map((item) => (
                    <Link key={item.href} href={item.href} title={navCollapsed ? item.label : undefined} aria-label={navCollapsed ? item.label : undefined} className={`flex items-center rounded-lg py-1.5 transition ${navCollapsed ? "justify-center px-1" : "gap-2.5 px-2.5"} ${active(item.href) ? "bg-brand-100 text-brand-700" : "text-slate-700 hover:bg-brand-50 hover:text-brand-700"}`}>
                      <Icon name={item.icon} />{!navCollapsed && <span>{item.label}</span>}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      <div className={`border-t border-slate-200/70 py-3 ${navCollapsed ? "px-2" : "px-3"}`}>
        <AccountMenu user={user} viewingAs={viewingAs} viewingName={viewingName} collapsed={navCollapsed} />
      </div>
    </aside>
  );
}
