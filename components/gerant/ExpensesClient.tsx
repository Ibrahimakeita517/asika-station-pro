"use client";

import { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { Search, Filter, Calendar, MoreHorizontal, Receipt, Wallet, FileText, TrendingUp, ArrowUpRight } from "lucide-react";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";
import AddExpenseButton from "@/components/gerant/AddExpenseButton";
import { cn } from "@/lib/utils";

interface ExpensesClientProps {
  initialExpenses: any[];
  stationId: string;
  userId: string;
  userName: string;
}

export default function ExpensesClient({ initialExpenses, stationId, userId, userName }: ExpensesClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [searchTerm, setSearchTerm] = useState(searchParams.get("search") || "");
  const [showFilters, setShowFilters] = useState(false);
  const [showPeriod, setShowPeriod] = useState(false);

  const updateParams = (newParams: Record<string, string | null>) => {
    const params = new URLSearchParams(searchParams);
    Object.entries(newParams).forEach(([key, value]) => {
      if (value) {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });
    router.push(`${pathname}?${params.toString()}`);
  };

  const handleSearch = (term: string) => {
    setSearchTerm(term);
    updateParams({ search: term });
  };

  const handleCategoryChange = (category: string) => {
    updateParams({ category: category === "all" ? null : category });
  };

  const handleDateChange = (from: string, to: string) => {
    updateParams({ from: from || null, to: to || null });
  };

  const handlePrint = () => {
    window.print();
  };

  const totalMonth = initialExpenses.reduce((acc, exp) => acc + Number(exp.amount), 0);

  return (
    <div className="p-6 space-y-8 print:p-0">
      {/* Header & Stats Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-6 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Dépenses Station</h1>
          <p className="text-slate-500 text-sm">Gérez les frais de fonctionnement et les petites dépenses.</p>
        </div>

        <div className="flex items-center gap-4 bg-white p-2 rounded-2xl border border-slate-200 shadow-sm">
          <div className="px-4 py-2">
            <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mb-0.5">Total affiché</p>
            <p className="text-xl font-black text-slate-900"><CurrencyAmount amount={totalMonth} /></p>
          </div>
          <div className="h-10 w-px bg-slate-100"></div>
          <AddExpenseButton stationId={stationId} userId={userId} />
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher une dépense..."
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 outline-none transition-all"
          />
        </div>

        <div className="relative">
          <button
            onClick={() => {
              setShowFilters(!showFilters);
              setShowPeriod(false);
            }}
            className={cn(
              "flex items-center gap-2 px-4 py-2 border rounded-xl text-sm font-bold transition-all",
              showFilters || searchParams.get("category")
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            )}
          >
            <Filter className="h-4 w-4" />
            {searchParams.get("category") || "Filtres"}
          </button>

          {showFilters && (
            <div className="absolute top-full mt-2 right-0 w-48 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-2 animate-in fade-in slide-in-from-top-2">
              <p className="px-3 py-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">Catégories</p>
              {["all", "CARBURANT", "ENTRETIEN", "SALAIRE", "DIVERS", "LOYER", "IMPOTS"].map((cat) => (
                <button
                  key={cat}
                  onClick={() => {
                    handleCategoryChange(cat);
                    setShowFilters(false);
                  }}
                  className="w-full text-left px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 rounded-lg capitalize"
                >
                  {cat.toLowerCase()}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            onClick={() => {
              setShowPeriod(!showPeriod);
              setShowFilters(false);
            }}
            className={cn(
              "flex items-center gap-2 px-4 py-2 border rounded-xl text-sm font-bold transition-all",
              showPeriod || searchParams.get("from")
                ? "bg-slate-900 text-white border-slate-900"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            )}
          >
            <Calendar className="h-4 w-4" />
            Période
          </button>

          {showPeriod && (
            <div className="absolute top-full mt-2 right-0 left-auto w-64 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 p-4 animate-in fade-in slide-in-from-top-2 origin-top-right">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Sélectionner les dates</p>
              <div className="space-y-3">
                <div>
                  <label className="text-[9px] font-black text-slate-500 uppercase block mb-1">Du</label>
                  <input
                    type="date"
                    defaultValue={searchParams.get("from") || ""}
                    onChange={(e) => handleDateChange(e.target.value, searchParams.get("to") || "")}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <div>
                  <label className="text-[9px] font-black text-slate-500 uppercase block mb-1">Au</label>
                  <input
                    type="date"
                    defaultValue={searchParams.get("to") || ""}
                    onChange={(e) => handleDateChange(searchParams.get("from") || "", e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-100 rounded-lg text-xs font-bold outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
                <button
                  onClick={() => {
                    updateParams({ from: null, to: null });
                    setShowPeriod(false);
                  }}
                  className="w-full py-2 text-[10px] font-black text-rose-600 hover:bg-rose-50 rounded-lg uppercase tracking-widest"
                >
                  Réinitialiser
                </button>
              </div>
            </div>
          )}
        </div>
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
                <th className="px-6 py-4 w-10 print:hidden"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {initialExpenses.map((expense) => (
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
                        {expense.recordedBy?.name?.charAt(0) || '?'}
                      </div>
                      <p className="text-xs font-bold text-slate-700">{expense.recordedBy?.name || 'Inconnu'}</p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <p className="text-sm font-black text-slate-900"><CurrencyAmount amount={expense.amount} /></p>
                  </td>
                  <td className="px-6 py-4 print:hidden">
                    <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-white rounded-lg transition-all">
                      <MoreHorizontal className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {initialExpenses.length === 0 && (
            <div className="py-20 text-center">
              <div className="inline-flex items-center justify-center h-16 w-16 rounded-full bg-slate-50 text-slate-200 mb-4">
                <Wallet className="h-8 w-8" />
              </div>
              <p className="text-slate-400 font-medium">Aucune dépense trouvée.</p>
            </div>
          )}
        </div>
      </div>

      {/* Quick Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 print:hidden">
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
             <CurrencyAmount amount={initialExpenses.length > 0 ? Math.max(...initialExpenses.map(e => Number(e.amount))) : 0} />
           </p>
           <p className="text-xs text-slate-500 mt-1">Sur les éléments affichés.</p>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
           <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-green-50 text-green-600 rounded-xl">
                <FileText className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">Rapport de Dépenses</h3>
           </div>
           <button
            onClick={handlePrint}
            className="w-full py-2.5 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800 transition-all shadow-md active:scale-95"
           >
             Télécharger PDF
           </button>
        </div>
      </div>
    </div>
  );
}
