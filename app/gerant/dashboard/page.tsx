import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  TrendingUp,
  Droplets,
  Fuel,
  Banknote,
  Clock,
  Users,
  Zap,
  Package,
} from "lucide-react";
import Link from "next/link";
import { getManagerDashboardStats } from "@/app/actions/gerant";
import AutoRefresh from "@/components/gerant/AutoRefresh";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";
import ExportDashboardPDF from "@/components/gerant/ExportDashboardPDF";

export const dynamic = "force-dynamic";

export default async function ManagerDashboard({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const user = await getSessionUser();
  const { period = "today" } = await searchParams;

  if (!user || user.role !== 'GERANT') {
    redirect('/login');
  }

  const stationId = user.stationId;
  if (!stationId) {
    return <div className="p-8 text-center font-bold text-red-500">Erreur : Aucune station assignée.</div>;
  }

  const stats = await getManagerDashboardStats(stationId, period as 'today' | 'week');

  if (!stats) {
    return <div className="p-8 text-center text-slate-500">Chargement des données impossible...</div>;
  }

  const commercialStats = [
    {
      label: `CA Théorique (${period === 'today' ? '24h' : period === 'week' ? '7j' : '30j'})`,
      value: <CurrencyAmount amount={stats.commercial.theoretical} />,
      icon: TrendingUp,
      color: "text-brand-orange",
      bg: "bg-brand-orange/10",
      trend: period === 'today' ? "Aujourd'hui" : period === 'week' ? "Semaine" : "Mois"
    },
    {
      label: "Recettes Confirmées",
      value: <CurrencyAmount amount={stats.commercial.received} />,
      icon: Banknote,
      color: "text-emerald-600",
      bg: "bg-emerald-50",
      trend: "Validé"
    },
    {
      label: "Reste à Recevoir",
      value: <CurrencyAmount amount={stats.commercial.pending} />,
      icon: Clock,
      color: "text-amber-600",
      bg: "bg-amber-50",
      trend: "En attente"
    },
  ];

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-brand-black tracking-tight">Tableau de bord</h1>
          <p className="text-slate-500 font-medium">Supervision de la {user.station?.name || "Station"}</p>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <ExportDashboardPDF
            stationName={user.station?.name || "Station"}
            period={period}
            stats={stats}
          />
          <AutoRefresh interval={30000} />
          <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm">
            <Link
              href="/gerant/dashboard?period=today"
              className={`px-4 py-2 text-sm font-bold rounded-xl transition-all ${period === 'today' ? 'bg-brand-black text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              Jour
            </Link>
            <Link
              href="/gerant/dashboard?period=week"
              className={`px-4 py-2 text-sm font-bold rounded-xl transition-all ${period === 'week' ? 'bg-brand-black text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              Semaine
            </Link>
            <Link
              href="/gerant/dashboard?period=month"
              className={`px-4 py-2 text-sm font-bold rounded-xl transition-all ${period === 'month' ? 'bg-brand-black text-white shadow-lg' : 'text-slate-500 hover:bg-slate-50'}`}
            >
              Mois
            </Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {commercialStats.map((stat, i) => (
          <div key={i} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-all group">
            <div className="flex items-start justify-between mb-4">
              <div className={`${stat.bg} p-3 rounded-2xl group-hover:scale-110 transition-transform`}>
                <stat.icon className={`h-6 w-6 ${stat.color}`} />
              </div>
              <span className={`text-[10px] font-black px-2 py-1 rounded-lg ${stat.color === 'text-emerald-600' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                {stat.trend}
              </span>
            </div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{stat.label}</p>
            <p className="text-3xl font-black text-brand-black mt-1">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-50 flex items-center justify-between">
            <h2 className="font-black text-brand-black flex items-center gap-2">
              <Package className="h-5 w-5 text-brand-orange" />
              Niveaux des Cuves
            </h2>
            <Link href="/gerant/tanks" className="text-xs font-bold text-brand-orange hover:bg-brand-orange/5 px-3 py-1.5 rounded-lg transition-all">Gérer les stocks</Link>
          </div>
          <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-8">
            {stats.tanks.map((fuel, i) => (
              <div key={i} className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Droplets className={`h-5 w-5 ${fuel.isLow ? 'text-red-500' : 'text-brand-orange'}`} />
                    <span className="font-bold text-brand-black">{fuel.name} ({fuel.type})</span>
                  </div>
                  <span className={`text-[10px] font-black px-2 py-0.5 rounded ${fuel.isLow ? 'bg-red-500 text-white animate-pulse' : 'bg-emerald-500 text-white'}`}>
                    {fuel.isLow ? 'ALERTE STOCK' : 'EN STOCK'}
                  </span>
                </div>
                <div className="relative h-4 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`absolute inset-y-0 left-0 ${fuel.isLow ? 'bg-red-500' : 'bg-brand-orange'} transition-all duration-1000`}
                    style={{ width: `${fuel.percent}%` }}
                  ></div>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500 font-medium">Actuel : <b className="text-brand-black">{fuel.current.toLocaleString()} L</b></span>
                  <span className="text-slate-500 font-medium">Capacité : <b className="text-brand-black">{fuel.capacity.toLocaleString()} L</b></span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-brand-black rounded-3xl p-6 text-white shadow-xl shadow-slate-200 relative overflow-hidden">
          <div className="relative z-10">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-bold text-slate-400 text-xs uppercase tracking-widest flex items-center gap-2">
                <Zap className="h-4 w-4 text-brand-orange" />
                Supervision Live
              </h2>
              <div className="flex items-center gap-1.5 bg-white/5 px-2 py-1 rounded-lg border border-white/5">
                <div className="h-1.5 w-1.5 bg-emerald-500 rounded-full animate-pulse" />
                <span className="text-[8px] font-black text-emerald-500 uppercase tracking-widest">En Direct</span>
              </div>
            </div>
            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5 hover:bg-white/10 transition-colors">
                <div className="flex items-center gap-3">
                  <Users className="h-5 w-5 text-brand-orange" />
                  <span className="text-sm font-bold">Pompistes en service</span>
                </div>
                <span className="text-2xl font-black">{stats.live.activePompistes}</span>
              </div>
              <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5 hover:bg-white/10 transition-colors">
                <div className="flex items-center gap-3">
                  <Fuel className="h-5 w-5 text-emerald-400" />
                  <span className="text-sm font-bold">Shifts Actifs</span>
                </div>
                <span className="text-2xl font-black text-emerald-400">{stats.live.activePumps}</span>
              </div>
            </div>
            <Link
              href="/gerant/assignments"
              className="block text-center w-full mt-8 py-4 bg-brand-orange hover:bg-orange-600 text-white font-black text-xs uppercase tracking-widest rounded-2xl transition-all shadow-lg shadow-orange-900/20 active:scale-95"
            >
              Détail du service
            </Link>
          </div>
          <div className="absolute top-0 right-0 w-32 h-32 bg-brand-orange/10 rounded-full -mr-16 -mt-16 blur-2xl"></div>
        </div>
      </div>
    </div>
  );
}
