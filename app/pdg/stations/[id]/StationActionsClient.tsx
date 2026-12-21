"use client";

import { useState } from "react";
import { Calendar, Settings2, Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRouter, useSearchParams } from "next/navigation";

export default function StationActionsClient({ stationId }: { stationId: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [showPeriodMenu, setShowPeriodMenu] = useState(false);

  const currentPeriod = searchParams.get("period") || "30";

  const periods = [
    { label: "7 Jours", value: "7" },
    { label: "30 Jours", value: "30" },
    { label: "90 Jours", value: "90" },
    { label: "12 Mois", value: "365" },
  ];

  const handlePeriodChange = (val: string) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("period", val);
    router.push(`?${params.toString()}`);
    setShowPeriodMenu(false);
  };

  return (
    <div className="ml-auto flex gap-2 relative">
      <div className="relative">
        <Button
          variant="outline"
          onClick={() => setShowPeriodMenu(!showPeriodMenu)}
          className="border-slate-200 text-slate-600 font-bold rounded-xl bg-white shadow-sm flex items-center gap-2 hover:bg-slate-50 transition-all"
        >
          <Calendar className="h-4 w-4 text-brand-orange" />
          <span>Période : {periods.find(p => p.value === currentPeriod)?.label || "30 Jours"}</span>
          <ChevronDown className={`h-3 w-3 transition-transform ${showPeriodMenu ? 'rotate-180' : ''}`} />
        </Button>

        {showPeriodMenu && (
          <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-100 rounded-2xl shadow-xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="p-2 space-y-1">
              {periods.map((p) => (
                <button
                  key={p.value}
                  onClick={() => handlePeriodChange(p.value)}
                  className={`w-full text-left px-4 py-2.5 text-xs font-black uppercase tracking-widest rounded-xl transition-colors flex justify-between items-center ${
                    currentPeriod === p.value
                      ? 'bg-brand-orange/10 text-brand-orange'
                      : 'text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  {p.label}
                  {currentPeriod === p.value && <Check className="h-3 w-3" />}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <Button
        onClick={() => router.push(`/pdg/stations/${stationId}/settings`)}
        className="bg-brand-black hover:bg-brand-orange text-white font-bold rounded-xl shadow-lg shadow-slate-900/10 transition-all flex items-center gap-2"
      >
        <Settings2 className="h-4 w-4" />
        Gérer la Station
      </Button>
    </div>
  );
}
