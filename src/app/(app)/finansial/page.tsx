import { requireSession } from "@/lib/session";
import FinancialPlanner from "./FinancialPlanner";
import LegacyFinancialTracking from "./LegacyFinancialTracking";

export default async function FinansialPage() {
  const session = await requireSession();
  return <FinancialPlanner readOnly={session.isImpersonating} extra={
    <details className="card overflow-hidden">
      <summary className="cursor-pointer px-4 py-3 text-sm font-medium text-slate-700">Transactions, budgets & goals</summary>
      <div className="border-t border-slate-100 p-4"><LegacyFinancialTracking /></div>
    </details>
  } />;
}
