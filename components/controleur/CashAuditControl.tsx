"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Filter,
  TrendingDown,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Calendar,
  Banknote,
  ShieldAlert,
  ChevronRight,
  ArrowRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format, isWithinInterval, startOfDay, endOfDay, startOfWeek, startOfMonth } from "date-fns";
import { fr } from "date-fns/locale";

interface Receipt {
  id: string;
  amountExpected: string;
  amountReceived: string;
  gap: string;
  status: string;
  receivedAt: Date;
  shift: {
    station: { name: string };
    pompiste: { name: string };
  };
  manager: { name: string };
}

interface Props {
  receipts: Receipt[];
}

export default function CashAuditControl({ receipts }: Props) {
  const [search, setSearch] = useState("");
  const [timeFilter, setTimeFilter] = useState("ALL");

  const filtered = useMemo(() => {
    return receipts.filter((r) => {
      const date = new Date(r.receivedAt);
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
        r.shift.pompiste.name.toLowerCase().includes(search.toLowerCase()) ||
        r.shift.station.name.toLowerCase().includes(search.toLowerCase());

      return matchesTime && matchesSearch;
    });
  }, [receipts, search, timeFilter]);

  // Calculs des totaux
  const stats = useMemo(() => {
    const totalExpected = filtered.reduce((acc, r) => acc + Number(r.amountExpected), 0);
    const totalReceived = filtered.reduce((acc, r) => acc + Number(r.amountReceived), 0);
    const totalGap = filtered.reduce((acc, r) => acc + Number(r.gap), 0);
    const recoveryRate = totalExpected > 0 ? (totalReceived / totalExpected) * 100 : 100;

    return { totalExpected, totalReceived, totalGap, recoveryRate };
  }, [filtered]);

  return (
    <div className="space-y-6">
      {/* Summary Cards Dynamiques */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm relative overflow-hidden">
          <div className="absolute -right-4 -top-4 opacity-5">
            <Banknote className="h-24 w-24" />
          </div>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">Ventes Théoriques</p>
          <p className="text-3xl font-black text-slate-900 font-mono">{stats.totalExpected.toLocaleString()} <span className="text-sm font-bold text-slate-400">F</span></p>
          <div className="mt-4 flex items-center gap-2 text-[10px] font-bold text-slate-500 bg-slate-50 px-3 py-1 rounded-full w-fit">
            <div className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse"></div>
            Calculé via Index Pistolets
          </div>
        </div>

        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">Confirmé Gérant</p>
          <p className="text-3xl font-black text-emerald-600 font-mono">{stats.totalReceived.toLocaleString()} <span className="text-sm font-bold text-emerald-400">F</span></p>
          <div className="mt-4 flex items-center gap-2 text-[10px] font-black text-emerald-600">
            <CheckCircle2 className="h-4 w-4" />
            {stats.recoveryRate.toFixed(1)}% de recouvrement
          </div>
        </div>

        <div className={cn(
          "p-8 rounded-[2.5rem] border shadow-sm transition-all",
          stats.totalGap < 0 ? "bg-rose-50 border-rose-100" : "bg-white border-slate-100"
        )}>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2">Écarts (Pertes/Surplus)</p>
          <p className={cn(
            "text-3xl font-black font-mono",
            stats.totalGap < 0 ? "text-rose-600" : stats.totalGap > 0 ? "text-emerald-600" : "text-slate-900"
          )}>
            {stats.totalGap.toLocaleString()} <span className="text-sm font-bold opacity-50">F</span>
          </p>
          <div className="mt-4 flex items-center gap-2 text-[10px] font-black uppercase text-rose-500">
             {stats.totalGap < 0 ? (
               <><TrendingDown className="h-4 w-4" /> Déficit à justifier</>
             ) : (
               <><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Caisse équilibrée</>
             )}
          </div>
        </div>
      </div>

      {/* Barre d'outils */}
      <div className="bg-white p-4 rounded-3xl border border-slate-100 shadow-sm flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Filtrer par station ou pompiste..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-slate-50 border-none rounded-2xl text-sm font-medium focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>
        <select
          value={timeFilter}
          onChange={(e) => setTimeFilter(e.target.value)}
          className="px-6 py-3 bg-slate-50 border-none rounded-2xl text-[10px] font-black uppercase tracking-widest focus:ring-2 focus:ring-emerald-500/20 cursor-pointer"
        >
          <option value="ALL">Tout l'historique</option>
          <option value="TODAY">Aujourd'hui</option>
          <option value="WEEK">Cette Semaine</option>
          <option value="MONTH">Ce Mois</option>
        </select>
      </div>

      {/* Table d'Audit */}
      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Date / Service</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Pompiste</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right">Vente (Théorique)</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right">Reçu (Réel)</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right">Écart</th>
                <th className="px-6 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest text-center">Status Audit</th>
                <th className="px-6 py-4 text-right text-[9px] font-black text-slate-400 uppercase tracking-widest">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-20 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-300">
                      <ShieldAlert className="h-12 w-12 mb-4 opacity-20" />
                      <p className="text-sm font-black uppercase tracking-widest">Aucune donnée à auditer</p>
                      <p className="text-[10px] font-medium mt-1">Ajustez vos filtres ou attendez les clôtures de service.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                filtered.map((receipt) => {
                  const gap = Number(receipt.gap);
                  const isNegative = gap < 0;

                  return (
                    <tr key={receipt.id} className="group hover:bg-slate-50 transition-all">
                      <td className="px-6 py-5">
                        <div className="flex flex-col">
                          <span className="text-[11px] font-black text-slate-900 uppercase">
                            {format(new Date(receipt.receivedAt), "dd MMM yyyy HH:mm", { locale: fr })}
                          </span>
                          <span className="text-[9px] font-bold text-slate-400 uppercase">{receipt.shift.station.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex items-center gap-2">
                          <div className="h-7 w-7 rounded-lg bg-emerald-100 flex items-center justify-center text-[10px] font-black text-emerald-700">
                            {receipt.shift.pompiste.name.charAt(0)}
                          </div>
                          <span className="text-[11px] font-black text-slate-700 uppercase">{receipt.shift.pompiste.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5 text-right font-mono text-[11px] font-bold text-slate-500">
                        {Number(receipt.amountExpected).toLocaleString()}
                      </td>
                      <td className="px-6 py-5 text-right font-mono text-[11px] font-black text-slate-900">
                        {Number(receipt.amountReceived).toLocaleString()}
                      </td>
                      <td className="px-6 py-5 text-right font-mono">
                        <span className={cn(
                          "text-[11px] font-black",
                          isNegative ? "text-rose-600" : gap > 0 ? "text-emerald-600" : "text-slate-400"
                        )}>
                          {gap > 0 ? "+" : ""}{gap.toLocaleString()}
                        </span>
                      </td>
                      <td className="px-6 py-5 text-center">
                        <div className={cn(
                          "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-tighter",
                          gap === 0 ? "bg-emerald-50 text-emerald-600 border border-emerald-100" : "bg-rose-50 text-rose-600 border border-rose-100"
                        )}>
                          {gap === 0 ? <CheckCircle2 className="h-3 w-3" /> : <AlertCircle className="h-3 w-3" />}
                          {gap === 0 ? "Conforme" : "Anomalie"}
                        </div>
                      </td>
                      <td className="px-6 py-5 text-right">
                        <button className="p-2 hover:bg-white hover:shadow-md rounded-xl transition-all text-slate-300 hover:text-emerald-500">
                          <ChevronRight className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
