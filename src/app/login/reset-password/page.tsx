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
    setup: "Recovery is not configured. A RyLis owner must set RYLIS_PASSWORD_RESET_CODE in the server environment.",
    code: "The recovery code is incorrect.",
    password: "Use at least 12 characters, no more than 72 UTF-8 bytes, and matching passwords.",
  };

  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="card w-full max-w-md p-7">
        <a href="/login" className="text-xs font-medium text-brand-700 hover:underline">← Back to sign in</a>
        <h1 className="mt-4 text-2xl font-bold text-slate-900">Reset your password</h1>
        <p className="mt-1 text-sm text-slate-600">Enter your account ID, RyLis recovery code, and a new password.</p>
        {params.error && <p role="alert" className="mt-4 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{errorText[params.error] ?? "Password reset was not successful."}</p>}
        {!resetEnabled ? (
          <div className="mt-5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3 text-sm text-amber-900">
            <p className="font-semibold">Password recovery is not enabled.</p>
            <p className="mt-1">A RyLis owner must configure a recovery code in hosting before this form can be used. Your password has not been changed.</p>
          </div>
        ) : <form action={resetPassword} className="mt-5 space-y-3">
          <label className="label block">Account ID
            <input name="loginId" placeholder="ryan or lisa" autoComplete="username" required className="input mt-1" />
          </label>
          <label className="label block">Recovery code
            <input name="recoveryCode" type="password" autoComplete="off" required className="input mt-1" />
          </label>
          <label className="label block">New password
            <input name="newPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} required className="input mt-1" />
          </label>
          <label className="label block">Confirm new password
            <input name="confirmPassword" type="password" autoComplete="new-password" minLength={12} maxLength={72} required className="input mt-1" />
          </label>
          <button className="btn-primary w-full">Set new password</button>
        </form>}
      </div>
    </main>
  );
}
