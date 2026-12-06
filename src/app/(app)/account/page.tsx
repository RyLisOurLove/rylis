import Link from "next/link";
import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { destroySession, requireSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { clearPrivateAccess } from "@/lib/vaultAccess";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ error?: string; saved?: string }> }) {
  const session = await requireSession();
  const params = await searchParams;
  const user = await prisma.user.findUnique({ where: { id: session.userId }, select: { passwordHash: true, vaultPinHash: true } });

  async function changePassword(formData: FormData) {
    "use server";
    const current = await requireSession();
    const currentPassword = String(formData.get("currentPassword") || "");
    const newPassword = String(formData.get("newPassword") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");
    if (newPassword.length < 12 || Buffer.byteLength(newPassword, "utf8") > 72) redirect("/account?error=password-length");
    if (newPassword !== confirmPassword) redirect("/account?error=password-match");
    const account = await prisma.user.findUnique({ where: { id: current.userId } });
    if (!account || !(await bcrypt.compare(currentPassword, account.passwordHash))) redirect("/account?error=password-current");
    if (await bcrypt.compare(newPassword, account.passwordHash)) redirect("/account?error=password-same");
    await prisma.user.update({ where: { id: account.id }, data: { passwordHash: await bcrypt.hash(newPassword, 12), sessionVersion: { increment: 1 } } });
    revalidatePath("/");
    await clearPrivateAccess();
    await destroySession();
    redirect("/login?changed=1");
  }

  async function setVaultPin(formData: FormData) {
    "use server";
    const current = await requireSession();
    const password = String(formData.get("password") || "");
    const pin = String(formData.get("pin") || "");
    const confirmPin = String(formData.get("confirmPin") || "");
    const account = await prisma.user.findUnique({ where: { id: current.userId } });
    if (!account || !(await bcrypt.compare(password, account.passwordHash))) redirect("/account?error=pin-password");
    if (!/^\d{6,12}$/.test(pin)) redirect("/account?error=pin-format");
    if (pin !== confirmPin) redirect("/account?error=pin-match");
    await prisma.user.update({ where: { id: current.userId }, data: { vaultPinHash: await bcrypt.hash(pin, 12), vaultPinFailures: 0, vaultLockedUntil: null } });
    await clearPrivateAccess();
    revalidatePath("/account");
    redirect("/account?saved=pin");
  }

  async function logout() {
    "use server";
    await clearPrivateAccess();
    await destroySession();
    redirect("/login");
  }

  const errors: Record<string, string> = {
    "password-current": "The current password is incorrect.",
    "password-length": "Use a new password with at least 12 characters and at most 72 UTF-8 bytes.",
    "password-match": "The password confirmation does not match.",
    "password-same": "Choose a password you have not used before.",
    "pin-password": "The account password is incorrect.",
    "pin-format": "Use a PIN with 6 to 12 digits.",
    "pin-match": "The PIN confirmation does not match.",
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Account settings</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">⚙️ {session.emoji} {session.name}</h1>
        <p className="mt-1 text-sm text-slate-600">Manage your sign-in, private access PIN, and connected tools.</p>
      </header>
      {params.error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{errors[params.error] ?? "The change could not be saved."}</p>}
      {params.saved === "pin" && <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">Your private access PIN has been saved.</p>}

      <section className="card p-5">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Change password</h2>
        <form action={changePassword} className="space-y-3">
          <label className="label block">Current password<input name="currentPassword" type="password" autoComplete="current-password" required className="input mt-1" /></label>
          <label className="label block">New password<input name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} required className="input mt-1" /></label>
          <label className="label block">Confirm new password<input name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} required className="input mt-1" /></label>
          <p className="text-xs text-slate-500">Use at least 12 characters. A long passphrase is easier to remember.</p>
          <button className="btn-primary">Save password</button>
        </form>
        <p className="mt-3 text-xs text-slate-500">Locked out? Visit <Link href="/login/reset-password" className="font-medium text-brand-700 hover:underline">password recovery</Link>.</p>
      </section>

      <section className="card p-5">
        <div className="mb-2 flex items-center gap-2"><span>🔐</span><h2 className="text-lg font-semibold text-slate-900">Private access PIN</h2></div>
        <p className="mb-4 text-sm text-slate-600">Use a separate PIN to open Important Links and Account Vault. The unlock lasts 15 minutes on this device and locks after five incorrect attempts.</p>
        <form action={setVaultPin} className="grid gap-3 sm:grid-cols-2">
          <label className="label block sm:col-span-2">Confirm your account password<input name="password" type="password" autoComplete="current-password" required className="input mt-1" /></label>
          <label className="label block">New PIN<input name="pin" type="password" inputMode="numeric" pattern="[0-9]{6,12}" minLength={6} maxLength={12} autoComplete="new-password" required className="input mt-1" /></label>
          <label className="label block">Confirm PIN<input name="confirmPin" type="password" inputMode="numeric" pattern="[0-9]{6,12}" minLength={6} maxLength={12} autoComplete="new-password" required className="input mt-1" /></label>
          <div className="sm:col-span-2"><button className="btn-primary">{user?.vaultPinHash ? "Update PIN" : "Set up PIN"}</button></div>
        </form>
      </section>

      {session.loginId === "ryan" && (
        <section className="card flex items-center justify-between gap-3 p-5">
          <div><h2 className="font-semibold text-slate-900">🤖 Agent Setup</h2><p className="mt-1 text-sm text-slate-600">Connect and manage RyLis agent tokens.</p></div>
          <Link href="/agent" className="btn-ghost shrink-0">Open setup →</Link>
        </section>
      )}

      <section className="card flex items-center justify-between gap-3 p-5">
        <div><h2 className="font-semibold text-slate-900">Sign out</h2><p className="mt-1 text-sm text-slate-600">End this session on the current device.</p></div>
        <form action={logout}><button className="btn-ghost !text-rose-600">Sign out</button></form>
      </section>
    </div>
  );
}
