import {
  Wallet,
  Plus,
  Search,
  Filter,
  Download,
  ArrowUpRight,
  Calendar,
  CreditCard,
  Building2,
  FileText
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getFinancesData } from "@/app/actions/pdg";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

export const dynamic = "force-dynamic";

export default async function PdgExpensesPage() {
  const { expenses, stats } = await getFinancesData();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight flex items-center gap-3">
            <Wallet className="h-8 w-8 text-rose-600" />
            Finances & Dépenses
          </h1>
          <p className="text-slate-500 mt-2 font-medium">Contrôlez les sorties de fonds et la rentabilité du groupe.</p>
        </div>
        <div className="flex gap-2">
           <Button variant="outline" className="border-slate-200 text-slate-600 font-bold rounded-xl flex gap-2">
             <Calendar className="h-4 w-4" />
             Période
           </Button>
           <Button className="bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-xl shadow-lg shadow-rose-900/20 flex gap-2">
             <Plus className="h-4 w-4" />
             Nouvelle Dépense
           </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none shadow-sm">
          <CardContent className="p-6">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Dépenses Totales</p>
            <p className="text-2xl font-black text-slate-900 mt-1"><CurrencyAmount amount={stats.totalExpenses} /></p>
            <div className="flex items-center mt-2 text-rose-600 text-xs font-bold">
               <ArrowUpRight className="h-3 w-3 mr-1" />
               Réseau Global
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardContent className="p-6">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Budget Restant</p>
            <p className={`text-2xl font-black mt-1 ${stats.remainingBudget < 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
              <CurrencyAmount amount={stats.remainingBudget} />
            </p>
            <div className="h-1.5 w-full bg-slate-100 rounded-full mt-4 overflow-hidden">
               <div className={`h-full ${stats.remainingBudget < 0 ? 'bg-rose-500' : 'bg-emerald-500'} rounded-full`}
                    style={{ width: `${Math.min(100, (stats.totalExpenses / stats.totalPlanned) * 100)}%` }} />
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-sm">
          <CardContent className="p-6">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Budget Prévu Total</p>
            <p className="text-2xl font-black text-blue-600 mt-1"><CurrencyAmount amount={stats.totalPlanned} /></p>
            <div className="flex items-center mt-2 text-slate-400 text-xs font-bold font-mono">
               Cumul stations
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-none shadow-sm">
        <CardHeader className="border-b border-slate-50 p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <CardTitle className="text-lg font-black text-slate-900">Journal des Dépenses</CardTitle>
            <div className="flex gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <Input
                  placeholder="Rechercher..."
                  className="pl-9 border-slate-100 bg-slate-50 rounded-xl text-xs h-9 w-64"
                />
              </div>
              <Button variant="outline" size="sm" className="rounded-xl border-slate-200 text-slate-600 font-bold">
                <Filter className="h-4 w-4 mr-2" /> Filtres
              </Button>
              <Button variant="ghost" size="icon" className="rounded-xl">
                <Download className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <th className="px-6 py-4">Détails Dépense</th>
                  <th className="px-6 py-4">Station</th>
                  <th className="px-6 py-4">Catégorie</th>
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Montant</th>
                  <th className="px-6 py-4">Statut</th>
                  <th className="px-6 py-4 text-right">Justificatif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {expenses.map((exp: any) => (
                  <tr key={exp.id} className="hover:bg-slate-50/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 group-hover:bg-rose-50 group-hover:text-rose-600 transition-colors">
                          <CreditCard className="h-4 w-4" />
                        </div>
                        <span className="font-bold text-slate-900">{exp.description}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                       <div className="flex items-center gap-1.5 text-slate-600 font-medium text-xs">
                          <Building2 className="h-3 w-3 text-slate-400" />
                          {exp.station?.name}
                       </div>
                    </td>
                    <td className="px-6 py-4">
                       <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 uppercase tracking-tighter">
                          {exp.category}
                       </span>
                    </td>
                    <td className="px-6 py-4 text-xs font-bold text-slate-400">
                      {format(new Date(exp.date), 'dd/MM/yyyy')}
                    </td>
                    <td className="px-6 py-4 font-black text-slate-900"><CurrencyAmount amount={exp.amount} /></td>
                    <td className="px-6 py-4">
                       <div className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-tighter bg-emerald-50 text-emerald-600">
                         Enregistré
                       </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                       <Button variant="ghost" size="icon" className="text-slate-400 hover:text-blue-600">
                          <FileText className="h-4 w-4" />
                       </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
         <Card className="border-none shadow-sm">
            <CardHeader className="border-b border-slate-50">
               <CardTitle className="text-md font-bold text-slate-900">Répartition par Catégorie</CardTitle>
            </CardHeader>
            <CardContent className="h-64 flex items-center justify-center text-slate-400 font-medium">
               [Graphique à barres des dépenses par poste]
            </CardContent>
         </Card>

         <Card className="border-none shadow-sm bg-rose-600 text-white">
            <CardContent className="p-8">
               <h3 className="text-2xl font-black leading-tight">Optimisation des coûts</h3>
               <p className="text-rose-100 mt-2 font-medium">Vos dépenses de maintenance sont 15% plus élevées que le trimestre dernier. Souhaitez-vous auditer les contrats fournisseurs ?</p>
               <div className="mt-8 flex gap-3">
                  <Button className="bg-white text-rose-600 hover:bg-rose-50 font-black rounded-xl">Lancer un Audit</Button>
                  <Button variant="link" className="text-white font-bold text-xs uppercase tracking-widest">Plus tard</Button>
               </div>
            </CardContent>
         </Card>
      </div>
    </div>
  );
}
