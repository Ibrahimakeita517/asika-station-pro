"use client";

import { useEffect, useState } from "react";
import {
  Users,
  Building2,
  CreditCard,
  TrendingUp,
  AlertCircle,
  MapPin,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  DollarSign,
  ShieldCheck,
  Database
} from "lucide-react";
import { getSuperAdminStats } from "@/app/actions/superadmin";

export default function SuperAdminDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        const data = await getSuperAdminStats();
        setStats(data);
      } catch (error) {
        console.error("Failed to load stats", error);
      } finally {
        setLoading(false);
      }
    }
    loadStats();
  }, []);

  if (loading) {
    return (
      <div className="animate-pulse space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-white rounded-[2rem] shadow-sm border border-neutral-100"></div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 h-96 bg-white rounded-[2rem] shadow-sm border border-neutral-100"></div>
          <div className="h-96 bg-white rounded-[2rem] shadow-sm border border-neutral-100"></div>
        </div>
      </div>
    );
  }

  const statCards = [
    {
      title: "Entreprises",
      value: stats?.totalCompanies || 0,
      subValue: `${stats?.activeCompanies || 0} actives`,
      icon: Building2,
      color: "bg-orange-600",
      trend: "+12%",
      trendUp: true
    },
    {
      title: "Stations Totales",
      value: stats?.totalStations || 0,
      subValue: "Dans 12 pays",
      icon: MapPin,
      color: "bg-[#171717]",
      trend: "+5%",
      trendUp: true
    },
    {
      title: "Chiffre d'Affaires",
      value: `${(parseFloat(stats?.totalRevenue || "0") / 1000000).toFixed(1)}M`,
      subValue: "FCFA total cumulé",
      icon: TrendingUp,
      color: "bg-orange-600",
      trend: "+18%",
      trendUp: true
    },
    {
      title: "Paiements en attente",
      value: stats?.pendingPayments || 0,
      subValue: "À vérifier",
      icon: Clock,
      color: "bg-[#171717]",
      trend: "-2",
      trendUp: false
    }
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black text-neutral-900 tracking-tight">Tableau de Bord SaaS</h1>
        <p className="text-neutral-500 font-medium">Vue d'ensemble de la plateforme STATION PRO</p>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <div key={index} className="bg-white p-6 rounded-[2rem] shadow-sm border border-neutral-100 hover:shadow-md transition-shadow group">
            <div className="flex items-start justify-between">
              <div className={`p-4 rounded-2xl text-white ${stat.color} shadow-lg shadow-orange-900/10 group-hover:scale-110 transition-transform`}>
                <stat.icon className="h-6 w-6" />
              </div>
              <div className={`flex items-center gap-1 text-[10px] font-black px-2.5 py-1 rounded-full ${stat.trendUp ? 'bg-orange-50 text-orange-600' : 'bg-neutral-50 text-neutral-600'}`}>
                {stat.trendUp ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                {stat.trend}
              </div>
            </div>
            <div className="mt-6">
              <h3 className="text-neutral-500 text-xs font-black uppercase tracking-widest">{stat.title}</h3>
              <div className="flex items-baseline gap-2 mt-1">
                <p className="text-3xl font-black text-neutral-900">{stat.value}</p>
              </div>
              <p className="text-[10px] text-neutral-400 font-bold uppercase mt-2 tracking-wider">{stat.subValue}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Column - Growth & Invoices */}
        <div className="lg:col-span-2 space-y-8">
          {/* Revenue Chart Placeholder */}
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-neutral-100">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-xl font-black text-neutral-900">Évolution des revenus (12 mois)</h2>
              <select className="text-xs font-bold border-neutral-200 rounded-xl focus:ring-orange-500 bg-neutral-50 p-2 outline-none">
                <option>ANNÉE 2026</option>
                <option>ANNÉE 2025</option>
              </select>
            </div>
            <div className="h-64 flex items-end justify-between gap-3 px-2">
              {stats?.revenueHistory?.length > 0 ? (
                stats.revenueHistory.map((data: any, i: number) => {
                  const maxAmount = Math.max(...stats.revenueHistory.map((d: any) => d.amount), 1);
                  const height = (data.amount / maxAmount) * 100;
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-3 group">
                      <div
                        className="w-full bg-orange-600 rounded-t-xl hover:bg-orange-500 transition-all cursor-pointer relative"
                        style={{ height: `${height}%` }}
                      >
                        <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-[#171717] text-white text-[10px] font-black px-3 py-1.5 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xl z-10">
                          {data.amount.toLocaleString()} FCFA
                        </div>
                      </div>
                      <span className="text-[10px] text-neutral-400 uppercase font-black tracking-tighter">
                        {data.month}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="w-full h-full flex items-center justify-center text-neutral-300 font-black uppercase text-[10px] tracking-widest italic">
                  Aucune donnée de revenu confirmée
                </div>
              )}
            </div>
          </div>

          {/* Recent Payments */}
          <div className="bg-white rounded-[2.5rem] shadow-sm border border-neutral-100 overflow-hidden">
            <div className="p-8 border-b border-neutral-100 flex items-center justify-between">
              <h2 className="text-xl font-black text-neutral-900">Derniers Paiements</h2>
              <button className="text-orange-600 text-xs font-black hover:text-orange-700 flex items-center gap-1 uppercase tracking-widest">
                Voir tout <ChevronRight className="h-4 w-4" />
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-neutral-50 text-neutral-400 text-[10px] font-black uppercase tracking-[0.2em]">
                  <tr>
                    <th className="px-8 py-4">Entreprise</th>
                    <th className="px-8 py-4">Montant</th>
                    <th className="px-8 py-4">Mode</th>
                    <th className="px-8 py-4">Date</th>
                    <th className="px-8 py-4 text-right">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {stats?.recentPayments?.length > 0 ? (
                    stats.recentPayments.map((payment: any) => (
                      <tr key={payment.id} className="hover:bg-neutral-50 transition-colors">
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-4">
                            <div className="h-10 w-10 rounded-2xl bg-orange-50 flex items-center justify-center text-xs font-black text-orange-600 uppercase">
                              {payment.company?.name?.charAt(0) || 'E'}
                            </div>
                            <div>
                              <p className="text-sm font-black text-neutral-900">{payment.company?.name || "Entreprise Inconnue"}</p>
                              <p className="text-[10px] text-neutral-400 font-bold uppercase">Paiement Abonnement</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-8 py-5 text-sm font-black text-neutral-900">{parseFloat(payment.amount).toLocaleString()} FCFA</td>
                        <td className="px-8 py-5 text-[10px] text-neutral-500 uppercase font-black">{payment.method}</td>
                        <td className="px-8 py-5 text-[10px] text-neutral-500 font-bold">
                          {new Date(payment.paymentDate).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase()}
                        </td>
                        <td className="px-8 py-5 text-right">
                          <span className={`px-3 py-1.5 rounded-xl text-[10px] font-black uppercase border ${
                            payment.status === 'CONFIRMED' ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                            payment.status === 'PENDING' ? 'bg-orange-50 text-orange-600 border-orange-100' :
                            'bg-neutral-100 text-neutral-900 border-neutral-200'
                          }`}>
                            {payment.status === 'CONFIRMED' ? 'Confirmé' : payment.status === 'PENDING' ? 'En attente' : payment.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-8 py-20 text-center text-neutral-400 font-black uppercase text-[10px] tracking-widest italic">
                        Aucun paiement récent enregistré
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column - Status Distribution & Support */}
        <div className="space-y-8">
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-neutral-100">
            <h2 className="text-xl font-black text-neutral-900 mb-8">Répartition par Plan</h2>
            <div className="space-y-6">
              {stats?.planDistribution?.length > 0 ? (
                stats.planDistribution.map((plan: any, i: number) => (
                  <div key={i} className="space-y-3">
                    <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                      <span className="text-neutral-700">{plan.label}</span>
                      <span className="text-neutral-900">{plan.count}</span>
                    </div>
                    <div className="h-3 w-full bg-neutral-100 rounded-full overflow-hidden p-0.5">
                      <div
                        className={`h-full rounded-full ${
                          i === 0 ? 'bg-orange-600' : i === 1 ? 'bg-[#171717]' : 'bg-neutral-300'
                        }`}
                        style={{ width: `${plan.percent}%` }}
                      ></div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-center text-neutral-300 font-black uppercase text-[10px] tracking-widest italic py-10">
                  Aucun plan actif
                </p>
              )}
            </div>
          </div>

          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-neutral-100">
            <h2 className="text-xl font-black text-neutral-900 mb-8">Santé Plateforme</h2>
            <div className="space-y-6">
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-orange-50 flex items-center justify-center text-orange-600 shadow-sm">
                  <ShieldCheck className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-black text-neutral-900">Systèmes Opérationnels</p>
                  <p className="text-[10px] text-orange-600 font-black uppercase">99.9% Uptime</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-neutral-100 flex items-center justify-center text-neutral-900 shadow-sm">
                  <Database className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-black text-neutral-900">Sauvegarde</p>
                  <p className="text-[10px] text-neutral-500 font-black uppercase tracking-widest">Effectuée il y a 2h</p>
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-2xl bg-neutral-900 flex items-center justify-center text-white shadow-sm">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <div>
                  <p className="text-sm font-black text-neutral-900">Sécurité</p>
                  <p className="text-[10px] text-orange-500 font-black uppercase tracking-widest">3 tentatives bloquées</p>
                </div>
              </div>
            </div>
            <button className="mt-10 w-full py-5 bg-[#171717] text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-black transition-colors shadow-xl">
              Journal de sécurité
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
