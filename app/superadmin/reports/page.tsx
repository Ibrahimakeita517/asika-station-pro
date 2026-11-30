"use client";

import { useEffect, useState } from "react";
import {
  BarChart3,
  TrendingUp,
  Users,
  Building2,
  Download,
  Calendar,
  Filter,
  ArrowUpRight,
  ArrowDownRight,
  PieChart,
  Activity,
  FileText
} from "lucide-react";
import { getSuperAdminStats } from "@/app/actions/superadmin";

export default function ReportsPage() {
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

  const reportTypes = [
    { name: "Rapport de Croissance", description: "Évolution des inscriptions entreprises", icon: TrendingUp },
    { name: "Analyse des Revenus", description: "Détails des paiements et abonnements", icon: FileText },
    { name: "Performance Stations", description: "Activité globale par région/entreprise", icon: Activity },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-neutral-900 tracking-tight uppercase">RAPPORTS & ANALYSES</h1>
          <p className="text-neutral-500 font-medium mt-1">Données consolidées de l'ensemble de la plateforme</p>
        </div>
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-5 py-3 text-xs font-black uppercase tracking-widest text-neutral-600 bg-white border-2 border-neutral-100 rounded-2xl hover:bg-neutral-50 transition-all">
            <Calendar className="h-4 w-4" />
            Derniers 30 jours
          </button>
          <button className="flex items-center gap-2 px-6 py-3 text-xs font-black uppercase tracking-widest text-white bg-orange-600 rounded-2xl hover:bg-orange-700 transition-all shadow-xl shadow-orange-900/20">
            <Download className="h-4 w-4" />
            Exporter PDF
          </button>
        </div>
      </div>

      {/* Quick Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: "Croissance Clients", value: "+12%", trend: "up", icon: Building2 },
          { label: "Taux de Conversion", value: "64%", trend: "up", icon: PieChart },
          { label: "Revenu Moyen / Client", value: "45k F", trend: "down", icon: TrendingUp },
          { label: "Utilisateurs Actifs", value: "852", trend: "up", icon: Users },
        ].map((item, i) => (
          <div key={i} className="bg-white p-6 rounded-[2rem] border border-neutral-100 shadow-sm">
            <div className="flex justify-between items-start mb-4">
              <div className="h-10 w-10 rounded-xl bg-neutral-50 flex items-center justify-center text-neutral-400">
                <item.icon className="h-5 w-5" />
              </div>
              <span className={`flex items-center text-[10px] font-black ${item.trend === 'up' ? 'text-emerald-500' : 'text-rose-500'}`}>
                {item.trend === 'up' ? <ArrowUpRight className="h-3 w-3 mr-0.5" /> : <ArrowDownRight className="h-3 w-3 mr-0.5" />}
                {item.value}
              </span>
            </div>
            <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">{item.label}</p>
            <p className="text-xl font-black text-neutral-900 mt-1">Consulter</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Graphique simulé */}
        <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] border border-neutral-100 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xs font-black text-neutral-900 uppercase tracking-[0.2em] flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-orange-600" />
              Évolution des Revenus (FCFA)
            </h3>
            <div className="flex gap-2">
              <div className="flex items-center gap-1.5 px-3 py-1 bg-neutral-50 rounded-lg text-[9px] font-black uppercase text-neutral-500">
                <div className="h-1.5 w-1.5 rounded-full bg-orange-500" /> Abonnements
              </div>
              <div className="flex items-center gap-1.5 px-3 py-1 bg-neutral-50 rounded-lg text-[9px] font-black uppercase text-neutral-500">
                <div className="h-1.5 w-1.5 rounded-full bg-neutral-300" /> Objectif
              </div>
            </div>
          </div>

          <div className="h-64 flex items-end justify-between gap-4 px-2">
            {[40, 65, 45, 80, 55, 90, 75, 60, 85, 95, 70, 100].map((height, i) => (
              <div key={i} className="flex-1 group relative">
                <div className="absolute -top-8 left-1/2 -translate-x-1/2 bg-neutral-900 text-white text-[9px] font-black py-1 px-2 rounded opacity-0 group-hover:opacity-100 transition-opacity">
                  {height}k
                </div>
                <div
                  className="w-full bg-neutral-100 rounded-t-lg group-hover:bg-orange-500 transition-colors cursor-pointer"
                  style={{ height: `${height}%` }}
                />
              </div>
            ))}
          </div>
          <div className="flex justify-between mt-6 px-2 text-[9px] font-black text-neutral-400 uppercase tracking-widest">
            <span>Jan</span><span>Fév</span><span>Mar</span><span>Avr</span><span>Mai</span><span>Juin</span>
            <span>Juil</span><span>Août</span><span>Sep</span><span>Oct</span><span>Nov</span><span>Déc</span>
          </div>
        </div>

        {/* Types de rapports */}
        <div className="space-y-6">
          <div className="bg-[#171717] p-8 rounded-[2.5rem] text-white shadow-xl shadow-neutral-900/20">
            <h3 className="text-sm font-black uppercase tracking-widest mb-6">Générer un Rapport</h3>
            <div className="space-y-3">
              {reportTypes.map((type, i) => (
                <button key={i} className="w-full group flex items-center gap-4 p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/5 transition-all text-left">
                  <div className="h-10 w-10 rounded-xl bg-white/5 flex items-center justify-center text-orange-500 group-hover:scale-110 transition-transform">
                    <type.icon className="h-5 w-5" />
                  </div>
                  <div>
                    <p className="text-xs font-black uppercase tracking-widest">{type.name}</p>
                    <p className="text-[9px] text-neutral-500 font-bold mt-0.5">{type.description}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="bg-orange-50 p-6 rounded-[2rem] border border-orange-100">
            <div className="flex items-start gap-3">
              <TrendingUp className="h-5 w-5 text-orange-600 shrink-0" />
              <div>
                <p className="text-[10px] font-black text-orange-800 uppercase tracking-widest">Insight Plateforme</p>
                <p className="text-[10px] text-orange-600 font-bold mt-1 leading-relaxed">
                  Le volume de données traitées a augmenté de 25% ce mois-ci. Pensez à vérifier l'espace de stockage des backups.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
