"use client";

import { useState } from "react";
import { openShift } from "@/app/actions/assignments";
import { User, Fuel, Loader2, X } from "lucide-react";

interface Nozzle {
  id: string;
  fuelType: string;
  lastIndex: string;
}

interface Pump {
  id: string;
  name: string;
  nozzles: Nozzle[];
}

interface Pompiste {
  id: string;
  name: string;
}

interface PendingHandover {
  id: string;
  outgoingShift: {
    pompiste: { name: string };
    meterReadings: {
      nozzleId: string;
      endIndex: string | null;
      nozzle: { fuelType: string; pumpId: string };
    }[];
  };
}

export default function AssignPompisteModal({
  pompiste,
  stationId,
  pumps,
  pendingHandovers,
  onClose
}: {
  pompiste: Pompiste;
  stationId: string;
  pumps: Pump[];
  pendingHandovers: PendingHandover[];
  onClose: () => void;
}) {
  const [selectedNozzles, setSelectedNozzles] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const toggleNozzle = (id: string) => {
    setSelectedNozzles(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedNozzles.length === 0) return;

    setIsSubmitting(true);
    const formData = new FormData();
    formData.append("pompisteId", pompiste.id);
    formData.append("stationId", stationId);
    selectedNozzles.forEach(id => formData.append("nozzleIds", id));

    const result = await openShift(formData);
    setIsSubmitting(false);

    if (result.success) {
      onClose();
    } else {
      alert(result.error);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Assigner un service</h2>
            <p className="text-sm text-slate-500">Pompiste: <span className="font-semibold text-blue-600">{pompiste.name}</span></p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-200 rounded-full transition-colors">
            <X className="h-5 w-5 text-slate-500" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="space-y-4">
            <label className="text-sm font-bold text-slate-700 flex items-center gap-2">
              <Fuel className="h-4 w-4 text-blue-500" />
              Sélectionnez les pistolets à assigner
            </label>

            <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
              {pumps.map((pump) => (
                <div key={pump.id} className="space-y-2 border border-slate-100 rounded-xl p-3 bg-slate-50/50">
                  <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">{pump.name}</h3>
                  <div className="grid grid-cols-1 gap-2">
                    {pump.nozzles.map((nozzle) => {
                      // Check if this nozzle is part of a pending handover
                      const activeHandover = pendingHandovers.find(h =>
                        h.outgoingShift.meterReadings.some(r => r.nozzleId === nozzle.id)
                      );

                      return (
                        <button
                          key={nozzle.id}
                          type="button"
                          onClick={() => toggleNozzle(nozzle.id)}
                          className={`flex items-center justify-between p-3 rounded-lg border-2 transition-all ${
                            selectedNozzles.includes(nozzle.id)
                              ? "border-blue-500 bg-blue-50 text-blue-700 shadow-sm"
                              : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div className={`w-3 h-3 rounded-full ${
                              nozzle.fuelType === "ESSENCE" ? "bg-red-500" : "bg-orange-500"
                            }`} />
                            <div>
                                <span className="font-bold block text-left">{nozzle.fuelType}</span>
                                {activeHandover && (
                                    <span className="text-[9px] text-amber-600 font-black uppercase flex items-center gap-1">
                                        <div className="h-1 w-1 bg-amber-600 rounded-full animate-pulse" />
                                        Passation de {activeHandover.outgoingShift.pompiste.name}
                                    </span>
                                )}
                            </div>
                          </div>
                          <span className="text-xs font-mono bg-slate-100 px-2 py-0.5 rounded">
                            Index: {nozzle.lastIndex}L
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 px-4 border border-slate-200 text-slate-600 font-bold rounded-xl hover:bg-slate-50 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={selectedNozzles.length === 0 || isSubmitting}
              className="flex-[2] py-3 px-4 bg-blue-600 text-white font-bold rounded-xl hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {isSubmitting ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                "Démarrer le service"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
