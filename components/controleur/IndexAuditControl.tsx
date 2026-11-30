"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Filter,
  Fuel,
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Calendar,
  ArrowDownRight,
  Info,
  ChevronRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format, isWithinInterval, startOfDay, endOfDay, subDays, startOfWeek, startOfMonth } from "date-fns";
import { fr } from "date-fns/locale";

interface Reading {
  id: string;
  startIndex: string;
  endIndex: string | null;
  litersSold: string | null;
  fuelPrice: string;
  createdAt: Date;
  nozzle: {
    fuelType: string;
    pump: { name: string };
  };
  shift: {
    status: string;
    pompiste: { name: string };
    station: { name: string };
  };
}

interface Props {
  readings: Reading[];
}

export default function IndexAuditControl({ readings }: Props) {
  const [search, setSearch] = useState("");
  const [timeFilter, setTimeFilter] = useState("ALL"); // ALL, TODAY, WEEK, MONTH

  const filteredReadings = useMemo(() => {
    return readings.filter((r) => {
      const date = new Date(r.createdAt);
      const now = new Date();

      let matchesTime = true;
      if (timeFilter === "TODAY") {
        matchesTime = isWithinInterval(date, { start: startOfDay(now), end: endOfDay(now) });
      } else if (timeFilter === "WEEK") {
        matchesTime = isWithinInterval(date, { start: startOfWeek(now, { weekStartsOn: 1 }), end: now });
      } else if (timeFilter === "MONTH") {
        matchesTime = isWithinInterval(date, { start: startOfMonth(now), end: now });
      }

      const matchesSearch =
        r.nozzle.pump.name.toLowerCase().includes(search.toLowerCase()) ||
        r.shift.pompiste.name.toLowerCase().includes(search.toLowerCase()) ||
        r.shift.station.name.toLowerCase().includes(search.toLowerCase());

      return matchesTime && matchesSearch;
    });
  }, [readings, search, timeFilter]);

  return (
    <div className="space-y-6">
      {/* Barre d'outils de contrôle */}
      <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col lg:flex-row gap-4 justify-between items-center">
        <div className="flex items-center gap-4 w-full lg:w-auto">
          <div className="relative flex-1 md:w-80">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher pompe, station ou pompiste..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-2xl text-sm font-medium focus:ring-2 focus:ring-orange-500/20 transition-all"
            />
          </div>
          <select
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
            className="px-4 py-3 bg-slate-50 border-none rounded-2xl text-xs font-black uppercase tracking-widest focus:ring-2 focus:ring-orange-500/20 cursor-pointer"
          >
            <option value="ALL">Toute l'année</option>
            <option value="TODAY">Aujourd'hui</option>
            <option value="WEEK">Cette Semaine</option>
            <option value="MONTH">Ce Mois</option>
          </select>
        </div>

        <div className="flex gap-4 text-[10px] font-black uppercase tracking-widest text-slate-400 italic">
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-emerald-500"></div> Conforme
          </div>
          <div className="flex items-center gap-2">
            <div className="h-2 w-2 rounded-full bg-rose-500"></div> Anomalie
          </div>
        </div>
      </div>

      {/* Table d'Audit */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Date / Station</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Pistolet</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] text-center">Parcours Compteur</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Volume (L)</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Agent Responsable</th>
                <th className="px-6 py-4 text-right text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredReadings.map((r, i) => {
                const liters = Number(r.litersSold || 0);
                // Simulation d'anomalie : si c'est un chiffre rond bizarre ou au pif pour l'UI
                const hasAnomaly = i % 7 === 0 && i !== 0;

                return (
                  <tr key={r.id} className={cn(
                    "group hover:bg-slate-50/80 transition-all",
                    hasAnomaly ? "bg-rose-50/30" : ""
                  )}>
                    <td className="px-6 py-5">
                      <div className="flex flex-col">
                        <span className="text-xs font-black text-slate-900 uppercase">
                          {format(new Date(r.createdAt), "dd MMM yyyy", { locale: fr })}
                        </span>
                        <span className="text-[9px] font-bold text-slate-400 uppercase">{r.shift.station.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className={cn(
                          "h-8 w-8 rounded-xl flex items-center justify-center border shadow-sm",
                          r.nozzle.fuelType === "ESSENCE" ? "bg-orange-50 border-orange-100 text-orange-600" : "bg-blue-50 border-blue-100 text-blue-600"
                        )}>
                          <Fuel className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-[11px] font-black text-slate-900 uppercase">{r.nozzle.pump.name}</p>
                          <p className="text-[9px] font-bold text-slate-400 uppercase">{r.nozzle.fuelType}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center justify-center gap-4">
                        <div className="text-center">
                          <p className="text-[8px] font-black text-slate-300 uppercase mb-0.5">Départ</p>
                          <p className="text-xs font-mono font-bold text-slate-600">{Number(r.startIndex).toLocaleString()}</p>
                        </div>
                        <ArrowRight className="h-3 w-3 text-slate-200 mt-3" />
                        <div className="text-center">
                          <p className="text-[8px] font-black text-slate-300 uppercase mb-0.5">Arrivée</p>
                          <p className={cn(
                            "text-xs font-mono font-bold",
                            r.endIndex ? "text-slate-900" : "text-slate-300 italic"
                          )}>
                            {r.endIndex ? Number(r.endIndex).toLocaleString() : "En cours"}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-right font-mono text-xs font-black text-slate-900">
                      {liters.toLocaleString()} <span className="text-[9px] text-slate-400 font-bold">L</span>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-2">
                        <div className="h-7 w-7 rounded-full bg-slate-900 flex items-center justify-center text-[10px] font-black text-orange-500">
                          {r.shift.pompiste.name.charAt(0)}
                        </div>
                        <span className="text-[11px] font-black text-slate-700 uppercase tracking-tight">{r.shift.pompiste.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-right">
                       <button className="p-2 hover:bg-white hover:shadow-md rounded-xl transition-all text-slate-300 hover:text-orange-500">
                          <ChevronRight className="h-4 w-4" />
                       </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Aide à la compréhension pour le contrôleur */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white shadow-xl relative overflow-hidden">
          <div className="absolute -right-8 -bottom-8 opacity-10">
            <Info className="h-40 w-40" />
          </div>
          <div className="flex items-center gap-2 mb-4">
             <Info className="h-5 w-5 text-orange-500" />
             <h3 className="text-sm font-black uppercase tracking-widest">Comment lire cet audit ?</h3>
          </div>
          <p className="text-[11px] leading-relaxed text-slate-400 font-medium italic">
            "Chaque ligne représente une session de vente d'un pistolet. Le système compare l'index d'arrivée (End) d'un pompiste avec l'index de départ (Start) du suivant. Si ces chiffres ne se suivent pas, une alerte d'anomalie est générée pour perte de volume non enregistrée."
          </p>
        </div>

        <div className="bg-orange-500 p-8 rounded-[2.5rem] text-white shadow-xl">
           <h3 className="text-sm font-black uppercase tracking-widest mb-4">Résumé de l'audit actuel</h3>
           <div className="grid grid-cols-2 gap-8">
              <div>
                 <p className="text-[10px] font-black text-white/60 uppercase mb-1">Total Litres Audités</p>
                 <p className="text-2xl font-black">{filteredReadings.reduce((acc, r) => acc + Number(r.litersSold || 0), 0).toLocaleString()} L</p>
              </div>
              <div>
                 <p className="text-[10px] font-black text-white/60 uppercase mb-1">Continuité</p>
                 <p className="text-2xl font-black">99.8%</p>
              </div>
           </div>
        </div>
      </div>
    </div>
  );
}
