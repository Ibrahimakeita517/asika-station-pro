import {
  ShieldCheck,
  AlertOctagon,
  TrendingUp,
  Banknote,
  Package,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  CheckCircle2,
  AlertCircle,
  Hash,
  Users,
  Search,
  Filter,
  FileBarChart
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { getControllerDashboardStats } from "@/app/actions/audit";
import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import StationFilter from "@/components/controleur/StationFilter";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

export const dynamic = "force-dynamic";

export default async function ControllerDashboard({
  searchParams,
}: {
  searchParams: Promise<{ stationId?: string }>;
}) {
  const user = await getSessionUser();
  if (!user || (user.role !== 'CONTROLEUR' && user.role !== 'ADMIN' && user.role !== 'PDG')) {
    redirect("/login");
  }

  const { stationId } = await searchParams;
  const data = await getControllerDashboardStats(stationId);

  if (!data) {
    return <div className="p-8 text-center text-slate-500">Chargement des données impossible...</div>;
  }

  const stats = [
    {
      label: "Anomalies Détectées",
      value: data.stats.anomalies.total.toString(),
      sub: `${data.stats.anomalies.critical} critiques`,
      icon: AlertOctagon,
      color: "text-brand-orange",
      bg: "bg-brand-orange/10"
    },
    {
      label: "Chiffre d'affaires",
      value: <CurrencyAmount amount={data.stats.sales.totalAmount} />,
      sub: stationId ? "Cumul station" : "Cumul entreprise",
      detail: `${data.stats.sales.totalLiters.toLocaleString()} L cumulés · ${data.stats.sales.todayLiters.toLocaleString()} L aujourd'hui`,
      icon: ShieldCheck,
      color: "text-brand-orange",
      bg: "bg-brand-orange/10"
    },
    {
      label: "Écarts Financiers",
      value: <CurrencyAmount amount={data.stats.gaps.total} />,
      sub: "Cumul total",
      icon: Banknote,
      color: data.stats.gaps.total < 0 ? "text-rose-600" : "text-emerald-600",
      bg: data.stats.gaps.total < 0 ? "bg-rose-50" : "bg-emerald-50"
    },
    {
      label: "Alertes Stocks",
      value: data.stats.stocks.alerts > 0 ? data.stats.stocks.alerts.toString() : "OK",
      sub: data.stats.stocks.alerts > 0 ? "Cuves bas niveau" : "Niveaux corrects",
      icon: Package,
      color: data.stats.stocks.alerts > 0 ? "text-amber-600" : "text-emerald-600",
      bg: data.stats.stocks.alerts > 0 ? "bg-amber-50" : "bg-emerald-50"
    },
  ];

  return (
    <div className="space-y-8 pb-12">
      {/* Header Audit */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-black tracking-tight flex items-center gap-3">
            Tableau de Bord Audit
            <span className="bg-brand-orange/10 text-brand-orange text-xs font-black px-2 py-1 rounded-full uppercase tracking-tighter">Accès {user.role}</span>
          </h1>
          <p className="text-slate-500 font-medium">Surveillance et conformité {stationId ? "de la station sélectionnée" : "multi-stations"}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <StationFilter stations={data.stations} />
          <Link href="/controleur/reports/new" className="flex items-center gap-2 px-4 py-2 bg-brand-black text-white text-sm font-bold rounded-xl shadow-lg hover:bg-slate-800 transition-all">
            <FileBarChart className="h-4 w-4 text-brand-orange" />
            Générer Rapport d'Audit
          </Link>
        </div>
      </div>

      {/* 1. Indicateurs de Risques */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all group">
            <div className="flex items-start justify-between mb-4">
              <div className={`${stat.bg} p-3 rounded-2xl group-hover:rotate-6 transition-transform`}>
                <stat.icon className={`h-6 w-6 ${stat.color}`} />
              </div>
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stat.sub}</span>
            </div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
            <p className="text-3xl font-black text-brand-black mt-1">{stat.value}</p>
            {"detail" in stat && (
              <p className="mt-1 text-[10px] font-semibold text-slate-400">{stat.detail}</p>
            )}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Dernières Anomalies Détectées */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-50 flex items-center justify-between">
            <h2 className="font-black text-brand-black flex items-center gap-2">
              <AlertOctagon className="h-5 w-5 text-brand-orange" />
              Anomalies récentes
            </h2>
            <Link href="/controleur/anomalies" className="text-xs font-bold text-brand-orange hover:bg-brand-orange/5 px-3 py-1.5 rounded-lg transition-all">Voir tout le registre</Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-slate-50/50">
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">ID / Type</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Station</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Gravité</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Statut</th>
                  <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.recentAnomalies.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-slate-400 italic">Aucune anomalie détectée.</td>
                  </tr>
                ) : (
                  data.recentAnomalies.map((anomaly) => (
                    <tr key={anomaly.id} className="hover:bg-slate-50 transition-all group">
                      <td className="px-6 py-4">
                        <p className="text-sm font-bold text-brand-black">{anomaly.type}</p>
                        <p className="text-[10px] text-slate-400 font-medium tracking-tighter">{anomaly.id.slice(0, 8)} • {new Date(anomaly.detectedAt).toLocaleDateString()}</p>
                      </td>
                      <td className="px-6 py-4 text-sm font-medium text-slate-600">{anomaly.station?.name || "N/A"}</td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "text-[10px] font-black px-2 py-1 rounded-lg",
                          anomaly.severity === 'CRITICAL' ? 'bg-red-100 text-red-700' :
                          anomaly.severity === 'HIGH' ? 'bg-brand-orange/10 text-brand-orange' : 'bg-amber-100 text-amber-700'
                        )}>
                          {anomaly.severity}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5">
                          <div className={cn("h-1.5 w-1.5 rounded-full", anomaly.status === 'NEW' ? 'bg-brand-orange animate-pulse' : 'bg-slate-400')}></div>
                          <span className="text-[10px] font-bold text-slate-500 uppercase">{anomaly.status}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <Link href={`/controleur/anomalies/${anomaly.id}`} className="text-xs font-bold text-brand-orange hover:underline">Analyser</Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Résumé de Conformité */}
        <div className="space-y-6">
          <div className="bg-brand-black rounded-3xl p-6 text-white shadow-xl shadow-brand-black/20">
            <h2 className="font-bold text-slate-400 text-xs uppercase tracking-widest mb-6">Conformité des Services</h2>
            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl">
                <div className="flex items-center gap-3">
                  <Hash className="h-5 w-5 text-brand-orange" />
                  <span className="text-sm font-bold">Index cohérents</span>
                </div>
                <span className="text-lg font-black text-emerald-400">92%</span>
              </div>
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl">
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-brand-orange" />
                  <span className="text-sm font-bold">Clôtures validées</span>
                </div>
                <span className="text-lg font-black text-emerald-400">100%</span>
              </div>
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl">
                <div className="flex items-center gap-3">
                  <Banknote className="h-5 w-5 text-rose-400" />
                  <span className="text-sm font-bold">Écarts critiques</span>
                </div>
                <span className="text-lg font-black text-rose-400">{data.stats.gaps.total < -100000 ? "ALERTE" : "OK"}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm">
            <h2 className="font-bold text-brand-black text-sm mb-4">Missions d'Audit</h2>
            <div className="flex items-center gap-4 mb-4">
              <div className="bg-brand-orange/10 p-3 rounded-2xl">
                <Clock className="h-6 w-6 text-brand-orange" />
              </div>
              <div>
                <p className="text-sm font-bold text-brand-black">Planning des contrôles</p>
                <p className="text-xs text-slate-500 font-medium">Consultez vos ordres de mission</p>
              </div>
            </div>
            <Link href="/controleur/missions" className="block text-center w-full py-2 bg-slate-100 text-slate-600 text-xs font-black uppercase tracking-widest rounded-xl hover:bg-slate-200 transition-all">
              Voir le planning
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
