import { redirect } from "next/navigation";
import { requireSession, requireEditableSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import VaultList from "./VaultList";
import PrivateAccessGate from "../PrivateAccessGate";
import { canUsePrivateArea, unlockPrivateArea } from "@/lib/privateAccess";
import { clearPrivateAccess } from "@/lib/vaultAccess";
import PasswordInput from "@/components/PasswordInput";

export default async function VaultPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const session = await requireSession();
  const sp = await searchParams;
  const account = await prisma.user.findUnique({ where: { id: session.userId }, select: { vaultPinHash: true } });

  async function unlock(formData: FormData) {
    "use server";
    await requireEditableSession();
    const current = await requireSession();
    const result = await unlockPrivateArea(current.userId, String(formData.get("pin") || ""));
    if (result !== "ok") redirect(`/vault?error=${result}`);
    redirect("/vault");
  }
  async function relock() {
    "use server";
    await requireEditableSession();
    await clearPrivateAccess();
    revalidatePath("/vault");
  }

  if (!account?.vaultPinHash) return <PrivateAccessGate title="Account Vault" hasPin={false} action={unlock} />;
  if (!(await canUsePrivateArea(session.userId))) return <PrivateAccessGate title="Account Vault" error={sp.error} action={unlock} />;

  const entries = await prisma.vaultEntry.findMany({ orderBy: { label: "asc" }, include: { addedBy: true } });
  async function add(formData: FormData) {
    "use server";
    await requireEditableSession();
    const current = await requireSession();
    if (!(await canUsePrivateArea(current.userId))) redirect("/vault?error=locked");
    await prisma.vaultEntry.create({ data: {
      label: String(formData.get("label")), username: String(formData.get("username")), password: String(formData.get("password")),
      url: String(formData.get("url") || "") || null, note: String(formData.get("note") || "") || null, addedById: current.userId,
    } });
    revalidatePath("/vault");
  }
  async function del(formData: FormData) {
    "use server";
    await requireEditableSession();
    const current = await requireSession();
    if (!(await canUsePrivateArea(current.userId))) redirect("/vault?error=locked");
    await prisma.vaultEntry.delete({ where: { id: String(formData.get("id")) } });
    revalidatePath("/vault");
  }

  return (
    <div className="space-y-6">
      <header className="flex items-center justify-between">
        <div><h1 className="text-3xl font-bold text-slate-900">🔐 Account Vault</h1><p className="mt-1 text-sm text-slate-600">Shared account credentials — unlocked for 15 minutes.</p></div>
        <form action={relock}><button className="btn-ghost !text-xs">Lock now</button></form>
      </header>
      <section className="card p-5">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Add account</h2>
        <form action={add} className="grid gap-3 sm:grid-cols-2">
          <div><label className="label">Label</label><input name="label" required placeholder="Streaming / Home Wi-Fi" className="input" /></div>
          <div><label className="label">URL</label><input name="url" placeholder="https://" className="input" /></div>
          <div><label className="label">Username / Email</label><input name="username" required className="input" /></div>
          <PasswordInput label="Password" name="password" required autoComplete="new-password" />
          <div className="sm:col-span-2"><label className="label">Note</label><input name="note" className="input" /></div>
          <div><button className="btn-primary">Save account</button></div>
        </form>
      </section>
      <VaultList entries={entries.map((entry) => ({ id: entry.id, label: entry.label, username: entry.username, password: entry.password, url: entry.url, note: entry.note, addedByName: `${entry.addedBy.emoji} ${entry.addedBy.name}` }))} onDelete={del} />
    </div>
  );
}
