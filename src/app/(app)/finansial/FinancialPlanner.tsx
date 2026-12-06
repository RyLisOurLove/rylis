"use client";

import { FormEvent, ReactNode, useCallback, useEffect, useMemo, useState } from "react";

type CashItem = { id: string; name: string; type: string; category: string; amount: number; owner: string };
type Asset = { id: string; name: string; kind: string; value: number; owner: string; costBasis: number | null; acquiredAt: string | null; note: string | null };
type Debt = { id: string; name: string; kind: string; balance: number; owner: string; note: string | null };
type Tax = { id: string; title: string; kind: string; taxpayer: string; taxYear: number | null; dueDate: string; amount: number | null; paid: boolean; notes: string | null };
type Data = { items: CashItem[]; assets: Asset[]; debts: Debt[]; taxes: Tax[]; tithePercent: number };
type Tab = "cashflow" | "net-worth" | "tax";

const idr = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(n);
const assetTypes = [["cash", "Cash & bank"], ["investment", "Investment"], ["property", "Property"], ["vehicle", "Vehicle"], ["business", "Business"], ["receivable", "Receivable"], ["other", "Other"]];
const debtTypes = [["credit_card", "Credit card"], ["personal_loan", "Personal loan"], ["mortgage", "Mortgage"], ["business_loan", "Business loan"], ["other", "Other"]];
const taxTypes = ["PPh 21", "PPh 23/26", "PPh Final", "PPh 25", "PPh 29", "Annual SPT", "Other"];
const ownerName = (owner: string) => owner === "ryan" ? "Ryan" : owner === "lisa" ? "Lisa" : "Both";
const dateInput = (value: Date) => `${value.getFullYear()}-${String(value.getMonth()+1).padStart(2,"0")}-${String(value.getDate()).padStart(2,"0")}`;
const today = dateInput(new Date());

