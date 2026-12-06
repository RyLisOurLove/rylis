import Link from "next/link";
import PasswordInput from "@/components/PasswordInput";

export default function PrivateAccessGate({ title, error, hasPin = true, action }: { title: string; error?: string; hasPin?: boolean; action: (formData: FormData) => Promise<void> }) {
  const messages: Record<string, string> = {
    incorrect: "That PIN is incorrect.",
    locked: "Too many incorrect attempts. Try again in 15 minutes.",
    setup: "Set up a private access PIN in Account settings first.",
  };
  return (
    <div className="mx-auto max-w-md space-y-5 pt-8">
      <header className="text-center">
        <div className="mb-3 text-5xl">🔐</div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        <p className="mt-1 text-sm text-slate-600">{hasPin ? "Enter your private access PIN to continue." : "Set up your PIN once to protect this shared space."}</p>
      </header>
      {hasPin && error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-center text-sm text-rose-700">{messages[error] ?? "Unlock was not successful."}</p>}
      {!hasPin ? <section className="card space-y-3 p-5 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-2xl">🛡️</div><p className="text-sm text-slate-600">This looks like your first visit. Create a 6–12 digit PIN in Account settings, then come back here to unlock.</p><Link href="/account" className="btn-primary inline-flex">Set up PIN</Link></section> : <form action={action} className="card space-y-3 p-5">
        <PasswordInput label="Private access PIN" name="pin" inputMode="numeric" pattern="[0-9]{6,12}" minLength={6} maxLength={12} autoComplete="current-password" autoFocus required inputClassName="input text-center text-lg tracking-[0.35em]" />
        <button className="btn-primary w-full">Unlock for 15 minutes</button>
        <p className="text-center text-[11px] text-slate-500">Your PIN is separate from your account password.</p>
        <p className="text-center text-[11px] text-slate-500">Need to change your PIN? <Link href="/account" className="font-medium text-brand-700 hover:underline">Account settings</Link>.</p>
      </form>}
    </div>
  );
}
