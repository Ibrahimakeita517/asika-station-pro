"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { ClipboardCheck, Calculator, AlertCircle, Loader2, CheckCircle2 } from "lucide-react";
import { closeShift } from "@/app/actions/shift";
import { cn } from "@/lib/utils";
import { calculateVente } from "@/lib/calculations";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

interface ReadingWithNozzle {
  id: string;
  startIndex: string;
  fuelPrice: string;
  nozzle: {
    id: string;
    fuelType: "ESSENCE" | "GASOIL" | "AUTRE";
  };
}

interface Props {
  shiftId: string;
  activeReadings: ReadingWithNozzle[];
}

export default function CloseShiftForm({ shiftId, activeReadings }: Props) {
  const [endIndexes, setEndIndexes] = useState<Record<string, string>>({});
  const [calculations, setCalculations] = useState<Record<string, { liters: number; amount: number }>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  // Mettre à jour les calculs quand les index de fin changent
  useEffect(() => {
    const newCalcs: Record<string, { liters: number; amount: number }> = {};
    activeReadings.forEach((r) => {
      const end = endIndexes[r.nozzle.id] || r.startIndex;
      newCalcs[r.nozzle.id] = calculateVente(r.startIndex, end, r.fuelPrice);
    });
    setCalculations(newCalcs);
  }, [endIndexes, activeReadings]);

  const handleIndexChange = (nozzleId: string, value: string) => {
    setEndIndexes(prev => ({ ...prev, [nozzleId]: value }));
  };

  const totalAmount = Object.values(calculations).reduce((acc, curr) => acc + curr.amount, 0);

  const handleSubmit = async () => {
    // Validation
    const invalid = activeReadings.some(r => {
      const end = parseFloat(endIndexes[r.nozzle.id] || "0");
      const start = parseFloat(r.startIndex);
      return end < start;
    });

    if (invalid) {
      setError("Un index de fin ne peut pas être inférieur à l'index de départ.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    const readingsData = activeReadings.map(r => ({
      nozzleId: r.nozzle.id,
      endIndex: endIndexes[r.nozzle.id] || r.startIndex
    }));

    const result = await closeShift(shiftId, readingsData);

    if (result.success) {
      router.push("/dashboard");
    } else {
      setError(result.error || "Erreur lors de la clôture.");
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-neutral-100">
        <h2 className="text-2xl font-black text-neutral-900 mb-2 flex items-center gap-3">
          <ClipboardCheck className="text-orange-600 h-7 w-7" /> Clôture de service
        </h2>
        <p className="text-neutral-500 mb-8 text-sm font-medium">Saisissez les index finaux affichés sur les compteurs physiques.</p>

        {error && (
          <div className="mb-6 p-4 bg-red-50 text-red-700 border border-red-100 rounded-2xl flex items-center gap-2">
            <AlertCircle className="h-5 w-5" />
            <p className="text-sm font-bold">{error}</p>
          </div>
        )}

        <div className="space-y-8">
          {activeReadings.map((reading) => {
            const calc = calculations[reading.nozzle.id] || { liters: 0, amount: 0 };
            return (
              <div key={reading.id} className="p-6 rounded-[2rem] bg-neutral-50 border border-neutral-200 shadow-inner">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                  <div>
                    <span className="px-3 py-1 bg-orange-100 text-orange-700 text-[10px] font-black rounded-lg uppercase tracking-wider">
                      {reading.nozzle.fuelType}
                    </span>
                    <h3 className="text-xl font-black text-neutral-900 mt-1">Pistolet {reading.nozzle.fuelType}</h3>
                    <p className="text-xs text-neutral-500 font-medium">Prix : <CurrencyAmount amount={reading.fuelPrice} />/L</p>
                  </div>
                  <div className="bg-white px-5 py-3 rounded-2xl border border-neutral-200 text-right shadow-sm">
                    <p className="text-[10px] text-neutral-400 uppercase font-black tracking-widest mb-1">Index de départ</p>
                    <p className="text-xl font-mono font-black text-neutral-600">{reading.startIndex}</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="block text-[10px] font-black text-neutral-700 uppercase ml-2 tracking-wider">
                      Index de fin (Compteur)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      required
                      value={endIndexes[reading.nozzle.id] || ""}
                      onChange={(e) => handleIndexChange(reading.nozzle.id, e.target.value)}
                      placeholder="0.00"
                      className="block w-full px-6 py-4 bg-white border-2 border-neutral-200 rounded-2xl text-2xl font-mono font-black text-orange-600 focus:border-orange-500 outline-none transition-all shadow-sm"
                    />
                  </div>

                  <div className="bg-[#171717] rounded-[2rem] p-6 text-white flex flex-col justify-center shadow-xl">
                    <div className="flex justify-between items-center text-neutral-400 mb-2">
                      <span className="text-[10px] font-black uppercase tracking-widest">Quantité vendue</span>
                      <span className="text-sm font-black text-white">{calc.liters} L</span>
                    </div>
                    <div className="flex justify-between items-center border-t border-white/10 pt-2">
                      <span className="text-[10px] font-black uppercase tracking-widest text-orange-500">Montant dû</span>
                      <span className="text-2xl font-black text-orange-500"><CurrencyAmount amount={calc.amount} /></span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Recap Total */}
        <div className="mt-10 p-8 bg-orange-600 rounded-[2rem] text-white shadow-xl shadow-orange-900/20">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <div className="bg-white/20 p-2 rounded-xl">
                <Calculator className="h-6 w-6 text-white" />
              </div>
              <h3 className="font-black text-xl">Total à remettre</h3>
            </div>
            <span className="text-3xl font-black"><CurrencyAmount amount={totalAmount} /></span>
          </div>
          <p className="text-orange-100 text-[10px] font-bold uppercase tracking-wider opacity-80">
            * Ce montant est calculé automatiquement sur la base des index saisis.
          </p>
        </div>

        <button
          onClick={handleSubmit}
          disabled={isSubmitting || activeReadings.some(r => !endIndexes[r.nozzle.id])}
          className="w-full mt-8 py-6 bg-[#171717] hover:bg-black text-white font-black text-lg rounded-[2rem] shadow-2xl transition-all flex items-center justify-center gap-3 disabled:opacity-50 active:scale-[0.98]"
        >
          {isSubmitting ? <Loader2 className="animate-spin h-6 w-6" /> : (
            <>
              <CheckCircle2 className="h-6 w-6 text-orange-500" />
              VALIDER MA CLÔTURE
            </>
          )}
        </button>
      </div>
    </div>
  );
}
