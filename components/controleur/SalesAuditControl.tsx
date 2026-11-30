"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Filter,
  Fuel,
  ArrowUpRight,
  MapPin,
  User,
  Calendar,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Clock
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import Link from "next/link";

interface Shift {
  id: string;
  startTime: Date;
  status: string;
  totalAmountCalculated: string | null;
  pompiste: { name: string };
  station: { name: string };
  meterReadings: Array<{ litersSold: string | null }>;
  cashReceipts: Array<{ amountReceived: string | null; gap: string | null }>;
}

interface Props {
  shifts: Shift[];
}

export default function SalesAuditControl({ shifts }: Props) {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [stationFilter, setStationFilter] = useState("ALL");

  const stations = useMemo(() => {
    const s = new Set(shifts.map(sh => sh.station.name));
    return Array.from(s);
  }, [shifts]);

  const filteredShifts = useMemo(() => {
    return shifts.filter((s) => {
      const matchesSearch =
        s.pompiste.name.toLowerCase().includes(search.toLowerCase()) ||
        s.station.name.toLowerCase().includes(search.toLowerCase());

      const matchesStatus = statusFilter === "ALL" || s.status === statusFilter;
      const matchesStation = stationFilter === "ALL" || s.station.name === stationFilter;

      return matchesSearch && matchesStatus && matchesStation;
    });
  }, [shifts, search, statusFilter, stationFilter]);

  const stats = useMemo(() => {
    const totalVolume = filteredShifts.reduce((acc, s) =>
      acc + s.meterReadings.reduce((sum, r) => sum + Number(r.litersSold || 0), 0), 0
    );
    const totalAmount = filteredShifts.reduce((acc, s) => acc + Number(s.totalAmountCalculated || 0), 0);
    const alerts = filteredShifts.filter(s => {
      const receipt = s.cashReceipts?.[0];
      return receipt && Number(receipt.gap || 0) !== 0;
    }).length;

    return { totalVolume, totalAmount, alerts };
  }, [filteredShifts]);

  return (
    <div className="space-y-6">
      {/* Stats Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-orange-50 rounded-2xl text-orange-600">
              <Fuel className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Volume Audité</p>
              <p className="text-xl font-black text-slate-900">{stats.totalVolume.toLocaleString()} <span className="text-xs text-slate-400">L</span></p>
            </div>
          </div>
        </div>
        <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
          <div className="flex items-center gap-4">
            <div className="p-3 bg-emerald-50 rounded-2xl text-emerald-600">
              <TrendingUp className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">CA Théorique</p>
              <p className="text-xl font-black text-slate-900">{stats.totalAmount.toLocaleString()} <span className="text-xs text-slate-400">F</span></p>
            </div>
          </div>
        </div>
        <div className="bg-slate-900 p-6 rounded-[2.5rem] shadow-xl">
          <div className="flex items-center gap-4 text-white">
            <div className="p-3 bg-white/10 rounded-2xl text-orange-500">
              <AlertCircle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[10px] font-black text-white/40 uppercase tracking-widest">Alertes Écarts</p>
              <p className="text-xl font-black">{stats.alerts}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden flex flex-col">
        {/* Toolbar */}
        <div className="p-6 border-b border-slate-50 bg-slate-50/30">
          <div className="flex flex-col lg:flex-row gap-4 justify-between items-start lg:items-center">
            <div className="flex items-center gap-3">
              <h2 className="text-sm font-black text-slate-900 uppercase tracking-widest">Audit des Ventes</h2>
              <span className="px-2 py-0.5 bg-slate-200 text-slate-600 text-[9px] font-black rounded-full uppercase">
                {filteredShifts.length} Sessions
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
              <div className="relative flex-1 md:min-w-[240px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  placeholder="Pompiste ou station..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-orange-500/20 transition-all shadow-sm"
                />
              </div>

              <select
                value={stationFilter}
                onChange={(e) => setStationFilter(e.target.value)}
                className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest focus:outline-none shadow-sm cursor-pointer hover:border-orange-500/50 transition-colors"
              >
                <option value="ALL">Toutes Stations</option>
                {stations.map(s => <option key={s} value={s}>{s}</option>)}
              </select>

              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest focus:outline-none shadow-sm cursor-pointer hover:border-orange-500/50 transition-colors"
              >
                <option value="ALL">Tous Statuts</option>
                <option value="OPEN">Ouvert</option>
                <option value="CLOSED">Clôturé</option>
              </select>
            </div>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100 text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">
                <th className="px-6 py-4">Date & Station</th>
                <th className="px-6 py-4">Pompiste</th>
                <th className="px-6 py-4 text-right">Volume (L)</th>
                <th className="px-6 py-4 text-right">Montant (F)</th>
                <th className="px-6 py-4 text-center">Écart</th>
                <th className="px-6 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredShifts.map((shift) => {
                const totalLiters = shift.meterReadings.reduce((acc, curr) => acc + Number(curr.litersSold || 0), 0);
                const totalAmount = Number(shift.totalAmountCalculated || 0);
                const receipt = shift.cashReceipts?.[0];
                const gap = receipt ? Number(receipt.gap || 0) : 0;

                return (
                  <tr key={shift.id} className="group hover:bg-orange-50/30 transition-colors">
                    <td className="px-6 py-5">
                      <div className="flex flex-col">
                        <div className="flex items-center gap-1 text-[10px] font-black text-slate-900 uppercase tracking-tighter">
                          <Calendar className="h-3 w-3 text-slate-300" />
                          {format(new Date(shift.startTime), "dd MMM yyyy", { locale: fr })}
                          <span className="text-slate-300 ml-1 font-medium">{format(new Date(shift.startTime), "HH:mm")}</span>
                        </div>
                        <div className="flex items-center gap-1 mt-1 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                          <MapPin className="h-2.5 w-2.5" />
                          {shift.station.name}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-5">
                      <div className="flex items-center gap-3">
                        <div className="h-8 w-8 rounded-xl bg-slate-100 flex items-center justify-center text-slate-500 text-xs font-black">
                          {shift.pompiste.name.charAt(0)}
                        </div>
                        <span className="text-xs font-black text-slate-900 uppercase tracking-tight truncate max-w-[120px]">
                          {shift.pompiste.name}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-5 text-right font-mono text-[11px] font-bold text-slate-600">
                      {totalLiters.toLocaleString()}
                      <span className="ml-1 text-[8px] font-black text-slate-300 uppercase">L</span>
                    </td>
                    <td className="px-6 py-5 text-right font-black text-xs text-slate-900">
                      {totalAmount.toLocaleString()}
                      <span className="ml-1 text-[9px] text-slate-300 uppercase">F</span>
                    </td>
                    <td className="px-6 py-5 text-center">
                      {receipt ? (
                        <div className={cn(
                          "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest",
                          gap === 0 ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                        )}>
                          {gap === 0 ? (
                            <><CheckCircle2 className="h-3 w-3" /> OK</>
                          ) : (
                            <>{gap > 0 ? "+" : ""}{gap.toLocaleString()} F</>
                          )}
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-400 text-[9px] font-black uppercase tracking-widest">
                          <Clock className="h-3 w-3" /> Attente
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-5 text-right">
                      <Link
                        href={`/controleur/services/${shift.id}`}
                        className="inline-flex items-center gap-2 p-2 bg-slate-50 text-slate-400 hover:text-orange-500 hover:bg-orange-50 rounded-xl transition-all group-hover:scale-110"
                      >
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
