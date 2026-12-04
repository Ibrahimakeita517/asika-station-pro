import { getExpenseAuditData, runGlobalExpenseAudit } from "@/app/actions/audit";
import {
  Wallet,
  Search,
  Filter,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Receipt,
  ShieldAlert,
  Calendar,
  ArrowUpRight,
  Play
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

export default async function ExpenseAuditPage() {
  const { expenses, summary } = await getExpenseAuditData();
  const majorCategory = summary.majorCategory
    ? `${summary.majorCategory.charAt(0).toLocaleUpperCase("fr-FR")}${summary.majorCategory.slice(1).toLocaleLowerCase("fr-FR")}`
    : "Aucune";

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Wallet className="h-6 w-6 text-rose-500" />
            Audit & Examen des Dépenses
          </h1>
          <p className="text-slate-500 text-sm font-medium">Vérification de la validité et des justificatifs des sorties de caisse</p>
        </div>

        <div className="flex items-center gap-2">
           <form action={async () => {
             "use server";
             await runGlobalExpenseAudit();
           }}>
             <Button className="bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-200">
                <Play className="mr-2 h-4 w-4" /> Lancer Audit Global
             </Button>
           </form>
           <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Rechercher dépense..."
                className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 w-64"
              />
           </div>
        </div>
      </div>

      {/* Summary Section */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Dépenses (Mois)</p>
          <p className="text-2xl font-black text-slate-900"><CurrencyAmount amount={summary.monthlyTotal} /></p>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Catégorie Majeure</p>
          <p className="text-2xl font-black text-blue-600">{majorCategory}</p>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Justificatifs</p>
          <p className="text-2xl font-black text-emerald-600">{summary.receiptPercentage}%</p>
        </div>
        <div className="bg-white p-6 rounded-3xl border border-rose-100 shadow-sm">
          <p className="text-[10px] font-black text-rose-400 uppercase tracking-widest mb-1">À Examiner</p>
          <p className="text-2xl font-black text-rose-600">{summary.toReview.toLocaleString("fr-FR")}</p>
        </div>
      </div>

      {/* Expense Table */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date / Catégorie</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Désignation</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Montant</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Enregistré par</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Pièce Jointe</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Audit</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {expenses.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    Aucune dépense enregistrée.
                  </td>
                </tr>
              ) : (
                expenses.map((expense: any) => {
                  const noReceipt = !expense.receiptUrl;

                  return (
                    <tr key={expense.id} className={cn(
                      "hover:bg-slate-50/80 transition-all group",
                      noReceipt && "bg-rose-50/20"
                    )}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="text-sm font-bold text-slate-900">
                          {format(new Date(expense.date), 'dd MMM yyyy', { locale: fr })}
                        </p>
                        <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 font-bold uppercase">
                          {expense.category}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-medium text-slate-700 max-w-xs truncate">{expense.description}</p>
                        <p className="text-[10px] text-slate-400">{expense.station?.name}</p>
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <p className="text-sm font-black text-slate-900"><CurrencyAmount amount={expense.amount} /></p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-slate-600 italic">
                        {expense.recordedBy?.name}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {expense.receiptUrl ? (
                          <div className="flex justify-center">
                            <Receipt className="h-5 w-5 text-blue-500" />
                          </div>
                        ) : (
                          <div className="flex justify-center">
                            <AlertTriangle className="h-5 w-5 text-rose-500" />
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {noReceipt ? (
                          <span className="text-[9px] font-black text-rose-600 uppercase">Suspect</span>
                        ) : (
                          <span className="text-[9px] font-black text-emerald-600 uppercase tracking-tighter">Vérifié</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button className="p-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-all">
                          <Eye className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Controller Note */}
      <div className="bg-rose-900 rounded-[2.5rem] p-8 text-white relative overflow-hidden shadow-xl shadow-rose-100">
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
           <div className="h-16 w-16 bg-white/10 rounded-2xl backdrop-blur-md flex items-center justify-center border border-white/20">
              <ShieldAlert className="h-8 w-8 text-rose-300" />
           </div>
           <div className="flex-1">
              <h3 className="text-lg font-black mb-1 italic">Règle d'audit des Dépenses</h3>
              <p className="text-rose-100/70 text-sm leading-relaxed">
                Toute dépense supérieure à <b><CurrencyAmount amount={50000} /></b> sans pièce jointe (scan facture ou reçu) doit être immédiatement signalée comme une <b>Anomalie Critique</b>. Le contrôleur doit valider la cohérence entre la catégorie de dépense et l'activité réelle de la station.
              </p>
           </div>
           <button className="bg-white text-rose-900 px-6 py-3 rounded-2xl font-black text-sm hover:bg-rose-50 transition-all shadow-lg">
              Signaler les Manquants
           </button>
        </div>
        <div className="absolute top-0 right-0 -mt-20 -mr-20 h-64 w-64 bg-rose-500/20 rounded-full blur-3xl"></div>
      </div>
    </div>
  );
}
