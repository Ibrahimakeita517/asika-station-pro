"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  User,
  MapPin,
  TrendingDown,
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Activity,
  Fuel,
  Banknote
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

interface Pompiste {
  id: string;
  name: string;
  email: string | null;
  station: { name: string } | null;
  shifts: Array<{
    id: string;
    totalAmountCalculated: string | null;
    meterReadings: Array<{ litersSold: string | null }>;
    cashReceipts: Array<{ gap: string | null }>;
  }>;
}

interface Props {
  pompistes: Pompiste[];
}

export default function PompistePerformanceControl({ pompistes }: Props) {
  const [search, setSearch] = useState("");

  const processedData = useMemo(() => {
    return pompistes.map(p => {
      const totalShifts = p.shifts.length;
      const totalVolume = p.shifts.reduce((acc, s) =>
        acc + s.meterReadings.reduce((sum, r) => sum + Number(r.litersSold || 0), 0), 0
      );
      const totalGap = p.shifts.reduce((acc, s) =>
        acc + s.cashReceipts.reduce((sum, r) => sum + Number(r.gap || 0), 0), 0
      );
      const totalRevenue = p.shifts.reduce((acc, s) => acc + Number(s.totalAmountCalculated || 0), 0);
      const avgGap = totalShifts > 0 ? totalGap / totalShifts : 0;

      // Risque basé sur les écarts et la fréquence
      let riskScore = "NORMAL";
      if (Math.abs(avgGap) > 2000 || totalGap < -10000) riskScore = "ÉLEVÉ";
      else if (Math.abs(avgGap) > 500) riskScore = "MODÉRÉ";

      return {
        ...p,
        totalShifts,
        totalVolume,
        totalGap,
        totalRevenue,
        avgGap,
        riskScore
      };
    });
  }, [pompistes]);

  const filteredPompistes = useMemo(() => {
    return processedData.filter(p =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.station?.name.toLowerCase().includes(search.toLowerCase()))
    );
  }, [processedData, search]);

  const globalStats = useMemo(() => {
    const totalVolume = processedData.reduce((acc, p) => acc + p.totalVolume, 0);
    const totalGap = processedData.reduce((acc, p) => acc + p.totalGap, 0);
    const highRiskCount = processedData.filter(p => p.riskScore === "ÉLEVÉ").length;

    return { totalVolume, totalGap, highRiskCount };
  }, [processedData]);

  return (
    <div className="space-y-6">
      {/* Global Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-blue-50 rounded-2xl text-blue-600">
              <Fuel className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Volume Global Servis</p>
              <p className="text-xl font-black text-slate-900">{globalStats.totalVolume.toLocaleString()} <span className="text-xs text-slate-400">L</span></p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
          <div className="flex items-center gap-4">
            <div className={cn(
              "p-3 rounded-2xl",
              globalStats.totalGap < 0 ? "bg-rose-50 text-rose-600" : "bg-emerald-50 text-emerald-600"
            )}>
              <Banknote className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Écart Cumulé Réseau</p>
              <p className={cn("text-xl font-black", globalStats.totalGap < 0 ? "text-rose-600" : "text-emerald-600")}>
                <CurrencyAmount amount={globalStats.totalGap} />
              </p>
            </div>
          </div>
        </div>
        <div className="bg-slate-900 p-6 rounded-[2.5rem] shadow-xl">
          <div className="flex items-center gap-4 text-white">
            <div className="p-3 bg-white/10 rounded-2xl text-orange-500">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">Profils à Risque</p>
              <p className="text-xl font-black">{globalStats.highRiskCount}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col">
        <div className="p-6 border-b border-slate-50 bg-slate-50/30">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-orange-500/10 rounded-xl text-orange-600">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-black text-slate-900 uppercase tracking-widest">Registre des Pompistes</h2>
                <p className="text-[10px] text-slate-400 font-bold uppercase">{filteredPompistes.length} agents actifs</p>
              </div>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Rechercher un agent ou station..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 transition-all shadow-sm"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">
                <th className="px-6 py-4">Agent & Station</th>
                <th className="px-6 py-4 text-center">Services</th>
                <th className="px-6 py-4 text-right">Volume (L)</th>
                <th className="px-6 py-4 text-right">Écart Moyen</th>
                <th className="px-6 py-4 text-center">Score Risque</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredPompistes.map((p) => (
                <tr key={p.id} className="group hover:bg-orange-50/30 transition-colors">
                  <td className="px-6 py-5">
                    <div className="flex items-center gap-4">
                      <div className="h-10 w-10 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-500 text-sm font-black shadow-inner border border-white">
                        {p.name.charAt(0)}
                      </div>
                      <div>
                        <p className="text-xs font-black text-slate-900 uppercase tracking-tight">{p.name}</p>
                        <div className="flex items-center gap-1 mt-0.5 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                          <MapPin className="h-2.5 w-2.5" />
                          {p.station?.name || "Sans station"}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-5 text-center">
                    <span className="text-xs font-black text-slate-700 bg-slate-100 px-2 py-1 rounded-lg">
                      {p.totalShifts}
                    </span>
                  </td>
                  <td className="px-6 py-5 text-right font-mono text-[11px] font-bold text-slate-600">
                    {p.totalVolume.toLocaleString()}
                    <span className="ml-1 text-[8px] font-black text-slate-300 uppercase">L</span>
                  </td>
                  <td className="px-6 py-5 text-right">
                    <div className={cn(
                      "text-xs font-black",
                      p.avgGap < 0 ? "text-rose-600" : (p.avgGap > 0 ? "text-emerald-600" : "text-slate-400")
                    )}>
                      <CurrencyAmount amount={p.avgGap} />
                    </div>
                  </td>
                  <td className="px-6 py-5 text-center">
                    <div className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest border",
                      p.riskScore === "ÉLEVÉ" ? "bg-rose-50 text-rose-700 border-rose-100" :
                      p.riskScore === "MODÉRÉ" ? "bg-orange-50 text-orange-700 border-orange-100" :
                      "bg-emerald-50 text-emerald-700 border-emerald-100"
                    )}>
                      {p.riskScore === "NORMAL" ? <CheckCircle2 className="h-3 w-3" /> : <AlertTriangle className="h-3 w-3" />}
                      {p.riskScore}
                    </div>
                  </td>
                  <td className="px-6 py-5 text-right">
                    <Link
                      href={`/controleur/pompistes/${p.id}`}
                      className="inline-flex items-center gap-2 p-2 bg-slate-50 text-slate-400 hover:text-orange-500 hover:bg-orange-50 rounded-xl transition-all group-hover:scale-110"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
