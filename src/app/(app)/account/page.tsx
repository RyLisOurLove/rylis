import { redirect } from "next/navigation";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";
import { destroySession, requireSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export default async function AccountPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const session = await requireSession();
  const params = await searchParams;

  async function changePassword(formData: FormData) {
    "use server";
    const current = await requireSession();
    const currentPassword = String(formData.get("currentPassword") || "");
    const newPassword = String(formData.get("newPassword") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");
    if (newPassword.length < 12 || Buffer.byteLength(newPassword, "utf8") > 72) redirect("/account?error=length");
    if (newPassword !== confirmPassword) redirect("/account?error=match");

    const user = await prisma.user.findUnique({ where: { id: current.userId } });
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) redirect("/account?error=current");
    if (await bcrypt.compare(newPassword, user.passwordHash)) redirect("/account?error=same");

    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await bcrypt.hash(newPassword, 12), sessionVersion: { increment: 1 } },
    });
    revalidatePath("/");
    await destroySession();
    redirect("/login?changed=1");
  }

  const errorText: Record<string, string> = {
    current: "Kata sandi saat ini tidak cocok.",
    length: "Gunakan kata sandi baru minimal 12 karakter dan maksimal 72 byte UTF-8.",
    match: "Konfirmasi kata sandi belum cocok.",
    same: "Pilih kata sandi baru yang berbeda.",
  };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">Akun @{session.loginId}</p>
        <h1 className="mt-1 text-3xl font-bold text-slate-900">🔑 Keamanan Akun</h1>
        <p className="mt-1 text-sm text-slate-600">Ganti kata sandi akunmu. Setelah disimpan, semua sesi RyLis akan diminta masuk kembali.</p>
      </header>

      <section className="card p-5">
        <h2 className="mb-4 text-lg font-semibold text-slate-900">Ganti kata sandi</h2>
        {params.error && <p role="alert" className="mb-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{errorText[params.error] ?? "Perubahan belum berhasil."}</p>}
        <form action={changePassword} className="space-y-3">
          <label className="label block">Kata sandi saat ini
            <input name="currentPassword" type="password" autoComplete="current-password" required className="input mt-1" />
          </label>
          <label className="label block">Kata sandi baru
            <input name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} required className="input mt-1" />
          </label>
          <label className="label block">Ulangi kata sandi baru
            <input name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} required className="input mt-1" />
          </label>
          <p className="text-xs text-slate-500">Minimal 12 karakter. Frasa sandi panjang mudah diingat; maksimum 72 byte UTF-8.</p>
          <button className="btn-primary">Simpan kata sandi</button>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
        <h2 className="font-semibold text-slate-800">Terkunci dari akun?</h2>
        <p className="mt-1">Pakai halaman <a href="/login/reset-password" className="font-medium text-brand-700 hover:underline">pemulihan kata sandi</a> dengan kode pemulihan RyLis.</p>
      </section>
    </div>
  );
}
