import { getStockAuditData, getTankAuditHistory } from "@/app/actions/audit";
import { Package } from "lucide-react";
import StockAuditControl from "@/components/controleur/StockAuditControl";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function StockAuditPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  const tanks = await getStockAuditData();
  const history = await getTankAuditHistory();

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-black text-slate-900 flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-2xl shadow-lg shadow-blue-600/20">
            <Package className="h-6 w-6 text-white" />
          </div>
          Audit des Stocks
        </h1>
        <p className="text-slate-500 text-sm font-medium mt-2">
          Suivi en temps réel des cuves et historique des relevés physiques (Dips).
        </p>
      </div>

      <StockAuditControl
        tanks={tanks as any}
        history={history as any}
        userId={user.id}
      />
    </div>
  );
}
