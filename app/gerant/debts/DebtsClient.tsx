"use client";

import { useState } from "react";
import { CreditCard, Calendar, AlertCircle, CheckCircle2, Clock, ArrowRight } from "lucide-react";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";
import PayDebtModal from "@/components/gerant/modals/PayDebtModal";

interface Debt {
  id: string;
  pompisteId: string;
  shiftId: string | null;
  amount: string;
  status: string;
  reason: string | null;
  createdAt: string;
  pompiste: {
    name: string;
  };
}

export default function DebtsClient({ initialDebts }: { initialDebts: any[] }) {
  const [selectedDebt, setSelectedDebt] = useState<any | null>(null);

  return (
    <>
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
            {initialDebts.map((debt) => (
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
                      Service #{debt.shiftId?.slice(0, 8) || "N/A"}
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
                  ) : debt.status === "PARTIAL" ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-amber-50 text-amber-600 rounded-full text-[9px] font-black uppercase tracking-tighter border border-amber-100">
                      <Clock className="h-3 w-3" />
                      Partiel
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-green-50 text-green-600 rounded-full text-[9px] font-black uppercase tracking-tighter border border-green-100">
                      <CheckCircle2 className="h-3 w-3" />
                      Régularisé
                    </span>
                  )}
                </td>
                <td className="px-6 py-5">
                    {debt.status !== "PAID" ? (
                      <button
                        onClick={() => setSelectedDebt(debt)}
                        className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 hover:bg-brand-orange hover:text-white transition-all shadow-sm"
                      >
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    ) : (
                      <div className="h-8 w-8 rounded-lg bg-green-50 flex items-center justify-center text-green-400">
                        <CheckCircle2 className="h-4 w-4" />
                      </div>
                    )}
                </td>
              </tr>
            ))}

            {initialDebts.length === 0 && (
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

      {selectedDebt && (
        <PayDebtModal
          debt={selectedDebt}
          onClose={() => setSelectedDebt(null)}
        />
      )}
    </>
  );
}
