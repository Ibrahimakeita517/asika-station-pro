import { db } from "@/db";
import { pompisteDebts, users } from "@/db/schema";
import { desc, and, eq, inArray } from "drizzle-orm";
import { getCurrentUser } from "@/app/actions/auth";
import { redirect } from "next/navigation";
import {
  CreditCard,
  User,
  Calendar,
  AlertCircle,
  CheckCircle2,
  Clock,
  ArrowRight,
  TrendingUp
} from "lucide-react";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

export default async function ManagerDebtsPage() {
  const manager = await getCurrentUser();
  if (!manager || manager.role !== "GERANT" || !manager.stationId || !manager.companyId) redirect("/login");
  const stationId = manager.stationId;
  const companyId = manager.companyId;

  // Récupérer toutes les dettes de la station
  const stationPompistes = await db.select({ id: users.id })
    .from(users)
    .where(and(
      eq(users.companyId, companyId),
      eq(users.stationId, stationId),
      eq(users.role, "POMPISTE"),
    ));
  const allDebts = stationPompistes.length ? await db.query.pompisteDebts.findMany({
    where: inArray(pompisteDebts.pompisteId, stationPompistes.map((pompiste) => pompiste.id)),
    orderBy: [desc(pompisteDebts.createdAt)],
    with: {
      pompiste: true,
      shift: true,
    }
  }) : [];

  const totalUnpaid = allDebts
    .filter(d => d.status === "UNPAID")
    .reduce((acc, curr) => acc + Number(curr.amount), 0);

  return (
    <div className="p-6 space-y-8 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-2xl font-black text-brand-black tracking-tight uppercase">Livre des Dettes</h1>
          <p className="text-slate-500 text-sm font-medium">Suivi des écarts de caisse et remboursements.</p>
        </div>

        <div className="bg-brand-orange/10 border border-brand-orange/20 p-4 px-6 rounded-[2rem] flex items-center gap-4">
            <div className="h-12 w-12 bg-brand-orange rounded-2xl flex items-center justify-center text-white shadow-lg shadow-brand-orange/20">
                <TrendingUp className="h-6 w-6" />
            </div>
            <div>
                <p className="text-[10px] font-black text-brand-orange uppercase tracking-widest">Total Dettes en cours</p>
                <p className="text-2xl font-black text-brand-black"><CurrencyAmount amount={totalUnpaid} /></p>
            </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/30">
            <h2 className="font-black text-brand-black flex items-center gap-2 uppercase text-sm tracking-widest">
              <CreditCard className="h-4 w-4 text-brand-orange" />
              Historique des Dettes
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead className="bg-slate-50/50 border-b border-slate-100">
                <tr className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">
                  <th className="px-6 py-5">Pompiste</th>
                  <th className="px-6 py-5">Date / Service</th>
                  <th className="px-6 py-5">Montant</th>
                  <th className="px-6 py-5">Motif</th>
                  <th className="px-6 py-5">Statut</th>
                  <th className="px-6 py-5">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {allDebts.map((debt) => (
                  <tr key={debt.id} className="group hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="h-9 w-9 rounded-xl bg-slate-100 flex items-center justify-center font-black text-brand-orange text-xs">
                          {debt.pompiste.name.charAt(0)}
                        </div>
                        <span className="font-bold text-slate-700">{debt.pompiste.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-slate-500 text-xs font-medium">
                          <Calendar className="h-3.5 w-3.5" />
                          {new Date(debt.createdAt).toLocaleDateString('fr-FR')}
                        </div>
                        <div className="flex items-center gap-1.5 text-[10px] text-slate-400 font-bold uppercase tracking-tighter">
                          <Clock className="h-3 w-3" />
                          Service #{debt.shiftId?.slice(0, 8)}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 font-black text-brand-black">
                      <CurrencyAmount amount={debt.amount} />
                    </td>
                    <td className="px-6 py-5">
                      <span className="text-xs text-slate-500 font-medium">{debt.reason}</span>
                    </td>
                    <td className="px-6 py-5">
                      {debt.status === "UNPAID" ? (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-red-50 text-red-600 rounded-full text-[9px] font-black uppercase tracking-tighter border border-red-100">
                          <AlertCircle className="h-3 w-3" />
                          Non Payé
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-green-50 text-green-600 rounded-full text-[9px] font-black uppercase tracking-tighter border border-green-100">
                          <CheckCircle2 className="h-3 w-3" />
                          Régularisé
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-5">
                        <button className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 hover:bg-brand-orange hover:text-white transition-all shadow-sm">
                            <ArrowRight className="h-4 w-4" />
                        </button>
                    </td>
                  </tr>
                ))}


                {allDebts.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-6 py-20 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="h-16 w-16 bg-slate-50 rounded-full flex items-center justify-center">
                          <CheckCircle2 className="h-8 w-8 text-slate-200" />
                        </div>
                        <p className="text-sm font-bold text-slate-400 uppercase">Aucune dette enregistrée</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
