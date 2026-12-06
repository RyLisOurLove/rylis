import { requireSession, requireEditableSession } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { revalidatePath } from "next/cache";
import { fmtDate } from "@/lib/fmt";

export default async function PhasePage() {
  await requireSession();

  const [active, history] = await Promise.all([
    prisma.lifePhase.findFirst({ where: { active: true } }),
    prisma.lifePhase.findMany({
      where: { active: false },
      orderBy: { startedAt: "desc" },
      take: 10,
    }),
  ]);

  async function setPhase(formData: FormData) {
    "use server";
    await requireEditableSession();
    await requireSession();
    // End all active phases
    await prisma.lifePhase.updateMany({
      where: { active: true },
      data: { active: false, endedAt: new Date() },
    });
    await prisma.lifePhase.create({
      data: {
        name: String(formData.get("name")),
        active: true,
        situation: String(formData.get("situation") || ""),
        currentWork: String(formData.get("currentWork") || ""),
        goals: String(formData.get("goals") || ""),
        constraints: String(formData.get("constraints") || ""),
        energyLevel: String(formData.get("energyLevel") || "medium"),
        incomeTargetIdr: formData.get("incomeTargetIdr") ? Number(formData.get("incomeTargetIdr")) : null,
        incomeFloorIdr: formData.get("incomeFloorIdr") ? Number(formData.get("incomeFloorIdr")) : null,
        fixedIncomeIdr: formData.get("fixedIncomeIdr") ? Number(formData.get("fixedIncomeIdr")) : null,
        notes: String(formData.get("notes") || "") || null,
      },
    });
    revalidatePath("/phase");
    revalidatePath("/");
    revalidatePath("/today");
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold text-slate-900">🌊 Life Phase</h1>
        <p className="mt-1 text-sm text-slate-600">
          This describes the season of life you are in. Agent suggestions for priorities, schedules, and focus
          use this context. Update it whenever circumstances change significantly.
        </p>
      </header>

      {active && (
        <section className="card overflow-hidden">
          <div className="bg-gradient-to-r from-brand-100 to-violet-100 px-5 py-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] uppercase tracking-wider text-brand-700">Current phase</p>
                <h2 className="text-2xl font-bold text-slate-900">{active.name}</h2>
                <p className="text-xs text-slate-600">Started {fmtDate(active.startedAt)} · energy {active.energyLevel}</p>
              </div>
            </div>
          </div>
          <div className="grid gap-4 p-5 sm:grid-cols-2">
            <Field label="Situation" value={active.situation} />
            <Field label="Current work" value={active.currentWork} />
            <Field label="Goals for this phase" value={active.goals} />
            <Field label="Constraints / non-negotiable" value={active.constraints} />
            {active.fixedIncomeIdr && (
              <Field label="Current fixed income" value={`Rp ${active.fixedIncomeIdr.toLocaleString("id-ID")}`} />
            )}
            {active.incomeTargetIdr && (
              <Field label="Monthly income target" value={`Rp ${active.incomeTargetIdr.toLocaleString("id-ID")}`} />
            )}
            {active.incomeFloorIdr && (
              <Field label="Minimum income" value={`Rp ${active.incomeFloorIdr.toLocaleString("id-ID")}`} />
            )}
            {active.notes && <Field label="Notes" value={active.notes} />}
          </div>
        </section>
      )}

      <section className="card p-5">
        <h2 className="mb-3 text-lg font-semibold text-slate-900">
          {active ? "Move to a new phase" : "Start your first phase"}
        </h2>
        <p className="mb-4 text-xs text-slate-500">
          Start a new phase after a major change: a new job, a significant income shift, or a different season
          such as preparing for marriage, parenting, or rebuilding.
        </p>
        <form action={setPhase} className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="label">Phase name</label>
            <input
              name="name"
              required
              placeholder="Example: Bridging — finding side work after losing a retainer client"
              className="input"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="label">Current situation</label>
            <textarea
              name="situation"
              rows={3}
              placeholder="Example: One of my main jobs ended in May. Income is down 60%. We have two months of savings. Lisa is still studying psychology and cannot earn much yet."
              className="input"
            />
          </div>

          <div>
            <label className="label">Current work / projects</label>
            <textarea
              name="currentWork"
              rows={3}
              placeholder="Example:
- Creative agency (~20 hours/week, 3 retainer clients)
- Freelance video editing (~5 hours/week, on demand)"
              className="input"
            />
          </div>

          <div>
            <label className="label">Goals for this phase (top 3–5)</label>
            <textarea
              name="goals"
              rows={3}
              placeholder="Example:
1. Replace lost income within 60 days
2. Launch one digital product (Notion template)
3. Build an email list of 200 subscribers"
              className="input"
            />
          </div>

          <div>
            <label className="label">Constraints / non-negotiables</label>
            <textarea
              name="constraints"
              rows={3}
              placeholder="Example:
- Family altar on Tuesday evening
- Quiet time at 6:00 AM
- Lisa is off on Saturdays
- Limit screen time to six hours/day"
              className="input"
            />
          </div>

          <div>
            <label className="label">Baseline energy level</label>
            <select name="energyLevel" defaultValue="medium" className="input">
              <option value="high">High — can take on demanding work</option>
              <option value="medium">Medium — steady, normal pace</option>
              <option value="low">Low — recovery mode, limit commitments</option>
            </select>
          </div>

          <div>
            <label className="label">Current fixed income (IDR/month)</label>
            <input type="number" name="fixedIncomeIdr" placeholder="4500000" className="input" />
          </div>

          <div>
            <label className="label">Monthly income target (IDR)</label>
            <input type="number" name="incomeTargetIdr" placeholder="15000000" className="input" />
          </div>

          <div>
            <label className="label">Income floor (minimum needed)</label>
            <input type="number" name="incomeFloorIdr" placeholder="8000000" className="input" />
          </div>

          <div className="sm:col-span-2">
            <label className="label">Additional notes</label>
            <textarea name="notes" rows={2} className="input" />
          </div>

          <div className="sm:col-span-2">
            <button className="btn-primary">
              {active ? "Start new phase (current phase will be archived)" : "Set current phase"}
            </button>
          </div>
        </form>
      </section>

      {history.length > 0 && (
        <section className="card p-5">
          <h2 className="mb-3 text-lg font-semibold text-slate-900">Phase history</h2>
          <ul className="divide-y divide-slate-100">
            {history.map((p) => (
              <li key={p.id} className="py-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold text-slate-900">{p.name}</p>
                  <span className="text-xs text-slate-500">
                    {fmtDate(p.startedAt)} → {p.endedAt ? fmtDate(p.endedAt) : "—"}
                  </span>
                </div>
                {p.situation && <p className="mt-1 text-xs text-slate-600 line-clamp-2">{p.situation}</p>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{label}</p>
      <p className="mt-1 whitespace-pre-wrap text-sm text-slate-800">{value || "—"}</p>
    </div>
  );
}
