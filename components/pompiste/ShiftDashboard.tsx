"use client";

import { useEffect, useState } from "react";
import { Fuel, Droplets, Zap, Clock, LogOut, Calculator, Save } from "lucide-react";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";
import { initiateHandover, updateReadings } from "@/app/actions/shift";
import { useRouter } from "next/navigation";

interface Props {
  shift: any;
  user: any;
}

export default function ShiftDashboard({ shift, user }: Props) {
  const router = useRouter();
  const [endIndexes, setEndIndexes] = useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const initial: Record<string, string> = {};
    shift.meterReadings.forEach((mr: any) => {
      if (mr.endIndex) initial[mr.nozzleId] = mr.endIndex;
    });
    setEndIndexes(initial);
  }, [shift.id, shift.meterReadings]);

  // Calcul du montant et des litres en temps réel
  const calculations = shift.meterReadings.map((mr: any) => {
    const start = parseFloat(mr.startIndex);
    const endValue = endIndexes[mr.nozzleId] ?? mr.endIndex ?? mr.startIndex;
    const end = parseFloat(endValue || mr.startIndex);
    const price = parseFloat(mr.fuelPrice);
    const liters = Math.max(0, end - start);
    const amount = liters * price;
    return { ...mr, liters, amount, end };
  });

  const totalAmount = calculations.reduce((acc: number, curr: any) => acc + curr.amount, 0);

  const getSubmittedReadings = (): Array<{ nozzleId: string; endIndex: string; startIndex: string }> =>
    shift.meterReadings.map((reading: any) => ({
    nozzleId: reading.nozzleId,
    endIndex: endIndexes[reading.nozzleId] ?? reading.endIndex ?? "",
    startIndex: reading.startIndex,
  }));

  const validateEndIndexes = (readings: ReturnType<typeof getSubmittedReadings>) => {
    if (readings.some((reading) => !reading.endIndex.trim())) {
      alert("Saisissez l'index final de chaque pistolet avant d'enregistrer.");
      return false;
    }
    if (readings.some((reading) =>
      !Number.isFinite(Number(reading.endIndex)) ||
      Number(reading.endIndex) < Number(reading.startIndex)
    )) {
      alert("Un index final doit être valide et supérieur ou égal à l'index de départ.");
      return false;
    }
    return true;
  };

  const handleUpdate = async () => {
    const submittedReadings = getSubmittedReadings();
    if (!validateEndIndexes(submittedReadings)) return;

    setIsSubmitting(true);
    try {
      const result = await updateReadings(shift.id, submittedReadings);
      if (!result.success) {
        alert(result.error || "Erreur lors de la mise à jour des ventes.");
        return;
      }
      router.refresh();
      alert("Ventes mises à jour !");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleFinalClose = async () => {
    const submittedReadings = getSubmittedReadings();
    if (!validateEndIndexes(submittedReadings)) return;
    if (!confirm("CONFIRMATION FINALE : Vos index de fin seront transmis au collègue suivant dans sa page 'Passations'. Voulez-vous clôturer ?")) return;

    setIsSubmitting(true);
    try {
      const readings = submittedReadings.map(({ nozzleId, endIndex }) => ({ nozzleId, endIndex }));
      const res = await initiateHandover(shift.id, readings, "Fin de service normal");
      if (res.success) {
        router.refresh();
      } else {
        alert(res.error || "Une erreur est survenue lors de la passation.");
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-md mx-auto space-y-6 pb-32">
      <div className="bg-white rounded-[2.5rem] shadow-2xl overflow-hidden border border-neutral-100">

        {/* En-tête Service */}
        <div className="bg-[#171717] p-8 text-white">
          <div className="flex justify-between items-center mb-4">
            <span className="px-3 py-1 bg-orange-500/20 text-orange-500 text-[10px] font-black uppercase tracking-widest rounded-full border border-orange-500/30">
              Service Actif
            </span>
            <div className="flex items-center gap-2 text-neutral-400">
              <Clock className="h-4 w-4" />
              <span className="text-xs font-bold">{new Date(shift.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          </div>
          <h2 className="text-2xl font-black">{user.name}</h2>
          <p className="text-orange-400 text-xs font-bold uppercase tracking-tighter mt-1">{user.station?.name || "Station Pro"}</p>
        </div>

        <div className="p-6 space-y-6">
          {/* Les Pompes - Saisie des FIN */}
          <div className="space-y-4">
            {shift.meterReadings.map((mr: any) => {
              const calc = calculations.find((c: any) => c.id === mr.id);
              return (
                <div key={mr.id} className="p-5 bg-neutral-50 rounded-[2rem] border border-neutral-100">
                  <div className="flex justify-between items-center mb-4">
                    <div className="flex items-center gap-2">
                      {mr.nozzle.fuelType === 'ESSENCE' ? <Fuel className="text-orange-600 h-5 w-5" /> : <Droplets className="text-orange-600 h-5 w-5" />}
                      <span className="font-black text-neutral-900">{mr.nozzle.fuelType}</span>
                    </div>
                    <div className="text-right">
                        <p className="text-[9px] font-black text-neutral-400 uppercase">Index Début</p>
                        <p className="text-sm font-mono font-bold text-neutral-500">{mr.startIndex}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="relative">
                      <input
                        type="number"
                        placeholder="Saisir Index de FIN"
                        className="w-full p-4 bg-white border-2 border-orange-100 focus:border-orange-600 rounded-2xl font-mono font-black text-orange-700 text-center text-xl outline-none transition-all shadow-inner"
                        value={endIndexes[mr.nozzleId] || ""}
                        onChange={(e) => setEndIndexes({...endIndexes, [mr.nozzleId]: e.target.value})}
                      />
                      <div className="absolute top-[-10px] left-4 px-2 bg-white text-[9px] font-black text-orange-600 uppercase tracking-widest">Index de Fin</div>
                    </div>

                    <div className="flex justify-between items-center px-2">
                        <div className="text-left">
                            <p className="text-[9px] font-black text-neutral-400 uppercase">Litres</p>
                            <p className="text-sm font-black text-neutral-700">{calc?.liters.toFixed(2)} L</p>
                        </div>
                        <div className="text-right">
                            <p className="text-[9px] font-black text-neutral-400 uppercase">Montant</p>
                            <p className="text-sm font-black text-orange-600"><CurrencyAmount amount={calc?.amount || 0} /></p>
                        </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* TOTAL A VERSER AU GERENT */}
          <div className="bg-orange-600 p-8 rounded-[2.5rem] text-white text-center shadow-xl shadow-orange-200 relative overflow-hidden group">
            <div className="relative z-10">
                <p className="text-orange-100 text-[10px] font-black uppercase tracking-[0.2em] mb-2">Total à verser au gérant</p>
                <p className="text-4xl font-black tracking-tighter">
                <CurrencyAmount amount={totalAmount} />
                </p>
                <p className="mt-2 text-[10px] font-bold text-orange-100">
                  Ce total concerne le service actif; l’historique clôturé est affiché séparément.
                </p>
            </div>
            <Calculator className="absolute right-[-10px] bottom-[-10px] h-24 w-24 text-white/10 rotate-12 group-hover:rotate-0 transition-transform duration-500" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <button
                onClick={handleUpdate}
                disabled={isSubmitting}
                className="py-4 bg-neutral-100 hover:bg-neutral-200 text-neutral-700 rounded-2xl font-black text-xs uppercase tracking-widest transition-all flex items-center justify-center gap-2"
            >
                <Save className="h-4 w-4" /> Sauvegarder
            </button>
            <button
                onClick={handleFinalClose}
                disabled={isSubmitting || shift.meterReadings.length === 0}
                className="py-4 bg-[#171717] hover:bg-black text-white rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-neutral-200 flex items-center justify-center gap-2"
            >
                <LogOut className="h-4 w-4" /> Confirmer & Partir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
