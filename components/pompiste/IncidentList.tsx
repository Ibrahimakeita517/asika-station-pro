"use client";

import { AlertTriangle, Clock, MapPin, CheckCircle2, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface Incident {
  id: string;
  type: string;
  description: string;
  status: string;
  createdAt: Date;
  pump?: { name: string } | null;
  nozzle?: { fuelType: string } | null;
}

interface Props {
  incidents: Incident[];
}

export default function IncidentList({ incidents }: Props) {
  if (incidents.length === 0) {
    return (
      <div className="bg-white rounded-[2rem] p-12 text-center border border-neutral-100 shadow-2xl">
        <div className="h-16 w-16 bg-neutral-50 rounded-2xl flex items-center justify-center mx-auto mb-4">
          <CheckCircle2 className="h-8 w-8 text-neutral-300" />
        </div>
        <p className="text-neutral-500 font-black uppercase text-xs tracking-widest">Aucun incident signalé récemment.</p>
      </div>
    );
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "OPEN": return "bg-red-50 text-red-600 border-red-100";
      case "RESOLVED": return "bg-emerald-50 text-emerald-600 border-emerald-100";
      default: return "bg-neutral-50 text-neutral-600 border-neutral-100";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "OPEN": return "En attente";
      case "RESOLVED": return "Résolu";
      default: return status;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case "PANNE_POMPE": return "Panne Pompe";
      case "PISTOLET_DEFECTUEUX": return "Pistolet HS";
      case "ERREUR_INDEX": return "Anomalie Index";
      case "FUITE": return "Fuite";
      case "AUTRE": return "Autre";
      default: return type;
    }
  };

  return (
    <div className="space-y-4">
      {incidents.map((incident) => (
        <div
          key={incident.id}
          className="bg-white rounded-3xl border border-neutral-100 shadow-lg overflow-hidden"
        >
          <div className="p-5">
            <div className="flex items-start justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className={cn(
                  "h-10 w-10 rounded-xl flex items-center justify-center",
                  incident.status === "OPEN" ? "bg-orange-100 text-orange-600" : "bg-emerald-100 text-emerald-600"
                )}>
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-black text-neutral-900 uppercase text-sm tracking-tight">
                    {getTypeLabel(incident.type)}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={cn(
                      "px-2 py-0.5 rounded-full text-[9px] font-black border uppercase tracking-widest",
                      getStatusColor(incident.status)
                    )}>
                      {getStatusLabel(incident.status)}
                    </span>
                    <span className="text-[10px] text-neutral-400 font-bold flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(incident.createdAt).toLocaleDateString('fr-FR')}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <p className="text-neutral-600 text-xs font-medium line-clamp-2 mb-4">
              {incident.description}
            </p>

            {(incident.pump || incident.nozzle) && (
              <div className="flex items-center gap-4 py-3 border-t border-neutral-50">
                {incident.pump && (
                  <div className="flex items-center gap-1.5 text-neutral-500">
                    <MapPin className="h-3 w-3" />
                    <span className="text-[10px] font-black uppercase tracking-tighter">
                      {incident.pump.name}
                    </span>
                  </div>
                )}
                {incident.nozzle && (
                  <div className="flex items-center gap-1.5 text-neutral-500">
                    <div className="h-1.5 w-1.5 rounded-full bg-orange-500" />
                    <span className="text-[10px] font-black uppercase tracking-tighter">
                      {incident.nozzle.fuelType}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          <button className="w-full py-3 bg-neutral-50 hover:bg-neutral-100 text-neutral-400 text-[9px] font-black uppercase tracking-[0.2em] transition-colors flex items-center justify-center gap-1">
            VOIR LES DÉTAILS <ChevronRight className="h-3 w-3" />
          </button>
        </div>
      ))}
    </div>
  );
}