export default function FinancialPlanner({ readOnly = false, extra }: { readOnly?: boolean; extra?: ReactNode }) {
  const [tab, setTab] = useState<Tab>("cashflow");
  const [data, setData] = useState<Data>({ items: [], assets: [], debts: [], taxes: [], tithePercent: 10 });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/financial-plan", { cache: "no-store" });
    const payload = await response.json().catch(() => ({}));
    if (response.ok) setData({ items: payload.items ?? [], assets: payload.assets ?? [], debts: payload.debts ?? [], taxes: payload.taxes ?? [], tithePercent: payload.tithePercent ?? 10 });
    else setError(payload.error ?? "Could not load the financial plan.");
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const incomes = useMemo(() => data.items.filter((item) => item.type === "income"), [data.items]);
  const expenses = useMemo(() => data.items.filter((item) => item.type === "expense"), [data.items]);
  const savings = useMemo(() => data.items.filter((item) => item.type === "saving"), [data.items]);
  const totalIncome = incomes.reduce((sum, item) => sum + item.amount, 0);
  const tithe = Math.round(totalIncome * data.tithePercent / 100);
  const totalExpenses = expenses.reduce((sum, item) => sum + item.amount, tithe);
  const totalSavings = savings.reduce((sum, item) => sum + item.amount, 0);
  const freeCash = totalIncome - totalExpenses - totalSavings;
  const totalAssets = data.assets.reduce((sum, item) => sum + item.value, 0);
  const liquidAssets = data.assets.filter((item) => item.kind === "cash").reduce((sum, item) => sum + item.value, 0);
  const investmentAssets = data.assets.filter((item) => item.kind === "investment").reduce((sum, item) => sum + item.value, 0);
  const totalDebt = data.debts.reduce((sum, item) => sum + item.balance, 0);
  const netWorth = totalAssets - totalDebt;

  async function send(url: string, method: string, body?: unknown) {
    setBusy(true); setError("");
    const response = await fetch(url, { method, headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
    const payload = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) { setError(payload.error ?? "Could not save this change."); return false; }
    await load();
    return true;
  }
  async function add(event: FormEvent<HTMLFormElement>, body: Record<string, unknown>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const payload = { ...body, name: form.get("name"), amount: form.get("amount"), owner: form.get("owner") ?? "both", category: form.get("category") ?? body.category, note: form.get("note"), costBasis: form.get("costBasis"), acquiredAt: form.get("acquiredAt") };
    if (await send("/api/financial-plan", "POST", payload)) formElement.reset();
  }
  async function update(type: string, id: string, body: Record<string, unknown>) { await send(`/api/financial-plan/${id}`, "PUT", { ...body, type }); }
  async function remove(type: string, id: string) { if (confirm("Remove this record?")) await send(`/api/financial-plan/${id}?type=${type}`, "DELETE"); }

  return <div className="space-y-4">
    <header><h1 className="text-2xl font-semibold tracking-tight text-slate-900">💰 Financial</h1></header>
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
      <Metric label="Fixed income" value={idr(totalIncome)} tone="green" />
      <Metric label="Fixed expenses" value={idr(totalExpenses)} tone="rose" />
      <Metric label="Available after saving" value={idr(freeCash)} tone={freeCash >= 0 ? "green" : "rose"} />
      <Metric label="Net worth" value={idr(netWorth)} tone={netWorth >= 0 ? "violet" : "rose"} />
    </div>
    <div className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1">
      {([["cashflow", "Cash flow"], ["net-worth", "Net worth"], ["tax", "Tax"]] as [Tab,string][]).map(([key, label]) => <button key={key} onClick={() => setTab(key)} aria-pressed={tab === key} className={`shrink-0 rounded-lg px-4 py-2 text-sm font-medium ${tab === key ? "bg-brand-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{label}</button>)}
    </div>
    {error && <p role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">{error}</p>}
    {loading ? <div className="card p-6 text-sm text-slate-500">Loading financial data…</div> : <>
      {tab === "cashflow" && <div className="space-y-3">
        <div className="grid gap-3 xl:grid-cols-2">
          <CashSection title="Fixed income" total={totalIncome} tone="green">
            <ItemList items={incomes} editable={!readOnly} busy={busy} onUpdate={(item, amount, owner) => update("cashflow", item.id, { name: item.name, amount, owner: owner ?? item.owner })} onDelete={(item) => remove("cashflow", item.id)} />
            {!readOnly && <form onSubmit={(event) => add(event, { type: "cashflow", cashflowType: "income", category: "fixed" })} className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-[1fr_8rem_7rem_auto]">
              <input name="name" className="input" placeholder="e.g. Canting salary" required maxLength={120} /><input name="amount" type="number" min="1" step="1" className="input" placeholder="IDR / month" required /><select name="owner" className="input"><option value="both">Both</option><option value="ryan">Ryan</option><option value="lisa">Lisa</option></select><button disabled={busy} className="btn-primary !px-3">＋</button>
            </form>}
          </CashSection>
          <CashSection title="Fixed expenses" total={totalExpenses} tone="rose">
            <div className="mb-2 flex items-center justify-between rounded-lg bg-amber-50 px-3 py-2 text-sm"><span>Giving / tithe <span className="text-xs text-slate-500">({data.tithePercent}% of fixed income)</span></span><strong>{idr(tithe)}</strong></div>
            {!readOnly && <form onSubmit={(event) => { event.preventDefault(); void send("/api/financial-plan", "POST", { type: "settings", tithePercent: new FormData(event.currentTarget).get("tithePercent") }); }} className="mb-2 flex items-center justify-end gap-2 text-xs text-slate-500">Rate <input name="tithePercent" type="number" min="0" max="100" step="0.5" defaultValue={data.tithePercent} className="input !w-20 !py-1 text-right" />% <button className="btn-ghost !px-2 !py-1">Save</button></form>}
            <ItemList items={expenses} editable={!readOnly} busy={busy} onUpdate={(item, amount, owner) => update("cashflow", item.id, { name: item.name, amount, category: item.category, owner: owner ?? item.owner })} onDelete={(item) => remove("cashflow", item.id)} />
            {!readOnly && <form onSubmit={(event) => add(event, { type: "cashflow", cashflowType: "expense" })} className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-[1fr_7rem_7rem_7rem_auto]">
              <input name="name" className="input" placeholder="Expense name" required maxLength={120} /><input name="amount" type="number" min="1" className="input" placeholder="IDR / mo" required /><select name="category" className="input"><option value="primary">Primary</option><option value="secondary">Secondary</option></select><select name="owner" className="input"><option value="both">Both</option><option value="ryan">Ryan</option><option value="lisa">Lisa</option></select><button disabled={busy} className="btn-primary !px-3">＋</button>
            </form>}
            <div className="mt-2 flex justify-between px-1 text-[11px] text-slate-500"><span>Primary {idr(expenses.filter((item) => item.category === "primary").reduce((a,b) => a+b.amount, 0))}</span><span>Secondary {idr(expenses.filter((item) => item.category === "secondary").reduce((a,b) => a+b.amount, 0))}</span></div>
          </CashSection>
        </div>
        <CashSection title="Monthly savings" total={totalSavings} tone="violet">
          <ItemList items={savings} editable={!readOnly} busy={busy} onUpdate={(item, amount, owner) => update("cashflow", item.id, { name: item.name, amount, owner: owner ?? item.owner })} onDelete={(item) => remove("cashflow", item.id)} />
          {!readOnly && <form onSubmit={(event) => add(event, { type: "cashflow", cashflowType: "saving", category: "saving" })} className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-[1fr_8rem_7rem_auto]">
            <input name="name" className="input" placeholder="e.g. Emergency fund" required maxLength={120} /><input name="amount" type="number" min="1" className="input" placeholder="IDR / month" required /><select name="owner" className="input"><option value="both">Both</option><option value="ryan">Ryan</option><option value="lisa">Lisa</option></select><button disabled={busy} className="btn-primary !px-3">＋</button>
          </form>}
          <p className={`mt-3 rounded-lg px-3 py-2 text-sm font-medium ${freeCash >= 0 ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>Monthly balance after fixed costs & savings: {freeCash >= 0 ? "+" : "−"}{idr(Math.abs(freeCash))}</p>
        </CashSection>
      </div>}

      {tab === "net-worth" && <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4"><Metric label="Liquid cash" value={idr(liquidAssets)} tone="green" /><Metric label="Investments" value={idr(investmentAssets)} tone="violet" /><Metric label="Total debt" value={idr(totalDebt)} tone="rose" /><Metric label="Net worth" value={idr(netWorth)} tone={netWorth >= 0 ? "green" : "rose"} /></div>
        <div className="grid gap-3 xl:grid-cols-2">
          <CashSection title="Assets" total={totalAssets} tone="violet">
            <AssetList items={data.assets} editable={!readOnly} onUpdate={(item, value, owner) => update("asset", item.id, { name: item.name, kind: item.kind, amount: value, owner: owner ?? item.owner, costBasis: item.costBasis, acquiredAt: item.acquiredAt, note: item.note })} onDelete={(item) => remove("asset", item.id)} />
            {!readOnly && <form onSubmit={(event) => add(event, { type: "asset" })} className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-4">
              <input name="name" className="input" placeholder="Asset name" required maxLength={120} /><select name="kind" className="input">{assetTypes.map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select><input name="amount" type="number" min="0" className="input" placeholder="Current value (IDR)" required /><select name="owner" className="input"><option value="both">Both</option><option value="ryan">Ryan</option><option value="lisa">Lisa</option></select><input name="costBasis" type="number" min="0" className="input" placeholder="Original value (optional)" /><input name="acquiredAt" type="date" className="input" aria-label="Acquisition date" /><input name="note" className="input sm:col-span-2" placeholder="Notes / source document" /><button className="btn-primary">＋ Add asset</button>
            </form>}
            <p className="mt-2 text-[11px] text-slate-500">Track current value, original cost, acquisition date, and source notes for future reporting.</p>
          </CashSection>
          <CashSection title="Debts & liabilities" total={totalDebt} tone="rose">
            <DebtList items={data.debts} editable={!readOnly} onUpdate={(item, amount) => update("debt", item.id, { amount, note: item.note })} onDelete={(item) => remove("debt", item.id)} />
            {!readOnly && <form onSubmit={(event) => add(event, { type: "debt" })} className="grid grid-cols-2 gap-2 border-t border-slate-100 pt-3 sm:grid-cols-[1fr_8rem_9rem_auto]">
              <input name="name" className="input" placeholder="e.g. Home loan" required maxLength={120} /><select name="kind" className="input">{debtTypes.map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select><input name="amount" type="number" min="0" className="input" placeholder="Remaining balance" required /><button className="btn-primary !px-3">＋</button>
            </form>}
          </CashSection>
        </div>
      </div>}

      {tab === "tax" && <div className="space-y-3">
        <section className="card p-4"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-semibold text-slate-900">Tax dates & payments</h2><div className="flex gap-3 text-xs"><a href="https://pajak.go.id/id/coretaxpedia/batas-waktu-pelaporan-pembayaran" target="_blank" rel="noreferrer" className="text-brand-700 hover:underline">DJP: payment & filing dates ↗</a><a href="https://www.pajak.go.id/id/batas-waktu-lapor" target="_blank" rel="noreferrer" className="text-brand-700 hover:underline">DJP: filing deadlines ↗</a></div></div>
          <p className="mt-1 text-xs text-slate-600">Record only obligations that apply to you. For monthly PPh, DJP currently lists payment by the 15th and filing by the 20th of the following month; personal annual SPT is generally due within 3 months after year-end. Verify the applicable deadline in Coretax or with a tax professional.</p>
        </section>
        {!readOnly && <form onSubmit={(event) => add(event, { type: "tax", kind: new FormData(event.currentTarget).get("kind"), taxpayer: new FormData(event.currentTarget).get("owner"), taxYear: new FormData(event.currentTarget).get("taxYear"), dueDate: new FormData(event.currentTarget).get("dueDate"), notes: new FormData(event.currentTarget).get("notes") })} className="card grid gap-2 p-4 sm:grid-cols-2 lg:grid-cols-6">
          <input name="name" className="input lg:col-span-2" placeholder="Tax / filing name" required maxLength={120} /><select name="kind" className="input">{taxTypes.map((item) => <option key={item}>{item}</option>)}</select><select name="owner" className="input"><option value="both">Both</option><option value="ryan">Ryan</option><option value="lisa">Lisa</option></select><input name="taxYear" type="number" min="1900" max="2200" className="input" placeholder="Tax year" /><input name="dueDate" type="date" defaultValue={today} className="input" required /><input name="amount" type="number" min="0" className="input" placeholder="Estimate IDR" /><button className="btn-primary lg:col-span-6">＋ Add tax reminder</button>
        </form>}
        <section className="card divide-y divide-slate-100 px-4">
          {data.taxes.length === 0 ? <p className="py-6 text-center text-sm text-slate-500">No tax reminders yet. Add PPh, annual SPT, or other due dates above.</p> : data.taxes.map((tax) => {
            const due = new Date(tax.dueDate); const overdue = !tax.paid && due.getTime() < Date.now();
            return <div key={tax.id} className="flex flex-wrap items-center gap-3 py-3"><input type="checkbox" checked={tax.paid} onChange={(event) => update("tax", tax.id, { paid: event.target.checked, amount: tax.amount })} aria-label={`Mark ${tax.title} paid`} /><div className="min-w-0 flex-1"><p className={`text-sm font-medium ${tax.paid ? "text-slate-400 line-through" : "text-slate-900"}`}>{tax.title}</p><p className="text-xs text-slate-500">{tax.kind}{tax.taxYear ? ` · Tax year ${tax.taxYear}` : ""} · {ownerName(tax.taxpayer)} · Due {due.toLocaleDateString("en-ID")}</p></div>{tax.amount !== null && <strong className="text-sm">{idr(tax.amount)}</strong>}<span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${tax.paid ? "bg-emerald-50 text-emerald-700" : overdue ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}>{tax.paid ? "Paid" : overdue ? "Overdue" : "Due"}</span>{!readOnly && <button onClick={() => remove("tax", tax.id)} className="rounded px-2 text-slate-400 hover:text-rose-600" aria-label={`Delete ${tax.title}`}>×</button>}</div>;
          })}
        </section>
      </div>}
    </>}
    {extra}
  </div>;
}

function Metric({ label, value, tone }: { label: string; value: string; tone: "green" | "rose" | "violet" }) {
  const colors = { green: "bg-emerald-50 text-emerald-800", rose: "bg-rose-50 text-rose-800", violet: "bg-violet-50 text-violet-800" };
  return <div className={`rounded-xl border border-slate-200 p-3 ${colors[tone]}`}><p className="text-[10px] font-medium uppercase tracking-wide opacity-80">{label}</p><p className="mt-1 truncate text-base font-semibold tabular-nums">{value}</p></div>;
}
function CashSection({ title, total, tone, children }: { title: string; total: number; tone: "green" | "rose" | "violet"; children: ReactNode }) {
  return <section className="card p-4"><div className="mb-3 flex items-center justify-between gap-2"><h2 className="font-semibold text-slate-900">{title}</h2><strong className={`text-sm tabular-nums ${tone === "green" ? "text-emerald-700" : tone === "rose" ? "text-rose-700" : "text-violet-700"}`}>{idr(total)}</strong></div>{children}</section>;
}
function ItemList({ items, editable, busy, onUpdate, onDelete }: { items: CashItem[]; editable: boolean; busy: boolean; onUpdate: (item: CashItem, amount: number, owner?: string) => void; onDelete: (item: CashItem) => void }) {
  if (!items.length) return <p className="pb-3 text-xs text-slate-500">No fixed entries yet.</p>;
  return <ul className="mb-2 divide-y divide-slate-100">{items.map((item) => <li key={item.id} className="flex items-center gap-2 py-2"><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-slate-800">{item.name}</p><p className="text-[10px] capitalize text-slate-500">{item.type === "expense" ? `${item.category} · ${ownerName(item.owner)}` : ownerName(item.owner)}</p></div>{editable ? <><select defaultValue={item.owner} onChange={(event) => onUpdate(item, item.amount, event.target.value)} className="input !w-24 !py-1 text-xs" aria-label={`${item.name} owner`} disabled={busy}><option value="both">Both</option><option value="ryan">Ryan</option><option value="lisa">Lisa</option></select><input type="number" min="0" key={`${item.id}-${item.amount}`} defaultValue={item.amount} onBlur={(event) => { const next = Number(event.target.value); if (next !== item.amount && Number.isSafeInteger(next) && next >= 0) onUpdate(item, next); }} className="input !w-32 !py-1 text-right text-xs" aria-label={`${item.name} amount per month`} disabled={busy} /><button onClick={() => onDelete(item)} className="px-1 text-slate-400 hover:text-rose-600" aria-label={`Delete ${item.name}`}>×</button></> : <strong className="text-sm tabular-nums">{idr(item.amount)}</strong>}</li>)}</ul>;
}
function AssetList({ items, editable, onUpdate, onDelete }: { items: Asset[]; editable: boolean; onUpdate: (item: Asset, value: number, owner?: string) => void; onDelete: (item: Asset) => void }) {
  if (!items.length) return <p className="pb-3 text-xs text-slate-500">No assets recorded yet.</p>;
  return <ul className="mb-2 divide-y divide-slate-100">{items.map((item) => <li key={item.id} className="flex items-center gap-2 py-2"><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{item.name}</p><p className="text-[10px] text-slate-500">{String(assetTypes.find(([kind]) => kind === item.kind)?.[1] ?? item.kind)} · {ownerName(item.owner)}{item.costBasis !== null ? ` · cost ${idr(item.costBasis)}` : ""}{item.note ? ` · ${item.note}` : ""}</p></div>{editable ? <><select defaultValue={item.owner} onChange={(event) => onUpdate(item, item.value, event.target.value)} className="input !w-24 !py-1 text-xs" aria-label={`${item.name} owner`}><option value="both">Both</option><option value="ryan">Ryan</option><option value="lisa">Lisa</option></select><input type="number" min="0" key={`${item.id}-${item.value}`} defaultValue={item.value} onBlur={(event) => { const next = Number(event.target.value); if (next !== item.value && Number.isSafeInteger(next) && next >= 0) onUpdate(item, next); }} className="input !w-32 !py-1 text-right text-xs" aria-label={`${item.name} current value`} /><button onClick={() => onDelete(item)} className="px-1 text-slate-400 hover:text-rose-600" aria-label={`Delete ${item.name}`}>×</button></> : <strong className="text-sm">{idr(item.value)}</strong>}</li>)}</ul>;
}
function DebtList({ items, editable, onUpdate, onDelete }: { items: Debt[]; editable: boolean; onUpdate: (item: Debt, value: number) => void; onDelete: (item: Debt) => void }) {
  if (!items.length) return <p className="pb-3 text-xs text-slate-500">No debts recorded.</p>;
  return <ul className="mb-2 divide-y divide-slate-100">{items.map((item) => <li key={item.id} className="flex items-center gap-2 py-2"><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium">{item.name}</p><p className="text-[10px] text-slate-500">{String(debtTypes.find(([kind]) => kind === item.kind)?.[1] ?? item.kind)} · {ownerName(item.owner)}</p></div>{editable ? <><input type="number" min="0" key={`${item.id}-${item.balance}`} defaultValue={item.balance} onBlur={(event) => { const next = Number(event.target.value); if (next !== item.balance && Number.isSafeInteger(next) && next >= 0) onUpdate(item, next); }} className="input !w-32 !py-1 text-right text-xs" aria-label={`${item.name} remaining balance`} /><button onClick={() => onDelete(item)} className="px-1 text-slate-400 hover:text-rose-600" aria-label={`Delete ${item.name}`}>×</button></> : <strong className="text-sm">{idr(item.balance)}</strong>}</li>)}</ul>;
}
