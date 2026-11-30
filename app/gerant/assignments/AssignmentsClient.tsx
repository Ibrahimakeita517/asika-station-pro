"use client";

import { useState } from "react";
import { CalendarDays, Fuel, User, ArrowRight, Play, CheckCircle2 } from "lucide-react";
import AssignPompisteModal from "@/components/gerant/AssignPompisteModal";

interface Nozzle {
  id: string;
  fuelType: string;
  lastIndex: string;
}

interface Pump {
  id: string;
  name: string;
  status: string;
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

interface Shift {
  id: string;
  pompisteId: string;
  startTime: string | Date;
  status: string;
  pompiste: {
    name: string;
  };
}

export default function AssignmentsClient({
  stationPumps,
  activeShifts,
  availablePompistes,
  pendingHandovers,
  stationId,
}: {
  stationPumps: Pump[];
  activeShifts: Shift[];
  availablePompistes: Pompiste[];
  pendingHandovers: PendingHandover[];
  stationId: string;
}) {
  const [selectedPompiste, setSelectedPompiste] = useState<Pompiste | null>(null);

  // Helper function to find which nozzles are currently active in a shift
  // In a more complex schema, we'd have a better way to link shifts to pumps
  // For this UI, let's just show the active status

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Affectations & Services</h1>
          <p className="text-slate-500 text-sm">Gérez les affectations des pompistes aux pompes en temps réel.</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-green-50 text-green-700 rounded-full border border-green-100 shadow-sm">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
          </span>
          <span className="text-xs font-bold uppercase tracking-wider">{activeShifts.length} Services en cours</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <Fuel className="h-5 w-5 text-blue-600" />
            État des Pompes
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {stationPumps.map((pump) => {
              return (
                <div key={pump.id} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm hover:border-blue-300 transition-colors">
                  <div className="flex justify-between items-start mb-4">
                    <div>
                      <h3 className="font-bold text-slate-900">{pump.name}</h3>
                      <p className="text-xs text-slate-500">ID: {pump.id.slice(0, 8)}</p>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      pump.status === "ACTIVE" ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                    }`}>
                      {pump.status}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {pump.nozzles.map((nozzle) => (
                      <div key={nozzle.id} className="flex items-center justify-between text-sm bg-slate-50 p-2 rounded-lg">
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${
                            nozzle.fuelType === "ESSENCE" ? "bg-red-500" : "bg-orange-500"
                          }`} />
                          <span className="font-semibold text-slate-700">{nozzle.fuelType}</span>
                        </div>
                        <span className="font-mono text-slate-600 bg-white px-2 py-0.5 rounded border border-slate-100 text-xs">
                          {nozzle.lastIndex} L
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <User className="h-5 w-5 text-blue-600" />
            Pompistes Disponibles
          </h2>

          <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
            <div className="divide-y divide-slate-100">
              {availablePompistes.map((pompiste) => (
                <div key={pompiste.id} className="p-4 hover:bg-slate-50 transition-colors flex items-center justify-between group">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 font-bold border border-slate-200">
                      {pompiste.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-bold text-slate-900 text-sm">{pompiste.name}</p>
                      <p className="text-[10px] text-slate-500 uppercase font-bold tracking-wider">Prêt pour service</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedPompiste(pompiste)}
                    className="p-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-600 hover:text-white transition-all shadow-sm flex items-center gap-2 text-xs font-bold"
                  >
                    Assigner
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              ))}
              {availablePompistes.length === 0 && (
                <div className="p-8 text-center text-slate-500 italic text-sm">
                  Aucun pompiste disponible.
                </div>
              )}
            </div>
          </div>

          <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2 pt-4">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            Services Actifs
          </h2>

          <div className="space-y-3">
            {activeShifts.map((shift) => (
              <div key={shift.id} className="bg-white p-4 rounded-xl border-l-4 border-l-green-500 border-y border-r border-slate-200 shadow-sm">
                <div className="flex justify-between items-start mb-2">
                  <p className="font-bold text-slate-900 text-sm">{shift.pompiste.name}</p>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {new Date(shift.startTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-[10px] text-slate-500">
                  <Fuel className="h-3 w-3" />
                  <span>En service</span>
                </div>
              </div>
            ))}
            {activeShifts.length === 0 && (
              <div className="p-4 bg-slate-50 rounded-xl border border-dashed border-slate-300 text-center text-slate-400 text-sm italic">
                Aucun service actif.
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedPompiste && (
        <AssignPompisteModal
          pompiste={selectedPompiste}
          stationId={stationId}
          pumps={stationPumps}
          pendingHandovers={pendingHandovers}
          onClose={() => setSelectedPompiste(null)}
        />
      )}
    </div>
  );
}
