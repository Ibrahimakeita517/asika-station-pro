import { db } from "@/db";
import { users, shifts, meterReadings, stations } from "@/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import {
  Activity,
  Clock,
  Fuel,
  Banknote,
  Users,
  CheckCircle2,
  Timer,
  AlertCircle,
  ChevronRight,
  MapPin,
  Building2,
  ArrowLeft,
  TrendingUp,
  LayoutGrid
} from "lucide-react";
import Link from "next/link";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { cn } from "@/lib/utils";
import { CurrencyAmount, CurrencyCode } from "@/components/currency/TenantCurrencyProvider";

export default async function ControllerServicesJournalPage({
  searchParams
}: {
  searchParams: Promise<{ stationId?: string }>
}) {
  const user = await getSessionUser();
  const { stationId: queryStationId } = await searchParams;

  if (!user || !user.companyId || (user.role !== 'CONTROLEUR' && user.role !== 'GERANT' && user.role !== 'PDG')) {
    redirect('/login');
  }
  if (user.role === "GERANT" && !user.stationId) {
    redirect("/login");
  }

  // 1. Logique de détermination de la station
  // Le gérant est forcé sur sa station. Le contrôleur voit soit la liste, soit la station choisie.
  const activeStationId = user.role === 'GERANT' ? user.stationId : queryStationId;

  // --- VUE 1 : SÉLECTEUR DE STATIONS (Si aucune station n'est sélectionnée) ---
  if (!activeStationId && user.companyId) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Récupération des stats par station (Ventes du jour + Services actifs)
    const stationStats = await db.select({
        id: stations.id,
        name: stations.name,
        location: stations.location,
        activeShiftsCount: sql<number>`count(distinct ${shifts.id}) filter (where ${shifts.status} = 'OPEN')`,
        todayRevenue: sql<number>`coalesce(sum(${shifts.totalAmountCalculated}) filter (where ${shifts.startTime} >= ${today}), 0)`
    })
    .from(stations)
    .leftJoin(shifts, eq(stations.id, shifts.stationId))
    .where(eq(stations.companyId, user.companyId))
    .groupBy(stations.id);

    return (
      <div className="space-y-10 pb-20 p-6 bg-slate-50 min-h-screen">
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
             <div className="p-3 bg-white rounded-2xl shadow-sm border border-slate-100">
                <LayoutGrid className="h-6 w-6 text-orange-500" />
             </div>
             <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase">
               Réseau de Stations
             </h1>
          </div>
          <p className="text-slate-500 font-medium italic text-sm ml-1">Surveillance globale de votre parc de points de vente.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-8">
          {stationStats.map((station) => (
            <Link
              key={station.id}
              href={`/controleur/services?stationId=${station.id}`}
              className="group bg-white rounded-[3rem] border border-slate-200 shadow-sm hover:shadow-2xl hover:-translate-y-2 transition-all duration-500 flex flex-col p-8"
            >
              <div className="flex justify-between items-start mb-6">
                <div className="h-14 w-14 rounded-2xl bg-slate-900 flex items-center justify-center text-orange-500 text-2xl font-black group-hover:bg-orange-500 group-hover:text-white transition-colors">
                  {station.name.charAt(0)}
                </div>
                {station.activeShiftsCount > 0 && (
                  <div className="flex items-center gap-2 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                    <span className="text-[9px] font-black text-emerald-700 uppercase tracking-widest">{station.activeShiftsCount} Actif</span>
                  </div>
                )}
              </div>

              <h3 className="text-xl font-black text-slate-900 uppercase tracking-tighter mb-1">{station.name}</h3>
              <div className="flex items-center gap-2 text-slate-400 mb-8">
                <MapPin className="h-3 w-3" />
                <span className="text-[9px] font-bold uppercase truncate">{station.location || "Localisation non définie"}</span>
              </div>

              <div className="grid grid-cols-1 gap-3 mb-8">
                <div className="bg-slate-50 p-4 rounded-2xl flex justify-between items-center group-hover:bg-slate-100 transition-colors">
                    <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest">Recette du Jour</p>
                    <p className="text-sm font-black text-slate-900"><CurrencyAmount amount={Number(station.todayRevenue)} /></p>
                </div>
              </div>

              <div className="mt-auto pt-6 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest group-hover:text-slate-900">Détails Journal</span>
                <ChevronRight className="h-5 w-5 text-slate-300 group-hover:text-orange-500 group-hover:translate-x-1 transition-all" />
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  // --- VUE 2 : JOURNAL DE LA STATION SÉLECTIONNÉE ---
  const stationId = activeStationId!;
  const todayDate = new Date();
  todayDate.setHours(0, 0, 0, 0);

  const [currentStation, stats] = await Promise.all([
    db.query.stations.findFirst({
      where: and(
        eq(stations.id, stationId),
        eq(stations.companyId, user.companyId),
      ),
    }),
    db.select({
        totalAmount: sql<number>`sum(${shifts.totalAmountCalculated})`,
        activeCount: sql<number>`count(*) filter (where ${shifts.status} = 'OPEN')`,
        totalLiters: sql<number>`sum(${meterReadings.litersSold})`
    })
    .from(shifts)
    .leftJoin(meterReadings, eq(shifts.id, meterReadings.shiftId))
    .where(and(eq(shifts.stationId, stationId), sql`${shifts.startTime} >= ${todayDate}`))
  ]);
  if (!currentStation) return redirect("/controleur/services");

  const journalShifts = await db.query.shifts.findMany({
    where: eq(shifts.stationId, stationId),
    orderBy: [desc(shifts.startTime)],
    limit: 15,
    with: {
      pompiste: true,
      meterReadings: { with: { nozzle: true } }
    }
  });

  return (
    <div className="space-y-8 pb-20 p-6 bg-slate-50 min-h-screen">
      {/* Navigation */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          {user.role !== 'GERANT' && (
            <Link href="/controleur/services" className="inline-flex items-center gap-2 text-slate-400 hover:text-slate-900 transition-colors mb-4 group">
              <div className="p-1.5 rounded-lg group-hover:bg-white shadow-sm border border-transparent group-hover:border-slate-100 transition-all">
                <ArrowLeft className="h-4 w-4" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-900">Retour au réseau</span>
            </Link>
          )}
          <h1 className="text-3xl font-black text-slate-900 tracking-tighter uppercase flex items-center gap-3">
            Journal : {currentStation?.name}
            <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse"></div>
          </h1>
          <p className="text-slate-500 font-medium italic text-sm">Suivi dynamique des vacations pompistes.</p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 lg:w-1/2">
           <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-center">
              <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Ventes (Jour)</p>
              <span className="text-lg font-black text-slate-900"><CurrencyAmount amount={Number(stats[0]?.totalAmount) || 0} /></span>
           </div>
           <div className="bg-white p-5 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-center">
              <p className="text-[8px] font-black text-slate-400 uppercase mb-1">Volume (Jour)</p>
              <span className="text-lg font-black text-orange-600">{(Number(stats[0]?.totalLiters) || 0).toLocaleString()} L</span>
           </div>
           <div className="bg-slate-900 p-5 rounded-3xl shadow-lg flex flex-col justify-center items-center text-white hidden sm:flex">
              <p className="text-[8px] font-black opacity-60 uppercase mb-1">Services Actifs</p>
              <span className="text-xl font-black">{Number(stats[0]?.activeCount) || 0}</span>
           </div>
        </div>
      </div>

      {/* Liste des Vacations */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {journalShifts.map((shift) => {
          const liters = shift.meterReadings.reduce((acc, r) => acc + Number(r.litersSold || 0), 0);
          return (
            <div key={shift.id} className="group bg-white rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-xl transition-all duration-500 overflow-hidden flex flex-col">
              <div className="p-6">
                <div className="flex justify-between items-start mb-4">
                  <div className="h-12 w-12 rounded-2xl bg-slate-900 flex items-center justify-center text-orange-500 text-xl font-black">
                    {shift.pompiste.name.charAt(0)}
                  </div>
                  <span className={cn(
                    "px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest",
                    shift.status === 'OPEN' ? "bg-emerald-100 text-emerald-700 border border-emerald-200" : "bg-slate-50 text-slate-400 border border-slate-100"
                  )}>
                    {shift.status === 'OPEN' ? 'En Cours' : 'Clôturé'}
                  </span>
                </div>
                <h3 className="text-lg font-black text-slate-900 uppercase tracking-tighter truncate">{shift.pompiste.name}</h3>
                <div className="flex items-center gap-2 mt-1 opacity-50">
                    <Clock className="h-3 w-3" />
                    <p className="text-[9px] font-bold uppercase">{new Date(shift.startTime).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</p>
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50/50 flex-1 flex justify-between items-center text-[10px] font-black uppercase">
                <div>
                  <p className="text-slate-400 mb-0.5">Recette (<CurrencyCode />)</p>
                  <p className="text-slate-900 text-sm">{(Number(shift.totalAmountCalculated)).toLocaleString()}</p>
                </div>
                <div className="text-right">
                  <p className="text-slate-400 mb-0.5">Volume (L)</p>
                  <p className="text-orange-600 text-sm">{liters.toLocaleString()}</p>
                </div>
              </div>

              <div className="p-4 bg-white">
                <Link
                  href={`/controleur/services/${shift.id}`}
                  className="w-full py-4 bg-slate-900 text-white rounded-2xl text-[9px] font-black uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-orange-500 shadow-md active:scale-95 transition-all"
                >
                  Inspecter les détails
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
