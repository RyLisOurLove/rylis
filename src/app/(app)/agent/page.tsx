import { requireSession, requireEditableSession } from "@/lib/session";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { generateAgentToken } from "@/lib/agentAuth";
import { fmtDate } from "@/lib/fmt";
import AgentInstructions from "./AgentInstructions";
import { headers } from "next/headers";

export default async function AgentPage() {
  const s = await requireSession();
  if (s.loginId !== "ryan") redirect("/account");
  const tokens = await prisma.agentToken.findMany({
    where: { userId: s.userId },
    orderBy: { createdAt: "desc" },
  });

  // Detect base URL for instructions.
  const h = await headers();
  const host = h.get("host") || "your-rylis-url.vercel.app";
  const proto = host.includes("localhost") ? "http" : "https";
  const baseUrl = `${proto}://${host}`;

  async function createToken(formData: FormData) {
    "use server";
    await requireEditableSession();
    const ss = await requireSession();
    if (ss.loginId !== "ryan") redirect("/account");
    const label = String(formData.get("label") || "Untitled");
    await prisma.agentToken.create({
      data: {
        userId: ss.userId,
        label,
        token: generateAgentToken(),
      },
    });
    revalidatePath("/agent");
  }
  async function revokeToken(formData: FormData) {
    "use server";
    await requireEditableSession();
    const ss = await requireSession();
    if (ss.loginId !== "ryan") redirect("/account");
    const id = String(formData.get("id"));
    await prisma.agentToken.deleteMany({ where: { id, userId: ss.userId } });
    revalidatePath("/agent");
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">🤖 Agent Setup</h1>
        <p className="mt-1 text-sm text-slate-600">
          Connect RyLis to <strong>Claude.ai</strong> (Pro, Max, and Free tiers are supported).
          Once connected, Claude can answer questions using your RyLis data in real time.
        </p>
      </header>

      <section className="card p-5">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">🔑 Active tokens</h2>
        <p className="mb-4 text-xs text-slate-500">
          Create one token per device or app. Revoke it if a device is lost or you suspect it was exposed.
        </p>

        <form action={createToken} className="mb-4 flex gap-2">
          <input
            name="label"
            required
            placeholder="Example: Claude.ai Web, Claude Desktop, Ryan’s phone"
            className="input flex-1"
          />
          <button className="btn-primary">+ Create token</button>
        </form>

        {tokens.length === 0 ? (
          <p className="text-sm text-slate-500">No tokens yet. Create one to get started.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {tokens.map((t) => (
              <li key={t.id} className="py-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900">{t.label}</p>
                    <p className="text-[11px] text-slate-500">
                      Created {fmtDate(t.createdAt)}
                      {t.lastUsedAt && ` · last used ${fmtDate(t.lastUsedAt)}`}
                    </p>
                    <code className="mt-2 block break-all rounded bg-slate-100 px-2 py-1.5 font-mono text-[11px] text-slate-700">
                      {t.token}
                    </code>
                  </div>
                  <form action={revokeToken}>
                    <input type="hidden" name="id" value={t.id} />
                    <button className="text-xs text-rose-600 hover:underline">Revoke</button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <AgentInstructions baseUrl={baseUrl} userName={s.name} userEmoji={s.emoji} />
    </div>
  );
}
