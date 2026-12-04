"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Fuel, Droplets, Zap, Play, ChevronLeft, Lock } from "lucide-react";
import { startShift } from "@/app/actions/shift";
import { cn } from "@/lib/utils";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

interface Props {
  pumps: any[];
  pompisteId: string;
  stationId: string;
  currentPrices: Record<string, string>;
}

export default function StartShiftForm({ pumps, pompisteId, stationId, currentPrices }: Props) {
  const [step, setStep] = useState(1);
  const [selectedPumpId, setSelectedPumpId] = useState<string | null>(null);
  const [selections, setSelections] = useState<Record<string, { selected: boolean; startIndex: string }>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const router = useRouter();

  const selectedPump = pumps.find(p => p.id === selectedPumpId);

  const handleStart = async () => {
    setIsSubmitting(true);
    const selectedNozzles = Object.entries(selections)
      .filter(([_, val]) => val.selected)
      .map(([id, val]) => ({
        nozzleId: id,
        startIndex: val.startIndex,
        fuelPrice: currentPrices[selectedPump?.nozzles.find((n: any) => n.id === id)?.fuelType || ""] || "0"
      }));

    const result = await startShift({ pompisteId, stationId, selections: selectedNozzles });
    if (result.success) {
        router.refresh();
    } else {
        alert(result.error);
        setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-6 pb-20">
      {step === 1 ? (
        <div className="space-y-4">
          <h2 className="text-sm font-black text-neutral-900 uppercase tracking-widest px-6">Choisissez votre pompe</h2>
          <div className="grid grid-cols-1 gap-4">
            {pumps.map((pump) => (
              <button
                key={pump.id}
                onClick={() => {
                  setSelectedPumpId(pump.id);
                  const initialSels: any = {};
                  pump.nozzles.forEach((n: any) => {
                    initialSels[n.id] = { selected: true, startIndex: n.lastIndex };
                  });
                  setSelections(initialSels);
                  setStep(2);
                }}
                className="bg-white p-8 text-left rounded-[2rem] border border-neutral-100 shadow-sm hover:shadow-md hover:border-orange-200 transition-all group flex justify-between items-center"
              >
                <div>
                  <p className="text-xl font-black text-neutral-900">{pump.name}</p>
                  <p className="text-xs text-neutral-500 font-medium">{pump.nozzles.length} pistolets</p>
                </div>
                <div className="h-14 w-14 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center group-hover:bg-orange-600 group-hover:text-white transition-all">
                  <Play className="h-7 w-7 fill-current" />
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-[2.5rem] border border-neutral-100 shadow-2xl shadow-orange-900/5 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="bg-[#171717] p-8 text-white relative">
            <button onClick={() => setStep(1)} className="absolute top-8 left-4 p-2 hover:bg-white/10 rounded-full transition-colors">
              <ChevronLeft className="h-6 w-6" />
            </button>
            <div className="text-center">
              <p className="text-orange-500 text-[10px] font-black uppercase tracking-[0.2em] mb-1">Nouvelle Session</p>
              <h2 className="text-2xl font-black">Index de Départ</h2>
            </div>
            <div className="mt-6 bg-white/5 p-4 rounded-3xl border border-white/5 text-center">
               <p className="text-xs font-bold text-neutral-300">{selectedPump?.name}</p>
            </div>
          </div>

          <div className="p-6 space-y-6">
            <div className="space-y-4">
               {selectedPump?.nozzles.map((nozzle: any) => (
                 <div key={nozzle.id} className="p-6 bg-neutral-50 rounded-[2rem] border border-neutral-100 space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`h-10 w-10 rounded-2xl flex items-center justify-center ${nozzle.fuelType === 'ESSENCE' ? 'bg-orange-100 text-orange-600' : 'bg-neutral-800 text-white'}`}>
                          {nozzle.fuelType === 'ESSENCE' ? <Fuel className="h-5 w-5" /> : <Droplets className="h-5 w-5" />}
                        </div>
                        <span className="font-black text-neutral-900">{nozzle.fuelType}</span>
                      </div>
                      <span className="text-[10px] font-black px-3 py-1.5 bg-white rounded-xl border border-neutral-200 text-neutral-500 shadow-sm">
                        <CurrencyAmount amount={currentPrices[nozzle.fuelType] || 0} />/L
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between items-center ml-2">
                        <label className="text-[10px] font-black text-orange-600 uppercase tracking-wider">Index de Départ (Hérité)</label>
                        <Lock className="h-3 w-3 text-neutral-400" />
                      </div>
                      <input
                        type="number"
                        readOnly
                        className="w-full p-5 bg-neutral-100 border-2 border-neutral-200 rounded-2xl font-mono font-black text-neutral-400 text-center text-2xl outline-none cursor-not-allowed"
                        value={selections[nozzle.id]?.startIndex || ""}
                      />
                      <p className="text-[10px] text-neutral-500 text-center mt-1 font-bold italic">
                        Valeur verrouillée pour assurer la continuité des ventes.
                      </p>
                    </div>
                 </div>
               ))}
            </div>

            <button
              onClick={handleStart}
              disabled={isSubmitting}
              className="w-full py-6 bg-orange-600 hover:bg-orange-700 text-white rounded-[2rem] font-black text-lg shadow-xl shadow-orange-200 transition-all active:scale-95 flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {isSubmitting ? "OUVERTURE..." : "CONFIRMER & DÉBUTER"}
              <Zap className="h-6 w-6 fill-white" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
