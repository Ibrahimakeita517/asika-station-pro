"use client";

import React, { useState, useMemo } from "react";
import { Search, Filter, Fuel, ArrowUpRight, Beaker } from "lucide-react";
import { cn } from "@/lib/utils";
import { CurrencyAmount, CurrencyCode } from "@/components/currency/TenantCurrencyProvider";

interface Reading {
  id: string;
  startIndex: string;
  endIndex: string | null;
  fuelPrice: string;
  litersSold: string | null;
  amount: string | null;
  nozzle: {
    fuelType: "ESSENCE" | "GASOIL" | "AUTRE";
    pump: {
      name: string;
    };
  };
}

interface Props {
  readings: Reading[];
}

export default function MeterReadingsControl({ readings }: Props) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<string>("ALL");

  const filteredReadings = useMemo(() => {
    return readings.filter((r) => {
      const matchesSearch =
        r.nozzle.pump.name.toLowerCase().includes(search.toLowerCase()) ||
        r.nozzle.fuelType.toLowerCase().includes(search.toLowerCase());
      const matchesFilter = filter === "ALL" || r.nozzle.fuelType === filter;
      return matchesSearch && matchesFilter;
    });
  }, [readings, search, filter]);

  const totalAmount = filteredReadings.reduce((acc, r) => acc + Number(r.amount || 0), 0);
  const totalLiters = filteredReadings.reduce((acc, r) => acc + Number(r.litersSold || 0), 0);

  return (
    <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col h-full">
      {/* Header avec Recherche et Filtres */}
      <div className="p-6 border-b border-slate-50 bg-slate-50/30 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-orange-500/10 rounded-xl">
              <Beaker className="h-5 w-5 text-orange-600" />
            </div>
            <div>
              <h2 className="text-sm font-black text-slate-900 uppercase tracking-widest">Contrôle des Index</h2>
              <p className="text-[10px] text-slate-400 font-bold uppercase">{filteredReadings.length} pistolets affichés</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 md:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Rechercher pompe..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 transition-all"
              />
            </div>
            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest focus:outline-none"
            >
              <option value="ALL">Tous</option>
              <option value="ESSENCE">Essence</option>
              <option value="GASOIL">Gasoil</option>
            </select>
          </div>
        </div>
      </div>

      {/* Table des Index */}
      <div className="overflow-x-auto flex-1">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/50 border-b border-slate-100">
              <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Pistolet / Type</th>
              <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Index (Start → End)</th>
              <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Débité (L)</th>
              <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] text-right">Montant (<CurrencyCode />)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filteredReadings.map((r) => (
              <tr key={r.id} className="group hover:bg-orange-50/30 transition-colors">
                <td className="px-6 py-5">
                  <div className="flex items-center gap-4">
                    <div className={cn(
                      "h-10 w-10 rounded-2xl flex items-center justify-center shadow-sm border",
                      r.nozzle.fuelType === "ESSENCE" ? "bg-orange-50 border-orange-100 text-orange-600" : "bg-blue-50 border-blue-100 text-blue-600"
                    )}>
                      <Fuel className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-slate-900 uppercase tracking-tight">{r.nozzle.pump.name}</p>
                      <span className={cn(
                        "text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full",
                        r.nozzle.fuelType === "ESSENCE" ? "bg-orange-100 text-orange-700" : "bg-blue-100 text-blue-700"
                      )}>
                        {r.nozzle.fuelType}
                      </span>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-5 text-right font-mono text-[11px] font-bold text-slate-600 tabular-nums">
                  <div className="flex flex-col items-end">
                    <span className="opacity-40 text-[9px] mb-0.5">S: {Number(r.startIndex).toLocaleString()}</span>
                    <span className="text-slate-900">E: {r.endIndex ? Number(r.endIndex).toLocaleString() : "---"}</span>
                  </div>
                </td>
                <td className="px-6 py-5 text-right">
                   <div className="inline-flex items-center gap-1.5 text-xs font-black text-slate-900">
                      {Number(r.litersSold).toLocaleString()}
                      <span className="text-[9px] text-slate-400 font-bold uppercase">L</span>
                   </div>
                </td>
                <td className="px-6 py-5 text-right">
                   <div className="inline-flex items-center gap-2">
                      <span className="text-xs font-black text-orange-600">
                        <CurrencyAmount amount={r.amount || 0} />
                      </span>
                      <ArrowUpRight className="h-3 w-3 text-orange-300 group-hover:text-orange-500 transition-colors" />
                   </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Footer avec Totaux du Filtre */}
      <div className="p-6 bg-slate-900 text-white flex justify-between items-center mt-auto">
        <div className="flex gap-8">
          <div>
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Volume Total</p>
            <p className="text-sm font-black">{totalLiters.toLocaleString()} <span className="text-orange-500">L</span></p>
          </div>
          <div className="h-8 w-px bg-white/10"></div>
          <div>
            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Recette Totale</p>
            <p className="text-sm font-black text-orange-500"><CurrencyAmount amount={totalAmount} /></p>
          </div>
        </div>
        <div className="text-[9px] font-black text-white/40 uppercase tracking-[0.2em] hidden sm:block">
          Certification Flux ISO-ASIKA
        </div>
      </div>
    </div>
  );
}
