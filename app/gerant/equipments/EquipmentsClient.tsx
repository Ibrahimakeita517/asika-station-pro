"use client";

import { useState } from "react";
import { Fuel, Droplets, Plus, Settings2, AlertTriangle, Zap } from "lucide-react";
import AddPumpModal from "@/components/gerant/AddPumpModal";
import AddTankModal from "@/components/gerant/AddTankModal";

interface EquipmentsClientProps {
  stationId: string;
  pumps: any[];
  tanks: any[];
}

export default function EquipmentsClient({ stationId, pumps: initialPumps, tanks: initialTanks }: EquipmentsClientProps) {
  const [isPumpModalOpen, setIsPumpModalOpen] = useState(false);
  const [isTankModalOpen, setIsTankModalOpen] = useState(false);

  return (
    <div className="p-6 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Gestion des Équipements</h1>
          <p className="text-slate-500 text-sm">Configurez vos pompes, pistolets et cuves de stockage.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setIsTankModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-all font-bold text-sm shadow-sm"
          >
            <Plus className="h-4 w-4" />
            Nouvelle Cuve
          </button>
          <button
            onClick={() => setIsPumpModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 transition-all font-bold text-sm shadow-md"
          >
            <Plus className="h-4 w-4" />
            Nouvelle Pompe
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* SECTION POMPES */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Zap className="h-5 w-5 text-yellow-500" />
            Pompes & Pistolets
          </h2>

          <div className="grid grid-cols-1 gap-4">
            {initialPumps.map((pump) => (
              <div key={pump.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm hover:shadow-md transition-all group">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
                      <Fuel className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900">{pump.name}</h3>
                      <p className="text-xs text-slate-500 font-mono">{pump.id.slice(0, 8)}</p>
                    </div>
                  </div>
                  <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all">
                    <Settings2 className="h-5 w-5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {pump.nozzles.map((nozzle: any) => (
                    <div key={nozzle.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{nozzle.fuelType}</span>
                        <div className={`h-2 w-2 rounded-full ${nozzle.status === 'ACTIVE' ? 'bg-green-500' : 'bg-red-500'}`} />
                      </div>
                      <p className="font-mono text-sm font-bold text-slate-700">{nozzle.lastIndex} L</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* SECTION CUVES */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Droplets className="h-5 w-5 text-blue-500" />
            Cuves de Stockage
          </h2>

          <div className="grid grid-cols-1 gap-4">
            {initialTanks.map((tank) => {
              const percentage = Math.round((Number(tank.currentStock) / Number(tank.capacity)) * 100);
              const isLow = Number(tank.currentStock) <= Number(tank.alertThreshold);

              return (
                <div key={tank.id} className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm group">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-center gap-3">
                      <div className={`h-10 w-10 rounded-xl flex items-center justify-center ${
                        tank.fuelType === 'ESSENCE' ? 'bg-red-50 text-red-600' : 'bg-orange-50 text-orange-600'
                      }`}>
                        <Droplets className="h-6 w-6" />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-900">{tank.name}</h3>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{tank.fuelType}</p>
                      </div>
                    </div>
                    {isLow && (
                      <div className="flex items-center gap-1 text-red-600 bg-red-50 px-2 py-1 rounded-lg animate-pulse">
                        <AlertTriangle className="h-4 w-4" />
                        <span className="text-[10px] font-bold uppercase">Stock Bas</span>
                      </div>
                    )}
                  </div>

                  <div className="space-y-3">
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-500">Niveau actuel</span>
                      <span className="font-bold text-slate-900">{tank.currentStock} / {tank.capacity} L</span>
                    </div>
                    <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-1000 ${
                          isLow ? 'bg-red-500' : tank.fuelType === 'ESSENCE' ? 'bg-red-400' : 'bg-orange-400'
                        }`}
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                    <div className="flex justify-between items-center pt-2">
                      <p className="text-[10px] text-slate-400 font-bold uppercase">
                        Seuil d'alerte: <span className="text-slate-600">{tank.alertThreshold} L</span>
                      </p>
                      <button className="text-xs font-bold text-blue-600 hover:underline">
                        Détails stock
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <AddPumpModal
        isOpen={isPumpModalOpen}
        onClose={() => setIsPumpModalOpen(false)}
        stationId={stationId}
      />

      <AddTankModal
        isOpen={isTankModalOpen}
        onClose={() => setIsTankModalOpen(false)}
        stationId={stationId}
      />
    </div>
  );
}
