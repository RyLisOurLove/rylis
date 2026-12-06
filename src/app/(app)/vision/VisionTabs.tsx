"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import VisionCarousel from "./VisionCarousel";
import VisionImageInput from "./VisionImageInput";

type VisionItem = {
  id: string; title: string; description: string; category: string;
  driveUrl: string | null; pinned: boolean; imageIds: string[]; boardImageData: string | null;
};
type WishItem = {
  id: string; title: string; kind: string; location: string | null;
  note: string | null; priority: number; targetBy: string | null; done: boolean;
};

const VISION_CATS: Record<string, { emoji: string; label: string; tone: string }> = {
  life: { emoji: "🌅", label: "Life", tone: "bg-amber-100 text-amber-800" },
  family: { emoji: "💞", label: "Family", tone: "bg-rose-100 text-rose-800" },
  career: { emoji: "💼", label: "Career", tone: "bg-slate-200 text-slate-800" },
  spiritual: { emoji: "🙏", label: "Spiritual", tone: "bg-violet-100 text-violet-800" },
  financial: { emoji: "💰", label: "Financial", tone: "bg-emerald-100 text-emerald-800" },
};
const WISH_KINDS: Record<string, { emoji: string; label: string }> = {
  activity: { emoji: "🎯", label: "Activity" },
  place: { emoji: "📍", label: "Place" },
  experience: { emoji: "✨", label: "Experience" },
  thing: { emoji: "🎁", label: "Thing" },
};
const PRIO: Record<number, { label: string; tone: string }> = {
  1: { label: "High", tone: "bg-rose-100 text-rose-700" },
  2: { label: "Medium", tone: "bg-amber-100 text-amber-700" },
  3: { label: "Low", tone: "bg-slate-100 text-slate-600" },
};

export default function VisionTabs({
  active,
  driveEnabled,
  visions,
  wishes,
  actions,
}: {
  active: "vision" | "wishlist";
  driveEnabled: boolean;
  visions: VisionItem[];
  wishes: WishItem[];
  actions: {
    addVision: (fd: FormData) => Promise<void>;
    updateVision: (fd: FormData) => Promise<void>;
    refreshVision: (fd: FormData) => Promise<void>;
    delVision: (fd: FormData) => Promise<void>;
    togglePin: (fd: FormData) => Promise<void>;
    addWish: (fd: FormData) => Promise<void>;
    toggleWish: (fd: FormData) => Promise<void>;
    delWish: (fd: FormData) => Promise<void>;
  };
}) {
  const [tab, setTab] = useState<"vision" | "wishlist">(active);
  const router = useRouter();
  useEffect(() => { const timer = window.setInterval(() => router.refresh(), 15000); return () => window.clearInterval(timer); }, [router]);

  return (
    <>
      <div className="flex gap-1 rounded-lg border border-slate-200 bg-white/60 p-1 shadow-sm">
        <TabButton on={tab === "vision"} onClick={() => setTab("vision")} emoji="🌅" label="Long-term vision" />
        <TabButton on={tab === "wishlist"} onClick={() => setTab("wishlist")} emoji="📝" label="Wishlist" />
      </div>

      {tab === "vision" ? (
        <VisionTab visions={visions} driveEnabled={driveEnabled} actions={actions} />
      ) : (
        <WishlistTab wishes={wishes} actions={actions} />
      )}
    </>
  );
}

