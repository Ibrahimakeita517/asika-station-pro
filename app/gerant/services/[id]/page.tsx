import { db } from "@/db";
import { shifts, users, meterReadings, nozzles, pumps } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import {
  ArrowLeft,
  Clock,
  User,
  Fuel,
  Activity,
  History,
  Info,
  ShieldAlert
} from "lucide-react";
import Link from "next/link";
import CloseShiftForm from "@/components/pompiste/CloseShiftForm";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

export default async function ShiftDetailPage({ params }: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user || user.role !== "GERANT" || !user.companyId || !user.stationId) redirect("/login");

  const { id } = await params;

  const shift = await db.query.shifts.findFirst({
    where: and(
      eq(shifts.id, id),
      eq(shifts.stationId, user.stationId),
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

  if (!shift) {
    notFound();
  }

  const duration = shift.endTime
    ? Math.floor((new Date(shift.endTime).getTime() - new Date(shift.startTime).getTime()) / 60000)
    : Math.floor((new Date().getTime() - new Date(shift.startTime).getTime()) / 60000);

  const hours = Math.floor(duration / 60);
  const minutes = duration % 60;

  return (
    <div className="p-6 space-y-6 max-w-4xl mx-auto">
      <Link
        href="/gerant/services"
        className="flex items-center gap-2 text-gray-500 hover:text-brand-orange transition-colors font-bold text-sm"
      >
        <ArrowLeft className="h-4 w-4" />
        Retour à la supervision
      </Link>

      <div className="bg-white rounded-[2rem] border border-gray-100 shadow-xl overflow-hidden">
        {/* Header */}
        <div className="p-8 bg-brand-black text-white">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="flex items-center gap-6">
              <div className="h-20 w-20 rounded-3xl bg-brand-orange flex items-center justify-center text-3xl font-black shadow-2xl border-4 border-[#262626]">
                {shift.pompiste.name.charAt(0)}
              </div>
              <div>
                <h1 className="text-3xl font-black tracking-tight">{shift.pompiste.name}</h1>
                <div className="flex items-center gap-3 mt-2">
                  <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                    shift.status === 'OPEN'
                      ? 'bg-green-500/20 text-green-400 border-green-500/30'
                      : 'bg-gray-500/20 text-gray-400 border-gray-500/30'
                  }`}>
                    {shift.status === 'OPEN' ? 'En poste' : 'Clôturé'}
                  </span>
                  <span className="text-gray-400 text-xs font-bold uppercase tracking-widest">
                    ID: {shift.id.slice(0, 8)}
                  </span>
                </div>
              </div>
            </div>

            <div className="bg-[#262626] p-4 rounded-2xl border border-white/5">
              <div className="flex items-center gap-3 mb-1">
                <Clock className="h-4 w-4 text-brand-orange" />
                <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Temps de service</p>
              </div>
              <p className="text-2xl font-black text-white">
                {hours}h {minutes}min
              </p>
            </div>
          </div>
        </div>

        {/* Contenu */}
        <div className="p-8 space-y-8">
          {/* Timeline */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] px-2 flex items-center gap-2">
                <History className="h-3 w-3" />
                Chronologie
              </h3>
              <div className="space-y-0 relative pl-4 border-l-2 border-gray-100 ml-4">
                <div className="relative pb-8">
                  <span className="absolute -left-[25px] top-0 h-4 w-4 rounded-full bg-brand-orange border-4 border-white shadow-sm"></span>
                  <p className="text-xs font-black text-brand-black uppercase">Début du service</p>
                  <p className="text-xs text-gray-500 font-medium">
                    {new Date(shift.startTime).toLocaleString('fr-FR')}
                  </p>
                </div>
                <div className="relative">
                  <span className={`absolute -left-[25px] top-0 h-4 w-4 rounded-full border-4 border-white shadow-sm ${
                    shift.status === 'OPEN' ? 'bg-green-500 animate-pulse' : 'bg-gray-300'
                  }`}></span>
                  <p className="text-xs font-black text-brand-black uppercase">
                    {shift.status === 'OPEN' ? 'Actuellement en poste' : 'Fin du service'}
                  </p>
                  <p className="text-xs text-gray-500 font-medium">
                    {shift.endTime ? new Date(shift.endTime).toLocaleString('fr-FR') : 'En cours...'}
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-orange-50/50 p-6 rounded-3xl border border-orange-100 flex flex-col justify-center">
                <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-brand-orange rounded-xl text-white">
                        <Info className="h-5 w-5" />
                    </div>
                    <h3 className="font-black text-brand-black uppercase text-sm tracking-tight">Statut Financier</h3>
                </div>
                <p className="text-gray-600 text-sm font-medium leading-relaxed">
                    Ce service est actuellement en cours. Le montant total sera calculé lors de la passation de service ou de la clôture par le pompiste.
                </p>
            </div>
          </div>

          {/* Section Clôture Forcée (uniquement si OPEN) */}
          {shift.status === 'OPEN' && (
            <div className="mt-12 p-8 bg-red-50 rounded-[3rem] border-2 border-dashed border-red-200">
              <div className="flex items-center gap-4 mb-6">
                <div className="p-3 bg-red-600 rounded-2xl text-white shadow-lg shadow-red-200">
                  <ShieldAlert className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-xl font-black text-red-900 uppercase tracking-tight">Clôture Forcée</h3>
                  <p className="text-red-700/60 text-sm font-medium">Utilisez cette option si le pompiste a oublié de clôturer son service.</p>
                </div>
              </div>

              <div className="bg-white p-6 rounded-[2rem] border border-red-100 shadow-sm">
                <CloseShiftForm
                  shiftId={shift.id}
                  activeReadings={shift.meterReadings as any}
                />
              </div>
            </div>
          )}

          {/* Relevés */}
          <div className="space-y-4">
            <h3 className="text-[10px] font-black text-gray-400 uppercase tracking-[0.2em] px-2">Index de départ enregistrés</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {shift.meterReadings.map((reading) => (
                <div key={reading.id} className="p-6 bg-white border border-gray-100 rounded-[2rem] hover:border-brand-orange/30 transition-all shadow-sm">
                  <div className="flex justify-between items-start mb-6">
                    <div className="flex items-center gap-4">
                      <div className="p-3 bg-gray-50 rounded-2xl">
                        <Fuel className="h-6 w-6 text-brand-orange" />
                      </div>
                      <div>
                        <p className="text-sm font-black text-brand-black uppercase tracking-tight">{reading.nozzle.pump.name}</p>
                        <p className="text-[10px] font-black text-brand-orange uppercase tracking-widest">{reading.nozzle.fuelType}</p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-50 p-4 rounded-2xl flex justify-between items-center">
                    <div>
                      <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Index Début</p>
                      <p className="text-xl font-black text-brand-black">{Number(reading.startIndex).toLocaleString('fr-FR')} <span className="text-xs text-gray-400">L</span></p>
                    </div>
                    <div className="h-10 w-[1px] bg-gray-200"></div>
                    <div className="text-right">
                      <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">Prix appliqué</p>
                      <p className="text-sm font-black text-brand-black"><CurrencyAmount amount={reading.fuelPrice} /></p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
