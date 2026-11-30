import { db } from "@/db";
import { expenses, users } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { cookies } from "next/headers";
import {
  Wallet,
  Plus,
  Search,
  Filter,
  Calendar,
  FileText,
  MoreHorizontal,
  ArrowUpRight,
  TrendingUp,
  Receipt
} from "lucide-react";
import { cn } from "@/lib/utils";
import AddExpenseButton from "@/components/gerant/AddExpenseButton";

export default async function ExpensesPage() {
  const cookieStore = await cookies();
  const userId = cookieStore.get("user_id")?.value;

  if (!userId) return null;

  const user = await db.query.users.findFirst({
    where: (users, { eq }) => eq(users.id, userId),
  });

  const stationId = user?.stationId;

  if (!stationId) return <div className="p-8 text-slate-500 italic">Station non trouvée.</div>;

  const recentExpenses = await db.query.expenses.findMany({
    where: eq(expenses.stationId, stationId),
    orderBy: [desc(expenses.date)],
    with: {
      recordedBy: true
    },
    limit: 15
  });

  const totalMonth = recentExpenses.reduce((acc, exp) => acc + Number(exp.amount), 0);

  return (
    <div className="p-6 space-y-8">
      {/* Header & Stats Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Dépenses Station</h1>
          <p className="text-slate-500 text-sm">Gérez les frais de fonctionnement et les petites dépenses.</p>
        </div>

        <div className="flex items-center gap-4 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
          <div className="px-4 py-2">
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-0.5">Total du mois</p>
            <p className="text-xl font-black text-slate-900">{totalMonth.toLocaleString()} <span className="text-xs font-bold text-slate-400">FCFA</span></p>
          </div>
          <div className="h-10 w-px bg-slate-100"></div>
          <AddExpenseButton stationId={stationId} userId={userId} />
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher une dépense..."
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
          />
        </div>
        <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 transition-all">
          <Filter className="h-4 w-4" />
          Filtres
        </button>
        <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 rounded-xl text-sm font-bold text-slate-600 hover:bg-slate-50 transition-all">
          <Calendar className="h-4 w-4" />
          Période
        </button>
      </div>

      {/* Expenses Table/List */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Détails Dépense</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Catégorie</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Auteur</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Montant</th>
                <th className="px-6 py-4 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {recentExpenses.map((expense) => (
                <tr key={expense.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 group-hover:bg-white group-hover:shadow-sm transition-all">
                        <Receipt className="h-5 w-5" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900">{expense.description}</p>
                        <p className="text-[10px] text-slate-400 font-medium">ID: {expense.id.slice(0, 8)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-600 uppercase tracking-tight">
                      {expense.category}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-xs font-medium text-slate-600">
                      {new Date(expense.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="h-6 w-6 rounded-full bg-slate-200 flex items-center justify-center text-[10px] font-bold text-slate-500">
                        {expense.recordedBy.name.charAt(0)}
                      </div>
                      <p className="text-xs font-bold text-slate-700">{expense.recordedBy.name}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <p className="text-sm font-black text-slate-900">{Number(expense.amount).toLocaleString()} FCFA</p>
                  </td>
                  <td className="px-6 py-4">
                    <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-white rounded-lg transition-all">
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {recentExpenses.length === 0 && (
            <div className="py-20 text-center">
              <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-slate-50 text-slate-200 mb-4">
                <Wallet className="h-8 w-8" />
              </div>
              <p className="text-slate-400 font-medium">Aucune dépense enregistrée pour le moment.</p>
            </div>
          )}
        </div>

        {/* Pagination placeholder */}
        <div className="px-6 py-4 bg-slate-50/50 border-t border-slate-100 flex items-center justify-between">
          <p className="text-xs text-slate-500 font-medium">Affichage de {recentExpenses.length} dépense(s)</p>
          <div className="flex gap-2">
            <button disabled className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-400 opacity-50 cursor-not-allowed">Précédent</button>
            <button disabled className="px-3 py-1 bg-white border border-slate-200 rounded-lg text-xs font-bold text-slate-400 opacity-50 cursor-not-allowed">Suivant</button>
          </div>
        </div>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-3xl p-6 text-white shadow-lg shadow-blue-200">
           <TrendingUp className="h-8 w-8 mb-4 text-blue-300 opacity-50" />
           <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-200 mb-2">Budget Mensuel</h3>
           <p className="text-2xl font-black mb-1">Non défini</p>
           <p className="text-xs text-blue-100/70">Contactez le PDG pour définir un budget station.</p>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm">
           <ArrowUpRight className="h-8 w-8 mb-4 text-orange-500" />
           <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 mb-2">Plus grosse dépense</h3>
           <p className="text-2xl font-black text-slate-900">
             {recentExpenses.length > 0 ? Math.max(...recentExpenses.map(e => Number(e.amount))).toLocaleString() : 0} <span className="text-xs">FCFA</span>
           </p>
           <p className="text-xs text-slate-500 mt-1">Sur les 15 dernières entrées.</p>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
           <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-green-50 text-green-600 rounded-xl">
                <FileText className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">Rapport de Dépenses</h3>
           </div>
           <button className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all shadow-md">
             Télécharger PDF
           </button>
        </div>
      </div>
    </div>
  );
}
