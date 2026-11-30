"use client";

import React, { useState } from "react";
import {
  Droplets,
  AlertTriangle,
  History,
  ArrowDown,
  ArrowUp,
  PlusCircle,
  Search,
  Filter,
  CheckCircle2,
  ShieldAlert
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { createAnomaly } from "@/app/actions/audit";
import { toast } from "sonner";

interface Tank {
  id: string;
  name: string;
  fuelType: string;
  capacity: string;
  currentStock: string;
  alertThreshold: string;
  lastInventoryDate: Date | null;
  stationId: string;
}

interface AuditHistory {
  id: string;
  createdAt: Date;
  title: string;
  description: string;
  amount: string | null;
  status: string;
  station: { name: string, companyId: string };
  requester: { name: string };
}

interface Props {
  tanks: Tank[];
  history: AuditHistory[];
  userId: string;
}

export default function StockAuditControl({ tanks, history, userId }: Props) {
  const [search, setSearch] = useState("");

  const handleReportAnomaly = async (tank: Tank, gap: number) => {
    const description = `Écart de stock détecté sur la cuve ${tank.name}. Écart estimé: ${gap} L.`;

    const result = await createAnomaly({
      companyId: (tank as any).companyId || history[0]?.station?.companyId, // We need companyId
      stationId: tank.stationId,
      category: "STOCK",
      type: "STOCK_GAP",
      severity: Math.abs(gap) > 200 ? "HIGH" : "MEDIUM",
      description,
      relatedObjectId: tank.id,
      detectedById: userId
    });

    if (result.success) {
      toast.success("Anomalie de stock signalée avec succès");
    } else {
      toast.error("Erreur lors du signalement");
    }
  };

  const filteredTanks = tanks.filter(t =>
    t.name.toLowerCase().includes(search.toLowerCase()) ||
    t.fuelType.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-8">
      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-4 items-center justify-between bg-white p-4 rounded-3xl border border-slate-100 shadow-sm">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Rechercher une cuve ou un carburant..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-2xl text-sm font-medium focus:ring-2 focus:ring-blue-500/20"
          />
        </div>
        <div className="flex gap-2">
            <button className="p-3 bg-slate-50 rounded-2xl text-slate-600 hover:bg-slate-100 transition-all">
                <Filter className="h-5 w-5" />
            </button>
        </div>
      </div>

      {/* Tank Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTanks.map((tank) => {
          const stockPercent = (Number(tank.currentStock) / Number(tank.capacity)) * 100;
          const isLow = Number(tank.currentStock) <= Number(tank.alertThreshold);

          return (
            <div key={tank.id} className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden group hover:shadow-md transition-all">
              <div className="p-8">
                <div className="flex items-center justify-between mb-6">
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "h-12 w-12 rounded-2xl flex items-center justify-center shadow-sm",
                      tank.fuelType === 'ESSENCE' ? 'bg-amber-50 text-amber-600' : 'bg-blue-50 text-blue-600'
                    )}>
                      <Droplets className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-black text-slate-900 uppercase text-sm tracking-tight">{tank.name}</h3>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{tank.fuelType}</p>
                    </div>
                  </div>
                  {isLow && (
                    <div className="flex flex-col items-end">
                        <span className="bg-rose-500 text-white text-[8px] font-black px-2 py-1 rounded-lg uppercase animate-pulse">Alerte Stock</span>
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  <div>
                    <div className="flex justify-between items-end mb-2">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Niveau Actuel</span>
                        <span className="text-xl font-black text-slate-900 font-mono">
                            {Number(tank.currentStock).toLocaleString()} <span className="text-xs text-slate-400">L</span>
                        </span>
                    </div>
                    <div className="h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={cn(
                          "h-full transition-all duration-1000",
                          isLow ? "bg-rose-500" : tank.fuelType === 'ESSENCE' ? "bg-amber-500" : "bg-blue-600"
                        )}
                        style={{ width: `${Math.min(stockPercent, 100)}%` }}
                      ></div>
                    </div>
                    <div className="flex justify-between mt-2 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">
                      <span>Vide</span>
                      <span>Capacité: {Number(tank.capacity).toLocaleString()} L</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-slate-50/50 px-8 py-4 flex items-center justify-between border-t border-slate-100">
                <div className="flex items-center gap-2 text-[10px] font-bold text-slate-400 uppercase">
                  <History className="h-3 w-3" />
                  {tank.lastInventoryDate ? format(new Date(tank.lastInventoryDate), 'dd MMM yyyy', { locale: fr }) : 'Aucun audit'}
                </div>
                <button className="text-[10px] font-black text-blue-600 uppercase hover:text-blue-700 tracking-widest">
                  Détails
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Real Audit History Table */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-8 border-b border-slate-50 flex items-center justify-between">
          <div>
            <h2 className="font-black text-slate-900 flex items-center gap-3 text-lg">
              <ShieldAlert className="h-6 w-6 text-orange-500" />
              Analyse des Écarts & Jaugeages
            </h2>
            <p className="text-xs text-slate-500 font-medium mt-1">Historique des relevés physiques vs théoriques</p>
          </div>
          <button className="flex items-center gap-2 bg-slate-900 text-white px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-all">
            <PlusCircle className="h-4 w-4" />
            Nouvel Inventaire
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Date / Station</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Type Relevé</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right">Volume Relevé</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Auteur</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest">Statut</th>
                <th className="px-8 py-5 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
               {history.length === 0 ? (
                 <tr>
                    <td colSpan={6} className="px-8 py-12 text-center text-slate-400 text-sm italic">
                        Aucun audit de stock récent trouvé.
                    </td>
                 </tr>
               ) : (
                 history.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition-all group">
                        <td className="px-8 py-5">
                            <div className="flex flex-col">
                                <span className="text-[11px] font-black text-slate-900 uppercase">
                                    {format(new Date(item.createdAt), "dd MMM yyyy", { locale: fr })}
                                </span>
                                <span className="text-[9px] font-bold text-slate-400 uppercase">{item.station.name}</span>
                            </div>
                        </td>
                        <td className="px-8 py-5">
                            <div className="flex items-center gap-2">
                                <div className="h-2 w-2 rounded-full bg-blue-500"></div>
                                <span className="text-[11px] font-black text-slate-700 uppercase tracking-tight">{item.title}</span>
                            </div>
                        </td>
                        <td className="px-8 py-5 text-right">
                            <span className="text-[12px] font-mono font-black text-slate-900">
                                {item.amount ? Number(item.amount).toLocaleString() : '---'} <span className="text-[9px] text-slate-400">L</span>
                            </span>
                        </td>
                        <td className="px-8 py-5">
                            <span className="text-[11px] font-bold text-slate-600 italic">Par {item.requester.name}</span>
                        </td>
                        <td className="px-8 py-5">
                            <span className={cn(
                                "text-[8px] font-black px-3 py-1 rounded-full uppercase tracking-tighter border",
                                item.status === 'APPROVED' ? "bg-emerald-50 text-emerald-600 border-emerald-100" :
                                item.status === 'PENDING' ? "bg-amber-50 text-amber-600 border-amber-100" :
                                "bg-rose-50 text-rose-600 border-rose-100"
                            )}>
                                {item.status === 'APPROVED' ? 'Validé' : item.status === 'PENDING' ? 'En attente' : 'Rejeté'}
                            </span>
                        </td>
                        <td className="px-8 py-5 text-right">
                            <button
                                onClick={() => toast.info("Fonctionnalité de création d'anomalie liée à ce relevé")}
                                className="text-[9px] font-black text-rose-600 uppercase border border-rose-200 px-4 py-2 rounded-xl hover:bg-rose-600 hover:text-white transition-all shadow-sm"
                            >
                                Signaler Anomalie
                            </button>
                        </td>
                    </tr>
                 ))
               )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Guide Audit visuel */}
      <div className="bg-slate-900 p-10 rounded-[3rem] text-white shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-12 opacity-5">
          <Droplets className="h-48 w-48 text-white" />
        </div>
        <div className="relative z-10 flex flex-col md:flex-row items-center gap-10">
          <div className="h-24 w-24 bg-blue-600 rounded-[2rem] flex items-center justify-center rotate-6 shadow-xl shadow-blue-600/30">
            <Package className="h-12 w-12 text-white" />
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-black uppercase tracking-[0.1em] mb-4">Contrôle de jaugeage</h3>
            <p className="text-sm text-slate-400 leading-relaxed italic">
              "Le stock théorique est calculé en soustrayant les ventes pistolets du dernier stock jaugé. Toute différence supérieure à 0.5% du volume total de la cuve doit être immédiatement signalée comme une anomalie de stock (perte physique ou erreur de livraison)."
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function Package(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
      <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
      <line x1="12" y1="22.08" x2="12" y2="12" />
    </svg>
  );
}
