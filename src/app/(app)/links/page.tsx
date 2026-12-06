import { redirect } from "next/navigation";
import { requireSession, requireEditableSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { fmtDate } from "@/lib/fmt";
import PrivateAccessGate from "../PrivateAccessGate";
import { canUsePrivateArea, unlockPrivateArea } from "@/lib/privateAccess";
import { clearPrivateAccess } from "@/lib/vaultAccess";

export default async function LinksPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const session = await requireSession();
  const sp = await searchParams;
  const account = await prisma.user.findUnique({ where: { id: session.userId }, select: { vaultPinHash: true } });
  async function unlock(formData: FormData) {
    "use server";
    await requireEditableSession();
    const current = await requireSession();
    const result = await unlockPrivateArea(current.userId, String(formData.get("pin") || ""));
    if (result !== "ok") redirect(`/links?error=${result}`);
    redirect("/links");
  }
  async function relock() {
    "use server";
    await requireEditableSession();
    await clearPrivateAccess();
    revalidatePath("/links");
  }
  if (!account?.vaultPinHash) return <PrivateAccessGate title="Important Links" hasPin={false} action={unlock} />;
  if (!(await canUsePrivateArea(session.userId))) return <PrivateAccessGate title="Important Links" error={sp.error} action={unlock} />;

  const links = await prisma.importantLink.findMany({ orderBy: [{ category: "asc" }, { createdAt: "desc" }], include: { addedBy: true } });
  const grouped = links.reduce<Record<string, typeof links>>((acc, link) => { (acc[link.category] ||= []).push(link); return acc; }, {});
  async function add(formData: FormData) {
    "use server";
    await requireEditableSession();
    const current = await requireSession();
    if (!(await canUsePrivateArea(current.userId))) redirect("/links?error=locked");
    await prisma.importantLink.create({ data: {
      title: String(formData.get("title")), url: String(formData.get("url")), category: String(formData.get("category") || "Other"),
      note: String(formData.get("note") || "") || null, addedById: current.userId,
    } });
    revalidatePath("/links");
  }
  async function del(formData: FormData) {
    "use server";
    await requireEditableSession();
    const current = await requireSession();
    if (!(await canUsePrivateArea(current.userId))) redirect("/links?error=locked");
    await prisma.importantLink.delete({ where: { id: String(formData.get("id")) } });
    revalidatePath("/links");
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between gap-3">
        <div><h1 className="text-3xl font-bold text-slate-900">🔗 Important Links</h1><p className="mt-1 text-sm text-slate-600">Shared bookmarks for the links you use often.</p></div>
        <form action={relock}><button className="btn-ghost !text-xs">Lock now</button></form>
      </header>
      <section className="card p-5">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Add a link</h2>
        <form action={add} className="grid gap-3 sm:grid-cols-2">
          <div><label className="label">Title</label><input name="title" required className="input" /></div>
          <div><label className="label">URL</label><input name="url" type="url" required placeholder="https://" className="input" /></div>
          <div><label className="label">Category</label><input name="category" required placeholder="Finance / Health / Work / Shopping" className="input" /></div>
          <div><label className="label">Note</label><input name="note" className="input" /></div>
          <div><button className="btn-primary">Save link</button></div>
        </form>
      </section>
      {Object.keys(grouped).length === 0 ? <p className="text-sm text-slate-500">No saved links yet.</p> : Object.entries(grouped).map(([category, items]) => (
        <section key={category} className="card p-5">
          <h3 className="mb-3 section-title">{category}</h3>
          <ul className="divide-y divide-slate-100">{items.map((link) => (
            <li key={link.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <a href={link.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-brand-700 hover:underline">{link.title}</a>
                <p className="truncate text-xs text-slate-500">{link.url}</p>
                {link.note && <p className="text-xs text-slate-600">{link.note}</p>}
                <p className="mt-0.5 text-[10px] text-slate-400">Added by {link.addedBy.emoji} {link.addedBy.name} · {fmtDate(link.createdAt)}</p>
              </div>
              <form action={del}><input type="hidden" name="id" value={link.id} /><button className="text-xs text-rose-600 hover:underline">Delete</button></form>
            </li>
          ))}</ul>
        </section>
      ))}
    </div>
  );
}
