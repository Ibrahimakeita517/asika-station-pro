import {
  Package,
  Droplets,
  AlertTriangle,
  TrendingUp,
  Download,
  ArrowRight,
  Truck,
  ShieldCheck
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getGlobalStockStatus } from "@/app/actions/pdg";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

export default async function PdgStocksPage() {
  const response = await getGlobalStockStatus();

  if (!response.success) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-xl font-bold text-red-600">Erreur</h2>
        <p className="text-slate-500">{response.error}</p>
      </div>
    );
  }

  const { stockSummary, recentDeliveries, criticalAnomalies } = response.data;

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-brand-orange text-xs font-black uppercase tracking-[0.3em] mb-2">ASIKA STATIONS • Logistique</p>
          <h1 className="text-4xl font-black text-brand-black tracking-tighter">Stocks & <span className="text-slate-400">Approvisionnements</span></h1>
        </div>
        <div className="flex gap-3">
           <Button className="h-12 bg-brand-black hover:bg-slate-800 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-xl shadow-brand-black/20 flex gap-2">
             <Truck className="h-4 w-4 text-brand-orange" />
             Planifier Livraison
           </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {stockSummary.map((stock, i) => (
          <Card key={i} className="border-none shadow-2xl shadow-slate-200/50 rounded-[2.5rem] bg-white overflow-hidden group">
             <CardContent className="p-8">
                <div className="flex justify-between items-start">
                   <div className="flex items-center gap-5">
                      <div className={`p-4 rounded-2xl transition-transform group-hover:scale-110 duration-500 ${stock.status === 'LOW' ? 'bg-rose-50 text-rose-600' : 'bg-brand-orange/10 text-brand-orange'}`}>
                         <Droplets className="h-7 w-7" />
                      </div>
                      <div>
                         <h3 className="text-xl font-black text-brand-black tracking-tighter uppercase">{stock.type}</h3>
                         <p className="text-[10px] text-slate-400 font-black uppercase tracking-widest mt-1">{stock.stations} Stations actives</p>
                      </div>
                   </div>
                   <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                     stock.status === 'LOW' ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
                   }`}>
                     {stock.status === 'LOW' ? 'Alerte Stock Bas' : 'Stock Optimal'}
                   </div>
                </div>

                <div className="mt-8 space-y-3">
                   <div className="flex justify-between text-[10px] font-black uppercase tracking-[0.2em]">
                      <span className="text-slate-400">Capacité Réseau</span>
                      <span className="text-brand-black">{stock.total.toLocaleString()} L / {stock.capacity.toLocaleString()} L</span>
                   </div>
                   <div className="h-4 w-full bg-slate-50 rounded-full overflow-hidden p-1 border border-slate-100">
                      <div
                        className={`h-full rounded-full transition-all duration-1000 ${stock.status === 'LOW' ? 'bg-rose-500' : 'bg-brand-orange'}`}
                        style={{ width: `${(stock.total / stock.capacity) * 100}%` }}
                      />
                   </div>
                </div>

                <div className="mt-8 flex justify-between items-center pt-6 border-t border-slate-50">
                   <div className="flex items-center gap-2 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      <TrendingUp className="h-4 w-4 text-emerald-500" />
                      Autonomie estimée: 12 jours
                   </div>
                   <Button variant="ghost" size="sm" className="text-brand-orange font-black text-[10px] uppercase tracking-widest hover:bg-brand-orange/10 rounded-xl">Détails Cuves →</Button>
                </div>
             </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <Card className="lg:col-span-2 border-none shadow-2xl shadow-slate-200/50 rounded-[3rem] overflow-hidden bg-white">
          <CardHeader className="p-8 border-b border-slate-50 flex flex-row items-center justify-between">
            <CardTitle className="text-xl font-black text-brand-black uppercase tracking-tighter">Historique des Livraisons</CardTitle>
            <Button variant="ghost" size="sm" className="text-brand-orange font-black text-[10px] uppercase tracking-widest hover:bg-brand-orange/10 rounded-xl">
              <Download className="h-4 w-4 mr-2" /> Rapport PDF
            </Button>
          </CardHeader>
          <CardContent className="p-0">
             <div className="overflow-x-auto">
                <table className="w-full text-left">
                   <thead>
                      <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                         <th className="px-6 py-4">Date</th>
                         <th className="px-6 py-4">Station</th>
                         <th className="px-6 py-4">Volume</th>
                         <th className="px-6 py-4">Fournisseur</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-50">
                      {recentDeliveries.map((delivery: any, i) => (
                         <tr key={i} className="hover:bg-slate-50/50 transition-all">
                            <td className="px-6 py-4 text-xs font-bold text-slate-500">
                               {format(new Date(delivery.receivedAt), 'dd MMM yyyy', { locale: fr })}
                            </td>
                            <td className="px-6 py-4 text-sm font-black text-brand-black">{delivery.station?.name}</td>
                            <td className="px-6 py-4 font-black text-brand-black">{parseFloat(delivery.quantityReceived).toLocaleString()} L</td>
                            <td className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">{delivery.supplier?.name}</td>
                         </tr>
                      ))}
                   </tbody>
                </table>
             </div>
             <div className="p-6 text-center bg-slate-50/50">
                <Button variant="link" className="text-[10px] font-black text-brand-black hover:text-brand-orange uppercase tracking-[0.2em]">Voir tout l'historique →</Button>
             </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-2xl shadow-slate-200/50 rounded-[3rem] overflow-hidden bg-white">
          <CardHeader className="p-8 border-b border-slate-50">
             <CardTitle className="text-xl font-black text-brand-black uppercase tracking-tighter">Alertes Critiques</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
             <div className="divide-y divide-slate-50">
                {criticalAnomalies.length > 0 ? (
                  criticalAnomalies.map((alert: any, i) => (
                    <div key={i} className="p-6 flex items-center gap-5 group hover:bg-slate-50 transition-all">
                      <div className={`h-12 w-12 rounded-2xl flex items-center justify-center transition-transform group-hover:rotate-6 ${
                        alert.severity === 'CRITICAL' ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-600'
                      }`}>
                          <AlertTriangle className="h-6 w-6" />
                      </div>
                      <div className="flex-1">
                          <p className="text-[10px] font-black text-brand-orange uppercase tracking-widest">{alert.station?.name}</p>
                          <p className="text-sm font-black text-brand-black leading-tight mt-1">{alert.description}</p>
                      </div>
                      <Button variant="ghost" size="icon" className="text-slate-200 group-hover:text-brand-orange transition-colors">
                          <ArrowRight className="h-5 w-5" />
                      </Button>
                    </div>
                  ))
                ) : (
                  <div className="p-16 text-center">
                    <div className="h-20 w-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                      <ShieldCheck className="h-10 w-10 text-slate-200" />
                    </div>
                    <p className="text-slate-400 font-black uppercase text-sm tracking-widest">Aucune alerte</p>
                  </div>
                )}
             </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
