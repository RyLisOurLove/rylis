import { redirect } from "next/navigation";
import { timingSafeEqual } from "node:crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { getSession } from "@/lib/session";

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (await getSession()) redirect("/");
  const params = await searchParams;
  const resetEnabled = (process.env.RYLIS_PASSWORD_RESET_CODE ?? "").length >= 32;

  async function resetPassword(formData: FormData) {
    "use server";
    const expected = process.env.RYLIS_PASSWORD_RESET_CODE ?? "";
    if (expected.length < 32) redirect("/login/reset-password?error=setup");

    const submitted = String(formData.get("recoveryCode") || "");
    const submittedBytes = Buffer.from(submitted, "utf8");
    const expectedBytes = Buffer.from(expected, "utf8");
    if (submittedBytes.length !== expectedBytes.length || !timingSafeEqual(submittedBytes, expectedBytes)) {
      redirect("/login/reset-password?error=code");
    }

    const loginId = String(formData.get("loginId") || "").toLowerCase().trim();
    const newPassword = String(formData.get("newPassword") || "");
    const confirmPassword = String(formData.get("confirmPassword") || "");
    if (newPassword.length < 12 || Buffer.byteLength(newPassword, "utf8") > 72 || newPassword !== confirmPassword) {
      redirect("/login/reset-password?error=password");
    }

    const user = await prisma.user.findUnique({ where: { loginId } });
    if (user) {
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: await bcrypt.hash(newPassword, 12), sessionVersion: { increment: 1 } },
      });
    }
    // Same outcome whether the login ID exists or not, to avoid account discovery.
    redirect("/login?reset=1");
  }

  const errorText: Record<string, string> = {
    setup: "Pemulihan belum disiapkan. Pemilik RyLis perlu mengatur RYLIS_PASSWORD_RESET_CODE di environment server.",
    code: "Kode pemulihan tidak cocok.",
    password: "Kata sandi harus minimal 12 karakter, maksimal 72 byte UTF-8, dan konfirmasinya harus sama.",
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="card w-full max-w-md p-7">
        <a href="/login" className="text-xs font-medium text-brand-700 hover:underline">← Kembali ke login</a>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Pulihkan kata sandi</h1>
        <p className="mt-1 text-sm text-slate-600">Masukkan ID akun, kode pemulihan RyLis, dan kata sandi baru.</p>
        {params.error && <p role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{errorText[params.error] ?? "Pemulihan belum berhasil."}</p>}
        {!resetEnabled ? (
          <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-900">
            <p className="font-semibold">Pemulihan kata sandi belum diaktifkan.</p>
            <p className="mt-1">Pemilik RyLis perlu menyiapkan kode pemulihan di hosting sebelum formulir ini dapat digunakan. Kata sandi belum diubah.</p>
          </div>
        ) : <form action={resetPassword} className="mt-5 space-y-3">
          <label className="label block">Login ID
            <input name="loginId" placeholder="ryan atau lisa" autoComplete="username" required className="input mt-1" />
          </label>
          <label className="label block">Kode pemulihan
            <input name="recoveryCode" type="password" autoComplete="off" required className="input mt-1" />
          </label>
          <label className="label block">Kata sandi baru
            <input name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} required className="input mt-1" />
          </label>
          <label className="label block">Ulangi kata sandi baru
            <input name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} required className="input mt-1" />
          </label>
          <button className="btn-primary w-full">Simpan kata sandi baru</button>
        </form>}
      </div>
    </main>
  );
}
