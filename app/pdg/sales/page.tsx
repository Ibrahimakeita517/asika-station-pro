import {
  TrendingUp,
  BarChart3,
  Calendar,
  Download,
  Filter,
  ArrowUpRight,
  Fuel
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getSalesData, getGlobalTrends } from "@/app/actions/pdg";
import SalesTrendChart from "@/components/pdg/SalesTrendChart";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

export const dynamic = "force-dynamic";

export default async function PdgSalesPage() {
  const { salesByStation, global } = await getSalesData();
  const trends = await getGlobalTrends();

  return (
    <div className="space-y-8 pb-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-brand-orange text-xs font-black uppercase tracking-[0.3em] mb-2">ASIKA STATIONS • Finance</p>
          <h1 className="text-4xl font-black text-brand-black tracking-tighter">Ventes & <span className="text-slate-400">Chiffre d'Affaires</span></h1>
        </div>
        <div className="flex gap-3">
           <Button variant="outline" className="h-12 border-slate-200 text-brand-black font-black text-xs uppercase tracking-widest rounded-2xl flex gap-2 bg-white shadow-sm">
             <Calendar className="h-4 w-4 text-brand-orange" />
             Période Actuelle
           </Button>
           <Button className="h-12 bg-brand-black hover:bg-slate-800 text-white font-black text-xs uppercase tracking-widest rounded-2xl shadow-xl shadow-brand-black/20 flex gap-2">
             <Download className="h-4 w-4 text-brand-orange" />
             Exporter les données
           </Button>
        </div>
      </div>

      {/* Sommaire des ventes */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="border-none shadow-2xl shadow-slate-200/50 bg-brand-black text-white rounded-[2rem]">
          <CardContent className="p-8">
            <p className="text-[10px] font-black text-brand-orange uppercase tracking-[0.2em]">CA Consolidé</p>
            <p className="text-4xl font-black mt-4 tracking-tighter"><CurrencyAmount amount={global.totalAmount} /></p>
            <div className="flex items-center mt-6 text-brand-orange text-[10px] font-black uppercase tracking-widest">
              <ArrowUpRight className="h-4 w-4 mr-2" />
              Réseau Global ASIKA
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-2xl shadow-slate-200/50 bg-white rounded-[2rem]">
          <CardContent className="p-8">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Volume Total Vendu</p>
            <p className="text-4xl font-black mt-4 text-brand-black tracking-tighter">{global.totalVolume.toLocaleString()} Litres</p>
            <div className="flex items-center mt-6 text-emerald-600 text-[10px] font-black uppercase tracking-widest">
              Consolidation multi-stations
            </div>
          </CardContent>
        </Card>

        <Card className="border-none shadow-2xl shadow-slate-200/50 bg-white rounded-[2rem]">
          <CardContent className="p-8">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Marge Brute Estimée</p>
            <p className="text-4xl font-black mt-4 text-brand-black tracking-tighter"><CurrencyAmount amount={global.totalAmount * 0.15} /></p>
            <div className="flex items-center mt-6 text-brand-orange text-[10px] font-black uppercase tracking-widest">
              Taux estimé: 15%
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Graphique de Tendance Global */}
      <Card className="border-none shadow-2xl shadow-slate-200/50 rounded-[3rem] overflow-hidden bg-white">
        <CardHeader className="p-8 pb-0">
          <CardTitle className="text-xl font-black text-brand-black flex items-center gap-3 uppercase tracking-tighter">
            <div className="h-2 w-8 bg-brand-orange rounded-full"></div>
            Évolution des Ventes (30 jours)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-8 h-[400px]">
          <SalesTrendChart data={trends.daily} />
        </CardContent>
      </Card>

      {/* Tableau détaillé */}
      <Card className="border-none shadow-2xl shadow-slate-200/50 rounded-[3rem] overflow-hidden bg-white">
        <CardHeader className="p-8 border-b border-slate-50 flex flex-row items-center justify-between">
          <CardTitle className="text-xl font-black text-brand-black uppercase tracking-tighter">Détails par Station</CardTitle>
          <Button variant="ghost" size="sm" className="text-brand-orange font-black text-[10px] uppercase tracking-widest hover:bg-brand-orange/10">
            <Filter className="h-4 w-4 mr-2" /> Filtrer par zone
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                  <th className="px-6 py-4">Station</th>
                  <th className="px-6 py-4">Volume (L)</th>
                  <th className="px-6 py-4">CA Réalisé</th>
                  <th className="px-6 py-4">Statut Opérationnel</th>
                  <th className="px-6 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {salesByStation.map((item, i) => (
                  <tr key={i} className="hover:bg-slate-50/50 transition-all group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-xl bg-brand-black flex items-center justify-center text-brand-orange group-hover:scale-110 transition-transform">
                          <Fuel className="h-5 w-5" />
                        </div>
                        <span className="font-black text-brand-black">{item.stationName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 font-bold text-slate-700">{item.totalVolume.toLocaleString()} L</td>
                    <td className="px-6 py-4 font-black text-brand-black"><CurrencyAmount amount={item.totalAmount} /></td>
                    <td className="px-6 py-4">
                      <div className="flex items-center font-black text-[10px] text-emerald-600 uppercase tracking-widest bg-emerald-50 px-3 py-1 rounded-full w-fit">
                        <TrendingUp className="h-3 w-3 mr-1" />
                        Actif
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <Button variant="ghost" size="sm" className="rounded-xl font-black text-[10px] uppercase tracking-widest text-brand-orange hover:bg-brand-orange/10">Explorer →</Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
