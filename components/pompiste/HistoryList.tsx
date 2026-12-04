"use client";

import { History, Calendar, Clock, Fuel, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

interface ShiftHistoryEntry {
  id: string;
  startTime: Date;
  endTime: Date | null;
  status: string;
  totalAmountCalculated: string | null;
  meterReadings: {
    startIndex: string;
    endIndex: string | null;
    fuelPrice: string;
    litersSold: string | null;
    amount: string | null;
    nozzle: {
      fuelType: string;
    };
  }[];
}

interface Props {
  shifts: ShiftHistoryEntry[];
}

export default function HistoryList({ shifts }: Props) {
  if (shifts.length === 0) {
    return (
      <div className="bg-white rounded-[2rem] p-12 text-center border border-neutral-100 shadow-2xl">
        <div className="h-16 w-16 bg-neutral-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <History className="h-8 w-8 text-neutral-300" />
        </div>
        <p className="text-neutral-500 font-black uppercase text-xs tracking-widest">Aucun historique de service trouvé.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {shifts.map((shift) => (
        <div
          key={shift.id}
          className="bg-white rounded-[2rem] border border-neutral-100 shadow-xl overflow-hidden hover:shadow-2xl transition-all"
        >
          <div className="p-6 border-b border-neutral-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className={cn(
                "h-14 w-14 rounded-2xl flex items-center justify-center",
                shift.status === "CLOSED" ? "bg-orange-50 text-orange-600" : "bg-neutral-900 text-white"
              )}>
                <Calendar className="h-7 w-7" />
              </div>
              <div>
                <h3 className="font-black text-neutral-900 uppercase tracking-tight">Service du {new Date(shift.startTime).toLocaleDateString('fr-FR')}</h3>
                <div className="flex items-center gap-3 mt-1 text-xs text-neutral-500 font-bold uppercase tracking-tighter">
                  <span className="flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {new Date(shift.startTime).toLocaleTimeString('fr-FR', {hour: '2-digit', minute:'2-digit'})}
                    {shift.endTime && ` - ${new Date(shift.endTime).toLocaleTimeString('fr-FR', {hour: '2-digit', minute:'2-digit'})}`}
                  </span>
                  <span className={cn(
                    "px-2 py-0.5 rounded-full text-[9px] font-black border",
                    shift.status === "CLOSED" ? "bg-orange-500/10 text-orange-600 border-orange-500/20" : "bg-neutral-100 text-neutral-600 border-neutral-200"
                  )}>
                    {shift.status === "CLOSED" ? "Clôturé" : "En cours"}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <p className="text-[10px] text-neutral-400 font-black uppercase tracking-[0.2em]">Montant Total</p>
              <p className="text-2xl font-black text-orange-600">
                {shift.totalAmountCalculated ? <CurrencyAmount amount={shift.totalAmountCalculated} /> : "---"}
              </p>
            </div>
          </div>

          <div className="p-4 bg-neutral-50/50">
            <div className="grid grid-cols-2 gap-3">
              {shift.meterReadings.map((reading, idx) => {
                const isEssence = reading.nozzle.fuelType === 'ESSENCE';
                return (
                  <div key={idx} className={cn(
                    "p-4 rounded-3xl border shadow-sm flex flex-col justify-between h-full transition-all",
                    isEssence
                      ? "bg-orange-50/30 border-orange-100"
                      : "bg-neutral-900 border-neutral-800"
                  )}>
                    <div className="flex items-center gap-2 mb-3">
                      <div className={cn(
                        "p-1.5 rounded-lg",
                        isEssence ? "bg-orange-500 text-white" : "bg-neutral-700 text-neutral-300"
                      )}>
                        <Fuel className="h-3 w-3" />
                      </div>
                      <span className={cn(
                        "text-[10px] font-black uppercase tracking-widest",
                        isEssence ? "text-orange-600" : "text-neutral-400"
                      )}>
                        {reading.nozzle.fuelType}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <div className="flex flex-col">
                        <span className={cn(
                          "text-[9px] font-black uppercase tracking-tighter opacity-50",
                          isEssence ? "text-orange-900" : "text-neutral-500"
                        )}>Litres</span>
                        <span className={cn(
                          "text-lg font-black leading-none",
                          isEssence ? "text-orange-600" : "text-white"
                        )}>
                          {Number(reading.litersSold || 0).toLocaleString()} <span className="text-[10px]">L</span>
                        </span>
                      </div>

                      <div className="pt-2 border-t border-white/5 mt-2">
                        <span className={cn(
                          "text-[9px] font-black uppercase tracking-tighter opacity-50",
                          isEssence ? "text-orange-900" : "text-neutral-500"
                        )}>Vente</span>
                        <p className={cn(
                          "text-xs font-black",
                          isEssence ? "text-orange-700" : "text-emerald-400"
                        )}>
                          <CurrencyAmount amount={reading.amount || 0} />
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button className="w-full py-4 bg-white hover:bg-neutral-50 text-neutral-400 hover:text-orange-600 text-[10px] font-black uppercase tracking-[0.2em] border-t border-neutral-100 transition-colors flex items-center justify-center gap-2">
            DÉTAILS COMPLETS <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