function TabButton({ on, onClick, emoji, label }: { on: boolean; onClick: () => void; emoji: string; label: string }) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition sm:flex-none ${
        on ? "bg-brand-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-50"
      }`}
    >
      <span>{emoji}</span>
      <span>{label}</span>
    </button>
  );
}

function VisionTab({
  visions, driveEnabled, actions,
}: {
  visions: VisionItem[]; driveEnabled: boolean;
  actions: VisionTabsProps;
}) {
  const [showForm, setShowForm] = useState(visions.length === 0);

  return (
    <div className="space-y-5">
      {!driveEnabled && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <strong>Drive integration is not configured.</strong> Add{" "}
          <code className="rounded bg-white/60 px-1">GOOGLE_DRIVE_API_KEY</code> di <code>.env</code> untuk
          to show Drive folders as a carousel. Without a key, you can still use a single-file Drive URL.
        </div>
      )}

      <div className="flex justify-end">
        <button onClick={() => setShowForm((v) => !v)} className="btn-primary !text-xs">
          {showForm ? "Close form" : "+ Add vision"}
        </button>
      </div>

      {showForm && (
        <form action={actions.addVision} className="card grid gap-3 p-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label">Vision title</label>
            <input name="title" required placeholder="Own a home in Yogyakarta" className="input" />
          </div>
          <div>
            <label className="label">Category</label>
            <select name="category" className="input">
              {Object.entries(VISION_CATS).map(([k, v]) => (
                <option key={k} value={k}>{v.emoji} {v.label}</option>
              ))}
            </select>
          </div>
          <div className="flex items-end gap-2">
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" name="pinned" />
              Pin to top
            </label>
          </div>
          <div className="sm:col-span-2">
            <label className="label">Description / story</label>
            <textarea name="description" rows={3} className="input" placeholder="Imagine this vision coming true: how would it feel, where would you be, who would be there?" />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Google Drive URL (folder or file)</label>
            <input
              name="driveUrl"
              placeholder="https://drive.google.com/drive/folders/... or /file/d/..."
              className="input"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Folder: share &quot;Anyone with the link can view&quot;. The gallery will become a carousel.
            </p>
          </div>
          <div className="sm:col-span-2"><VisionImageInput /></div>
          <div>
            <button className="btn-primary">Save vision</button>
          </div>
        </form>
      )}

      {visions.length === 0 ? (
        <p className="text-sm text-slate-500">No visions yet. Start with your biggest dream.</p>
      ) : (
        <div className="space-y-5">
          {visions.map((v) => {
            const cat = VISION_CATS[v.category] || VISION_CATS.life;
            return (
              <article key={v.id} className="card overflow-hidden">
                {v.boardImageData && <img src={v.boardImageData} alt={v.title} className="max-h-80 w-full object-cover" />}
                {v.imageIds.length > 0 && (
                  <VisionCarousel imageIds={v.imageIds} title={v.title} />
                )}
                <div className="p-5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`pill ${cat.tone}`}>{cat.emoji} {cat.label}</span>
                    {v.pinned && <span className="pill bg-brand-100 text-brand-700">📌 Pinned</span>}
                    {v.imageIds.length > 0 && (
                      <span className="pill bg-slate-100 text-slate-600">🖼️ {v.imageIds.length} images</span>
                    )}
                    <div className="ml-auto flex items-center gap-1">
                      <form action={actions.togglePin}>
                        <input type="hidden" name="id" value={v.id} />
                        <button className="text-xs text-slate-500 hover:text-brand-600">
                          {v.pinned ? "Unpin" : "Pin"}
                        </button>
                      </form>
                      {v.driveUrl && driveEnabled && (
                        <form action={actions.refreshVision}>
                          <input type="hidden" name="id" value={v.id} />
                          <button className="text-xs text-slate-500 hover:text-brand-600">Refresh Drive</button>
                        </form>
                      )}
                      <form action={actions.delVision}>
                        <input type="hidden" name="id" value={v.id} />
                        <button className="text-xs text-rose-600 hover:underline">Delete</button>
                      </form>
                      <details className="relative">
                        <summary className="cursor-pointer list-none text-xs text-brand-700 hover:underline">Edit</summary>
                        <form action={actions.updateVision} className="absolute right-0 z-10 mt-2 grid w-[min(90vw,28rem)] gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
                          <input type="hidden" name="id" value={v.id} />
                          <input name="title" required defaultValue={v.title} className="input" aria-label="Vision title" />
                          <textarea name="description" rows={3} defaultValue={v.description} className="input" aria-label="Vision story" />
                          <VisionImageInput initial={v.boardImageData || ""} />
                          <label className="flex items-center gap-2 text-xs text-slate-600"><input name="removeBoardImage" type="checkbox" /> Remove current image</label>
                          <button className="btn-primary justify-self-end !px-3 !py-1.5 !text-xs">Save changes</button>
                        </form>
                      </details>
                    </div>
                  </div>
                  <h2 className="mt-2 text-xl font-bold text-slate-900">{v.title}</h2>
                  {v.description && (
                    <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">{v.description}</p>
                  )}
                  {v.driveUrl && (
                    <a
                      href={v.driveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-block text-xs text-brand-700 hover:underline"
                    >
                          Open in Google Drive ↗
                    </a>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

type VisionTabsProps = {
  addVision: (fd: FormData) => Promise<void>;
  updateVision: (fd: FormData) => Promise<void>;
  refreshVision: (fd: FormData) => Promise<void>;
  delVision: (fd: FormData) => Promise<void>;
  togglePin: (fd: FormData) => Promise<void>;
  addWish: (fd: FormData) => Promise<void>;
  toggleWish: (fd: FormData) => Promise<void>;
  delWish: (fd: FormData) => Promise<void>;
};

function WishlistTab({ wishes, actions }: { wishes: WishItem[]; actions: VisionTabsProps }) {
  const grouped = wishes.reduce<Record<string, WishItem[]>>((acc, w) => {
    (acc[w.kind] ||= []).push(w);
    return acc;
  }, {});

  return (
    <div className="space-y-5">
      <section className="card p-5">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">+ Add to wishlist</h2>
        <form action={actions.addWish} className="grid gap-3 sm:grid-cols-5">
          <div className="sm:col-span-2">
            <label className="label">Title</label>
            <input name="title" required placeholder="See cherry blossoms in Kyoto" className="input" />
          </div>
          <div>
            <label className="label">Type</label>
            <select name="kind" className="input">
              {Object.entries(WISH_KINDS).map(([k, v]) => (
                <option key={k} value={k}>{v.emoji} {v.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Prioritas</label>
            <select name="priority" className="input" defaultValue={2}>
              <option value={1}>High</option>
              <option value={2}>Medium</option>
              <option value={3}>Low</option>
            </select>
          </div>
          <div>
            <label className="label">Target date</label>
            <input name="targetBy" type="date" className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Location</label>
            <input name="location" placeholder="Kyoto, Japan" className="input" />
          </div>
          <div className="sm:col-span-3">
            <label className="label">Notes</label>
            <input name="note" className="input" />
          </div>
          <div className="sm:col-span-5">
            <button className="btn-primary">Save item</button>
          </div>
        </form>
      </section>

      {wishes.length === 0 ? (
        <p className="text-sm text-slate-500">Your wishlist is empty. Add something you would like to experience together.</p>
      ) : (
        Object.entries(grouped).map(([kind, items]) => {
          const meta = WISH_KINDS[kind] || WISH_KINDS.experience;
          return (
            <section key={kind} className="card p-5">
              <h3 className="mb-3 section-title">{meta.emoji} {meta.label}</h3>
              <ul className="divide-y divide-slate-100">
                {items.map((w) => (
                  <li key={w.id} className="flex items-center gap-3 py-3">
                    <form action={actions.toggleWish}>
                      <input type="hidden" name="id" value={w.id} />
                      <button
                        className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                          w.done ? "border-emerald-500 bg-emerald-500 text-white" : "border-slate-300"
                        }`}
                      >
                        {w.done ? "✓" : ""}
                      </button>
                    </form>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={`text-sm font-medium ${w.done ? "text-slate-400 line-through" : "text-slate-900"}`}>
                          {w.title}
                        </p>
                        <span className={`pill ${PRIO[w.priority]?.tone || PRIO[2].tone}`}>{PRIO[w.priority]?.label || "Medium"}</span>
                      </div>
                      <p className="text-xs text-slate-500">
                        {w.location ? `📍 ${w.location}` : ""}
                        {w.location && w.targetBy ? " · " : ""}
                        {w.targetBy ? `🎯 ${new Date(w.targetBy).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}` : ""}
                      </p>
                      {w.note && <p className="mt-0.5 text-sm text-slate-600">{w.note}</p>}
                    </div>
                    <form action={actions.delWish}>
                      <input type="hidden" name="id" value={w.id} />
                      <button className="text-xs text-rose-600 hover:underline">Delete</button>
                    </form>
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </div>
  );
}
