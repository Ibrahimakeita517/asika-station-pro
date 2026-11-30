"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightLeft, User, Clock, CheckCircle, Fuel, Droplets, Loader2, AlertCircle } from "lucide-react";
import { acceptHandover } from "@/app/actions/shift";
import { formatFCFA, formatDate, cn } from "@/lib/utils";

interface PendingHandover {
  id: string;
  createdAt: Date;
  notes: string | null;
  outgoingShift: {
    pompiste: {
      name: string;
    };
    meterReadings: {
      nozzleId: string;
      startIndex: string;
      endIndex: string | null;
      nozzle: {
        fuelType: string;
      };
    }[];
  };
}

interface Props {
  handovers: PendingHandover[];
  currentPompisteId: string;
  assignedPumpId?: string | null;
}

export default function HandoverList({ handovers, currentPompisteId, assignedPumpId }: Props) {
  const [activeHandoverId, setActiveHandoverId] = useState<string | null>(
    handovers.length === 1 && assignedPumpId ? handovers[0].id : null
  );
  const [verifications, setVerifications] = useState<Record<string, Record<string, string>>>({});
  const [isSubmitting, setIsSubmitting] = useState<string | null>(null);
  const router = useRouter();

  const handleVerificationChange = (handoverId: string, nozzleId: string, value: string) => {
    setVerifications(prev => ({
      ...prev,
      [handoverId]: {
        ...(prev[handoverId] || {}),
        [nozzleId]: value
      }
    }));
  };

  const copyAnnouncedIndexes = (handoverId: string) => {
    const handover = handovers.find(h => h.id === handoverId);
    if (!handover) return;

    const newVerifs: Record<string, string> = {};
    handover.outgoingShift.meterReadings.forEach(r => {
      newVerifs[r.nozzleId] = r.endIndex || r.startIndex;
    });

    setVerifications(prev => ({
      ...prev,
      [handoverId]: newVerifs
    }));
  };

  const handleAccept = async (handoverId: string) => {
    const handover = handovers.find(h => h.id === handoverId);
    if (!handover) return;

    const currentVerifs = verifications[handoverId] || {};
    const nozzleIds = handover.outgoingShift.meterReadings.map(r => r.nozzleId);
    const missingVerifs = nozzleIds.some(id => !currentVerifs[id]);

    if (missingVerifs) {
      alert("Veuillez confirmer l'index pour toutes les pompes.");
      return;
    }

    const verificationData = nozzleIds.map(id => ({
      nozzleId: id,
      observedIndex: currentVerifs[id]
    }));

    setIsSubmitting(handoverId);
    const result = await acceptHandover(handoverId, currentPompisteId, verificationData);

    if (result.success) {
      router.push("/dashboard");
      router.refresh();
    } else {
      alert((result as any).error || "Une erreur est survenue");
      setIsSubmitting(null);
    }
  };

  if (handovers.length === 0) {
    return (
      <div className="max-w-md mx-auto bg-white rounded-[2.5rem] p-12 text-center border border-neutral-100 shadow-xl">
        <div className="h-20 w-20 bg-neutral-50 rounded-[2rem] flex items-center justify-center mx-auto mb-6">
          <ArrowRightLeft className="h-10 w-10 text-neutral-300" />
        </div>
        <h3 className="text-xl font-black text-neutral-900 uppercase tracking-tight">Rien à reprendre</h3>
        <p className="text-neutral-500 text-sm mt-2 font-medium">
          Aucune pompe n'est en attente de passation pour le moment.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto space-y-6 pb-24 px-2">
      {handovers.map((handover) => {
        const isActive = activeHandoverId === handover.id;

        return (
          <div key={handover.id} className={cn(
            "bg-white rounded-[2.5rem] border overflow-hidden transition-all duration-300 shadow-2xl shadow-orange-900/5",
            isActive ? "border-orange-500 ring-4 ring-orange-500/5" : "border-neutral-100 opacity-90"
          )}>
            <div className="p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-4">
                  <div className="h-12 w-12 bg-neutral-900 rounded-2xl flex items-center justify-center text-white shrink-0 shadow-lg">
                    <User className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-[9px] font-black text-orange-600 uppercase tracking-[0.2em] mb-0.5">Pompiste Sortant</p>
                    <h3 className="font-black text-neutral-900 text-lg uppercase leading-none">{handover.outgoingShift.pompiste.name}</h3>
                  </div>
                </div>
                {!isActive && assignedPumpId && (
                  <button
                    onClick={() => setActiveHandoverId(handover.id)}
                    className="bg-orange-600 text-white text-[10px] font-black px-4 py-2 rounded-xl uppercase tracking-widest shadow-md active:scale-95 transition-all"
                  >
                    Choisir
                  </button>
                )}
                {!assignedPumpId && (
                  <div className="bg-neutral-100 text-neutral-400 text-[8px] font-black px-3 py-1.5 rounded-lg uppercase tracking-widest">
                    Lecture Seule
                  </div>
                )}
              </div>

              {isActive && assignedPumpId ? (
                <div className="space-y-6 animate-in fade-in slide-in-from-top-4 duration-300">
                  <div className="flex justify-between items-center bg-orange-50 p-4 rounded-2xl border border-orange-100 mb-4">
                    <p className="text-[10px] font-black text-orange-800 uppercase">Vérification des index</p>
                    <button
                      onClick={() => copyAnnouncedIndexes(handover.id)}
                      className="text-[9px] font-black text-orange-600 underline uppercase tracking-tighter"
                    >
                      Accepter les index annoncés
                    </button>
                  </div>

                  {handover.outgoingShift.meterReadings.map((reading, idx) => (
                    <div key={idx} className="space-y-3 bg-neutral-50 p-4 rounded-3xl border border-neutral-100">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Fuel className="h-4 w-4 text-orange-600" />
                          <span className="text-xs font-black text-neutral-900 uppercase">{reading.nozzle.fuelType}</span>
                        </div>
                        <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-tighter">Annoncé: {reading.endIndex || reading.startIndex}</span>
                      </div>

                      <div className="relative">
                        <input
                          type="number"
                          placeholder="Index Visuel..."
                          className="w-full p-4 bg-white border-2 border-neutral-200 focus:border-orange-500 rounded-2xl font-mono font-black text-neutral-900 text-center text-xl outline-none"
                          value={verifications[handover.id]?.[reading.nozzleId] || ""}
                          onChange={(e) => handleVerificationChange(handover.id, reading.nozzleId, e.target.value)}
                        />
                        <div className="absolute -top-2 left-4 px-2 bg-white text-[8px] font-black text-neutral-400 uppercase tracking-widest border border-neutral-100 rounded-full">Index Actuel</div>
                      </div>
                    </div>
                  ))}

                  <button
                    onClick={() => handleAccept(handover.id)}
                    disabled={isSubmitting === handover.id}
                    className="w-full bg-neutral-900 hover:bg-black text-white py-6 rounded-[2rem] font-black text-sm uppercase tracking-widest transition-all shadow-xl flex items-center justify-center gap-3"
                  >
                    {isSubmitting === handover.id ? <Loader2 className="h-5 w-5 animate-spin" /> : <CheckCircle className="h-5 w-5" />}
                    CONFIRMER LA REPRISE
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex gap-2">
                    {handover.outgoingShift.meterReadings.map((r, i) => (
                      <div key={i} className="px-3 py-1.5 bg-neutral-100 rounded-lg text-[9px] font-black text-neutral-500 uppercase tracking-tighter">
                        {r.nozzle.fuelType}
                      </div>
                    ))}
                  </div>

                  {!assignedPumpId && (
                    <div className="bg-neutral-50 border border-neutral-100 p-4 rounded-2xl flex items-start gap-3">
                      <AlertCircle className="h-4 w-4 text-neutral-400 shrink-0 mt-0.5" />
                      <p className="text-[10px] font-medium text-neutral-500 leading-relaxed">
                        Vous ne pouvez pas reprendre cette pompe car elle ne vous a pas été affectée par le gérant. Contactez votre gérant pour l'affectation.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
