import { requireSession, requireEditableSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { fmtDate, idr, monthKey, toInputDate } from "@/lib/fmt";
import { revalidatePath } from "next/cache";

export default async function LegacyFinancialTracking() {
  await requireSession();
  const mk = monthKey(new Date());
  const startOfMonth = new Date(`${mk}-01T00:00:00`);

  const [txns, budgets, goals, allTxns] = await Promise.all([
    prisma.transaction.findMany({
      where: { date: { gte: startOfMonth } },
      orderBy: { date: "desc" },
      include: { user: true },
    }),
    prisma.budget.findMany({ where: { month: mk }, orderBy: { category: "asc" } }),
    prisma.financialGoal.findMany({ orderBy: { createdAt: "desc" } }),
    prisma.transaction.findMany({ orderBy: { date: "desc" }, take: 20, include: { user: true } }),
  ]);

  // budget spending by category this month
  const spentByCat = txns
    .filter((t) => t.kind === "expense")
    .reduce<Record<string, number>>((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {});

  async function addTxn(formData: FormData) {
    "use server";
    await requireEditableSession();
    const ss = await requireSession();
    await prisma.transaction.create({
      data: {
        userId: ss.userId,
        date: new Date(String(formData.get("date"))),
        kind: String(formData.get("kind")),
        category: String(formData.get("category")),
        amount: Number(formData.get("amount")),
        description: String(formData.get("description")),
        account: String(formData.get("account") || "") || null,
      },
    });
    revalidatePath("/finansial");
  }
  async function addBudget(formData: FormData) {
    "use server";
    await requireEditableSession();
    const month = String(formData.get("month"));
    const category = String(formData.get("category"));
    const limit = Number(formData.get("limit"));
    await prisma.budget.upsert({
      where: { month_category: { month, category } },
      update: { limit },
      create: { month, category, limit },
    });
    revalidatePath("/finansial");
  }
  async function delBudget(formData: FormData) {
    "use server";
    await requireEditableSession();
    await prisma.budget.delete({ where: { id: String(formData.get("id")) } });
    revalidatePath("/finansial");
  }
  async function addGoal(formData: FormData) {
    "use server";
    await requireEditableSession();
    await prisma.financialGoal.create({
      data: {
        title: String(formData.get("title")),
        targetAmt: Number(formData.get("targetAmt")),
        currentAmt: Number(formData.get("currentAmt") || 0),
        deadline: formData.get("deadline") ? new Date(String(formData.get("deadline"))) : null,
        note: String(formData.get("note") || "") || null,
      },
    });
    revalidatePath("/finansial");
  }
  async function updateGoal(formData: FormData) {
    "use server";
    await requireEditableSession();
    await prisma.financialGoal.update({
      where: { id: String(formData.get("id")) },
      data: { currentAmt: Number(formData.get("currentAmt")) },
    });
    revalidatePath("/finansial");
  }

  return (
    <div className="space-y-6">
      <h2 className="text-lg font-semibold text-slate-900">Existing transactions, budgets & goals</h2>

      {/* Add transaction */}
      <section className="card p-5">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">➕ Log a transaction</h2>
        <form action={addTxn} className="grid gap-3 sm:grid-cols-4">
          <div>
            <label className="label">Date</label>
            <input type="date" name="date" defaultValue={toInputDate(new Date())} required className="input" />
          </div>
          <div>
            <label className="label">Type</label>
            <select name="kind" className="input">
              <option value="expense">Pengeluaran</option>
              <option value="income">Pemasukan</option>
            </select>
          </div>
          <div>
            <label className="label">Category</label>
            <input name="category" required placeholder="Food / Transport / Salary" className="input" />
          </div>
          <div>
            <label className="label">Amount (IDR)</label>
            <input type="number" name="amount" min={1} required className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Description</label>
            <input name="description" required className="input" />
          </div>
          <div>
            <label className="label">Account</label>
            <input name="account" placeholder="Bank / Cash / e-wallet" className="input" />
          </div>
          <div className="flex items-end">
            <button className="btn-primary w-full">Save transaction</button>
          </div>
        </form>
      </section>

      {/* Budget */}
      <section className="card p-5">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">📊 Budget · {mk}</h2>
        <form action={addBudget} className="mb-4 grid gap-3 sm:grid-cols-4">
          <input type="hidden" name="month" value={mk} />
          <div className="sm:col-span-2">
            <label className="label">Category</label>
            <input name="category" required placeholder="Food" className="input" />
          </div>
          <div>
            <label className="label">Limit (IDR)</label>
            <input type="number" name="limit" required className="input" />
          </div>
          <div className="flex items-end">
            <button className="btn-primary w-full">Set</button>
          </div>
        </form>

        {budgets.length === 0 ? (
          <p className="text-sm text-slate-500">No budgets yet. Add your main categories to get started.</p>
        ) : (
          <ul className="space-y-3">
            {budgets.map((b) => {
              const spent = spentByCat[b.category] || 0;
              const pct = Math.min(100, Math.round((spent / b.limit) * 100));
              const over = spent > b.limit;
              return (
                <li key={b.id}>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-slate-800">{b.category}</span>
                    <span className="flex items-center gap-2">
                      <span className={over ? "text-rose-600 font-semibold" : "text-slate-600"}>
                        {idr(spent)} / {idr(b.limit)} ({pct}%)
                      </span>
                      <form action={delBudget}>
                        <input type="hidden" name="id" value={b.id} />
                        <button className="text-slate-300 transition hover:text-rose-500" title="Delete budget" aria-label={`Delete budget ${b.category}`}>
                          ✕
                        </button>
                      </form>
                    </span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full ${over ? "bg-rose-500" : pct >= 80 ? "bg-amber-500" : "bg-emerald-500"}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Goals */}
      <section className="card p-5">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">🎯 Financial Goals</h2>
        <form action={addGoal} className="mb-4 grid gap-3 sm:grid-cols-4">
          <div className="sm:col-span-2">
            <label className="label">Goal</label>
            <input name="title" required placeholder="Home down payment" className="input" />
          </div>
          <div>
            <label className="label">Target (IDR)</label>
            <input type="number" name="targetAmt" required className="input" />
          </div>
          <div>
            <label className="label">Current amount</label>
            <input type="number" name="currentAmt" defaultValue={0} className="input" />
          </div>
          <div>
            <label className="label">Deadline</label>
            <input type="date" name="deadline" className="input" />
          </div>
          <div className="sm:col-span-2">
            <label className="label">Notes</label>
            <input name="note" className="input" />
          </div>
          <div className="flex items-end">
            <button className="btn-primary w-full">Add goal</button>
          </div>
        </form>

        <ul className="space-y-4">
          {goals.map((g) => {
            const pct = Math.min(100, Math.round((g.currentAmt / g.targetAmt) * 100));
            return (
              <li key={g.id}>
                <div className="flex items-center justify-between text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">{g.title}</p>
                    <p className="text-xs text-slate-500">
                      {idr(g.currentAmt)} / {idr(g.targetAmt)} ({pct}%)
                      {g.deadline ? ` · target ${fmtDate(g.deadline)}` : ""}
                    </p>
                  </div>
                  <form action={updateGoal} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={g.id} />
                    <input type="number" name="currentAmt" defaultValue={g.currentAmt} className="input !w-32 !py-1 text-right" />
                    <button className="btn-ghost !py-1 !text-xs">Update</button>
                  </form>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full bg-gradient-to-r from-brand-400 to-violet-500" style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Recent Txns */}
      <section className="card p-5">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">Recent transactions</h2>
        {allTxns.length === 0 ? (
          <p className="text-sm text-slate-500">No transactions yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {allTxns.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2.5">
                <span className={`flex h-8 w-8 items-center justify-center rounded-full ${t.kind === "income" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"}`}>
                  {t.kind === "income" ? "↓" : "↑"}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-900">{t.description}</p>
                  <p className="text-xs text-slate-500">
                    {fmtDate(t.date)} · {t.category}
                    {t.account ? ` · ${t.account}` : ""} · {t.user.emoji} {t.user.name}
                  </p>
                </div>
                <span className={`text-sm font-semibold ${t.kind === "income" ? "text-emerald-700" : "text-rose-700"}`}>
                  {t.kind === "income" ? "+" : "-"}{idr(t.amount)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function ProjItem({
  label, value, hint, tone,
}: {
  label: string; value: string; hint?: string; tone?: "good" | "bad";
}) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p
        className={`mt-1 text-lg font-bold ${
          tone === "good" ? "text-emerald-700" : tone === "bad" ? "text-rose-700" : "text-slate-900"
        }`}
      >
        {value}
      </p>
      {hint && <p className="text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone: "emerald" | "rose" | "violet" }) {
  const map = {
    emerald: "from-emerald-100 to-teal-50 text-emerald-800",
    rose: "from-rose-100 to-pink-50 text-rose-800",
    violet: "from-violet-100 to-fuchsia-50 text-violet-800",
  } as const;
  return (
    <div className={`rounded-2xl border border-slate-200 bg-gradient-to-br ${map[tone]} p-4`}>
      <p className="text-[11px] uppercase tracking-wider opacity-80">{label}</p>
      <p className="mt-1 text-xl font-bold">{value}</p>
    </div>
  );
}
