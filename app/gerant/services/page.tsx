import { db } from "@/db";
import { users, shifts, meterReadings, nozzles, pumps, handovers } from "@/db/schema";
import { eq, and, inArray } from "drizzle-orm";
import { cookies } from "next/headers";
import {
  PlayCircle,
  User,
  Clock,
  Fuel,
  Activity,
  AlertCircle,
  ArrowRight,
  ArrowRightLeft
} from "lucide-react";
import Link from "next/link";

import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function ServicesSupervisionPage() {
  const user = await getSessionUser();

  if (!user || user.role !== 'GERANT' || !user.companyId) {
    redirect('/login');
  }

  const stationId = user.stationId;

  if (!stationId) {
    return <div className="p-8 text-center text-slate-500">Station non assignée.</div>;
  }

  // Récupérer les services en cours (OPEN)
  const activeShifts = await db.query.shifts.findMany({
    where: and(
      eq(shifts.stationId, stationId),
      eq(shifts.status, "OPEN")
    ),
    with: {
      pompiste: true,
      meterReadings: {
        with: {
          nozzle: {
            with: {
              pump: true
            }
          }
        }
      }
    }
  });

  // Récupérer les passations en attente de validation par le gérant
  const pendingHandoverIds = await db.select({ id: handovers.id })
    .from(handovers)
    .innerJoin(shifts, eq(handovers.outgoingShiftId, shifts.id))
    .where(and(
      eq(handovers.status, "PENDING"),
      eq(shifts.stationId, stationId),
    ));
  const stationHandovers = pendingHandoverIds.length
    ? await db.query.handovers.findMany({
        where: inArray(handovers.id, pendingHandoverIds.map((handover) => handover.id)),
        with: {
          outgoingShift: {
            with: {
              pompiste: true,
              station: true
            }
          }
        }
      })
    : [];

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-brand-black tracking-tight flex items-center gap-3">
            <Activity className="h-6 w-6 text-brand-orange animate-pulse" />
            Supervision en Temps Réel
          </h1>
          <p className="text-slate-500 text-sm">Surveillez les pompistes actuellement en poste et leurs activités.</p>
        </div>

        <div className="flex items-center gap-2 bg-brand-orange/10 px-4 py-2 rounded-full border border-brand-orange/20">
            <span className="h-2 w-2 rounded-full bg-brand-orange animate-ping"></span>
            <span className="text-xs font-black text-brand-orange uppercase tracking-widest">
                {activeShifts.length} Service{activeShifts.length > 1 ? 's' : ''} Actif{activeShifts.length > 1 ? 's' : ''}
            </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {activeShifts.map((shift) => (
          <div key={shift.id} className="bg-white rounded-[2rem] border border-slate-200 shadow-sm overflow-hidden flex flex-col">
            {/* Header Carte */}
            <div className="p-6 bg-slate-50 border-b border-slate-100">
              <div className="flex justify-between items-start mb-4">
                <div className="h-12 w-12 rounded-2xl bg-brand-black flex items-center justify-center text-white text-xl font-black shadow-lg shadow-brand-black/20">
                  {shift.pompiste.name.charAt(0)}
                </div>
                <div className="px-3 py-1 bg-brand-orange text-white text-[10px] font-black uppercase tracking-widest rounded-full shadow-sm">
                  En Cours
                </div>
              </div>
              <h3 className="text-lg font-black text-brand-black">{shift.pompiste.name}</h3>
              <div className="flex items-center gap-2 text-slate-500 mt-1">
                <Clock className="h-3.5 w-3.5 text-brand-orange" />
                <p className="text-xs font-bold uppercase tracking-tighter">
                  Débuté à {new Date(shift.startTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>

            {/* Corps Carte - Pompes assignées */}
            <div className="p-6 flex-1 space-y-4">
              <div className="space-y-3">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Équipements utilisés</p>
                <div className="grid grid-cols-1 gap-2">
                  {shift.meterReadings.map((reading) => (
                    <div key={reading.id} className="flex items-center justify-between p-3 bg-white border border-slate-100 rounded-xl shadow-sm">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-brand-orange/10 rounded-lg">
                          <Fuel className="h-4 w-4 text-brand-orange" />
                        </div>
                        <div>
                          <p className="text-xs font-black text-brand-black uppercase">{reading.nozzle.pump.name}</p>
                          <p className="text-[9px] text-slate-400 font-bold uppercase">{reading.nozzle.fuelType}</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-[10px] font-black text-brand-black">{Number(reading.startIndex).toLocaleString('fr-FR')} L</p>
                        <p className="text-[8px] text-slate-400 font-bold uppercase italic">Index Début</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer Carte */}
            <div className="p-4 bg-slate-50/50 border-t border-slate-100">
               <Link
                href={`/gerant/services/${shift.id}`}
                className="w-full py-3 bg-brand-black text-white rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-slate-800 transition-all active:scale-95 shadow-lg shadow-brand-black/10"
               >
                Détails du flux
                <ArrowRight className="h-4 w-4 text-brand-orange" />
               </Link>
            </div>
          </div>
        ))}


        {activeShifts.length === 0 && stationHandovers.length === 0 && (
          <div className="col-span-full py-20 bg-white rounded-[3rem] border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-center">
            <div className="bg-slate-50 p-6 rounded-full mb-4">
              <PlayCircle className="h-12 w-12 text-slate-200" />
            </div>
            <h3 className="text-xl font-bold text-slate-400">Aucun service actif</h3>
            <p className="text-slate-400 text-sm max-w-xs mt-2">
              Les pompistes n'ont pas encore commencé leur journée ou sont tous en pause.
            </p>
          </div>
        )}
      </div>

      {/* Passations en attente de validation */}
      {stationHandovers.length > 0 && (
        <div className="mt-12 space-y-6">
          <div className="flex items-center gap-3">
            <div className="bg-amber-500 p-2 rounded-xl text-white">
              <ArrowRightLeft className="h-5 w-5" />
            </div>
            <h2 className="text-xl font-black text-brand-black uppercase tracking-tight">Passations à Valider</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stationHandovers.map((handover) => (
              <div key={handover.id} className="bg-white rounded-[2rem] border-2 border-amber-100 shadow-lg shadow-amber-900/5 overflow-hidden flex flex-col">
                <div className="p-6 bg-amber-50 border-b border-amber-100">
                  <div className="flex justify-between items-start mb-4">
                    <div className="h-12 w-12 rounded-2xl bg-amber-500 flex items-center justify-center text-white text-xl font-black">
                      {handover.outgoingShift.pompiste.name.charAt(0)}
                    </div>
                    <div className="px-3 py-1 bg-amber-500 text-white text-[10px] font-black uppercase tracking-widest rounded-full">
                      En attente
                    </div>
                  </div>
                  <h3 className="text-lg font-black text-brand-black">{handover.outgoingShift.pompiste.name}</h3>
                  <p className="text-xs text-amber-700 font-bold uppercase mt-1 italic">
                    Attend un successeur...
                  </p>
                </div>
                <div className="p-6 flex-1">
                   <p className="text-xs text-slate-500 mb-4 italic">
                     "{handover.notes || "Fin de service, prêt pour la passation."}"
                   </p>
                   <Link
                    href={`/gerant/assignments?handoverId=${handover.id}`}
                    className="w-full py-4 bg-brand-orange text-white rounded-2xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-orange-600 transition-all shadow-lg shadow-brand-orange/20"
                   >
                    Assigner un successeur
                    <ArrowRight className="h-4 w-4" />
                   </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
