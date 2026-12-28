import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { getPdgDashboardStats, getGlobalTrends, getGlobalPerformanceTrend } from "@/app/actions/pdg";
import {
  Banknote,
  Droplets,
  AlertTriangle,
  Building2,
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  Target,
  Clock,
  BellRing,
  ShieldCheck
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import SalesTrendChart from "@/components/pdg/SalesTrendChart";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";
import ExportGlobalPDF from "@/components/pdg/ExportGlobalPDF";

export const dynamic = "force-dynamic";

export default async function PdgDashboard() {
  const user = await getSessionUser();
  if (!user || user.role !== 'PDG') {
    redirect('/login');
  }

  const statsResponse = await getPdgDashboardStats();
  const trendsResponse = await getGlobalTrends();
  const perfTrendResponse = await getGlobalPerformanceTrend();

  if (!statsResponse.success || !trendsResponse.success || !perfTrendResponse.success) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-xl font-bold text-red-600">Erreur de chargement</h2>
        <p className="text-slate-500">{statsResponse.error || trendsResponse.error || perfTrendResponse.error}</p>
      </div>
    );
  }

  const { stats: dbStats, pendingApprovals, budgets } = statsResponse.data;
  const trends = trendsResponse.data;
  const perfTrend = perfTrendResponse.data;

  // Mapping des quotas depuis la DB
  const caBudget = budgets.find(b => b.category === 'REVENUE')?.planned || 55000000;
  const essenceBudget = budgets.find(b => b.category === 'ESSENCE_VOLUME')?.planned || 60000;
  const gasoilBudget = budgets.find(b => b.category === 'GASOIL_VOLUME')?.planned || 30000;

  const quotas = [
    { label: "Ventes Essence", current: dbStats.totalVolume * 0.6, target: essenceBudget, color: "bg-brand-orange" }, // Ratio arbitraire pour l'exemple si non ventilé
    { label: "Ventes Gasoil", current: dbStats.totalVolume * 0.4, target: gasoilBudget, color: "bg-brand-black" },
    { label: "CA Total", current: dbStats.totalCA / 1000000, target: caBudget / 1000000, color: "bg-emerald-600", suffix: "M" },
  ];

  const stats = [
    {
      title: "Chiffre d'Affaires Théorique",
      value: <CurrencyAmount amount={dbStats.totalCA} />,
      change: `${perfTrend.isUp ? '+' : '-'}${perfTrend.trend}%`,
      trend: perfTrend.isUp ? "up" : "down",
      icon: Banknote,
      color: "text-brand-orange",
      bg: "bg-brand-orange/10"
    },
    {
      title: "Recettes Encaissées",
      value: <CurrencyAmount amount={dbStats.totalReceived} />,
      change: `${Math.round((dbStats.totalReceived / (dbStats.totalCA || 1)) * 100)}%`,
      trend: dbStats.totalReceived >= dbStats.totalCA ? "up" : "down",
      icon: Target,
      color: "text-emerald-600",
      bg: "bg-emerald-50"
    },
    {
      title: "Reste à Encaisser",
      value: <CurrencyAmount amount={dbStats.totalPending} />,
      change: dbStats.totalPending > 0 ? "En attente" : "À jour",
      trend: dbStats.totalPending > 0 ? "down" : "up",
      icon: Clock,
      color: dbStats.totalPending > 0 ? "text-amber-600" : "text-emerald-600",
      bg: dbStats.totalPending > 0 ? "bg-amber-50" : "bg-emerald-50"
    },
    {
      title: "Écart Global (Cash)",
      value: <CurrencyAmount amount={dbStats.totalGap} />,
      change: dbStats.totalGap === 0 ? "0%" : dbStats.totalGap > 0 ? "Surplus" : "Déficit",
      trend: dbStats.totalGap >= 0 ? "up" : "down",
      icon: AlertTriangle,
      color: dbStats.totalGap >= 0 ? "text-emerald-600" : "text-brand-orange",
      bg: dbStats.totalGap >= 0 ? "bg-emerald-50" : "bg-brand-orange/10"
    }
  ];

  return (
    <div className="space-y-8 pb-10">
      <div className="flex justify-between items-end">
        <div>
          <p className="text-brand-orange text-xs font-black uppercase tracking-[0.3em] mb-2">ASIKA STATIONS • Global</p>
          <h1 className="text-4xl font-black text-brand-black tracking-tighter">Pilotage <span className="text-slate-400">Réseau</span></h1>
        </div>
        <div className="flex items-center gap-4">
          <ExportGlobalPDF stats={dbStats} quotas={quotas} />
          <div className="bg-white px-4 py-2 rounded-2xl border border-slate-100 shadow-sm">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Date du jour</p>
            <p className="text-sm font-bold text-brand-black">{format(new Date(), 'dd MMMM yyyy', { locale: fr })}</p>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <Card key={i} className="border-none shadow-2xl shadow-slate-200/50 overflow-hidden group hover:shadow-orange-900/5 transition-all duration-500 rounded-[2.5rem] bg-white">
            <CardContent className="p-8">
              <div className="flex justify-between items-start">
                <div className={`${stat.bg} p-4 rounded-2xl transition-transform group-hover:scale-110 duration-500`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
                <div className={`flex items-center text-[10px] font-black px-3 py-1.5 rounded-xl ${
                  stat.trend === 'up' ? 'bg-emerald-50 text-emerald-600' : 'bg-rose-50 text-rose-600'
                }`}>
                  {stat.trend === 'up' ? <ArrowUpRight className="h-3 w-3 mr-1" /> : <ArrowDownRight className="h-3 w-3 mr-1" />}
                  {stat.change}
                </div>
              </div>
              <div className="mt-8">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{stat.title}</p>
                <p className="text-3xl font-black text-brand-black mt-2 tracking-tighter">{stat.value}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Graphique Performance */}
        <Card className="lg:col-span-2 border-none shadow-2xl shadow-slate-200/50 rounded-[3rem] overflow-hidden bg-white">
          <CardHeader className="p-8 pb-0 flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-xl font-black flex items-center gap-3 text-brand-black uppercase tracking-tighter">
                <div className="h-2 w-8 bg-brand-orange rounded-full"></div>
                Performance Ventes
              </CardTitle>
            </div>
          </CardHeader>
          <CardContent className="p-8 h-[400px]">
            <SalesTrendChart data={trends.daily} />
          </CardContent>
        </Card>

        {/* Objectifs / Budgets */}
        <Card className="border-none shadow-2xl shadow-slate-200/50 rounded-[3rem] overflow-hidden bg-white">
          <CardHeader className="p-8 pb-0">
            <CardTitle className="text-xl font-black flex items-center gap-3 text-brand-black uppercase tracking-tighter">
              <div className="h-2 w-8 bg-brand-black rounded-full"></div>
              Quotas Mensuels
            </CardTitle>
          </CardHeader>
          <CardContent className="p-8 space-y-8">
            {quotas.map((obj, i) => (
              <div key={i} className="space-y-3">
                <div className="flex justify-between items-end">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{obj.label}</span>
                  <span className="text-sm font-black text-brand-black">{Math.round((obj.current / obj.target) * 100)}%</span>
                </div>
                <div className="h-4 w-full bg-slate-50 rounded-full overflow-hidden p-1 border border-slate-100">
                  <div
                    className={`h-full ${obj.color} rounded-full transition-all duration-1000`}
                    style={{ width: `${Math.min(100, (obj.current / obj.target) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Demandes d'Approbation - Version ASIKA */}
      <Card className="border-none shadow-2xl shadow-slate-200/50 rounded-[3rem] overflow-hidden bg-white">
        <CardHeader className="p-8 border-b border-slate-50">
          <div className="flex justify-between items-center">
            <CardTitle className="text-xl font-black text-brand-black uppercase tracking-tighter">Décisions en attente</CardTitle>
            <div className="bg-brand-orange/10 text-brand-orange px-4 py-1.5 rounded-full text-[10px] font-black uppercase">
              {pendingApprovals.length} NOUVELLES
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y divide-slate-50">
            {pendingApprovals.length > 0 ? (
              pendingApprovals.map((req) => (
                <div key={req.id} className="p-6 hover:bg-slate-50 transition-all flex items-center justify-between group">
                  <div className="flex items-center gap-4">
                    <div>
                      <p className="text-[10px] font-black text-brand-orange uppercase tracking-widest">{req.station.name}</p>
                      <p className="text-lg font-black text-brand-black">{req.title}</p>
                      <p className="text-xs text-slate-500 font-bold uppercase mt-1">{req.type}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-brand-black">
                      {req.amount ? <CurrencyAmount amount={req.amount} /> : "---"}
                    </p>
                    <div className="flex items-center justify-end gap-1 text-[10px] text-slate-400 font-bold uppercase mt-1">
                      <Clock className="h-3 w-3" />
                      {format(new Date(req.createdAt), 'Pp', { locale: fr })}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-16 text-center">
                <div className="h-20 w-20 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4">
                  <ShieldCheck className="h-10 w-10 text-slate-200" />
                </div>
                <p className="text-slate-400 font-black uppercase text-sm tracking-widest">Toutes les demandes ont été traitées</p>
              </div>
            )}
          </div>
          <div className="p-6 bg-slate-50/50 text-center">
            <Link href="/pdg/approvals" className="text-xs font-black text-brand-black hover:text-brand-orange transition-colors uppercase tracking-[0.2em]">
              Gérer toutes les autorisations →
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
