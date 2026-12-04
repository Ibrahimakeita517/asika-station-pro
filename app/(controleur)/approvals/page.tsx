import { db } from "@/db";
import { fuelPrices, users, stations } from "@/db/schema";
import { eq, and, desc, inArray } from "drizzle-orm";
import {
  CheckCircle2,
  XCircle,
  Droplet,
  Clock,
  User,
  ShieldCheck,
  TrendingDown,
  TrendingUp
} from "lucide-react";
import { approvePriceChange } from "@/app/actions/prices";
import { getCurrentUser } from "@/app/actions/auth";
import { redirect } from "next/navigation";

export default async function ControleurApprovalsPage() {
  const user = await getCurrentUser();
  if (!user || !user.companyId || (user.role !== "CONTROLEUR" && user.role !== "PDG")) {
    redirect("/login");
  }

  const companyStations = await db.select({ id: stations.id })
    .from(stations)
    .where(eq(stations.companyId, user.companyId));
  const stationIds = companyStations.map((station) => station.id);

  const pendingRequests = stationIds.length ? await db.query.fuelPrices.findMany({
    where: and(
      inArray(fuelPrices.stationId, stationIds),
      eq(fuelPrices.status, "PENDING")
    ),
    with: {
      requestedBy: true,
    },
    orderBy: [desc(fuelPrices.activeFrom)]
  }) : [];

  // On récupère aussi le prix actuel pour comparer
  const currentPrices = stationIds.length ? await db.query.fuelPrices.findMany({
    where: and(
      inArray(fuelPrices.stationId, stationIds),
      eq(fuelPrices.status, "APPROVED")
    ),
    orderBy: [desc(fuelPrices.activeFrom)]
  }) : [];

  return (
    <div className="p-6 space-y-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <div className="p-3 bg-brand-black rounded-2xl shadow-lg shadow-brand-black/20 text-white">
          <ShieldCheck className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-brand-black tracking-tight uppercase">Centre de Validation</h1>
          <p className="text-brand-black/50 text-sm font-medium italic">Double commande : Confirmation des tarifs carburant.</p>
        </div>
      </div>

      {pendingRequests.length === 0 ? (
        <div className="bg-white rounded-[2.5rem] border-2 border-dashed border-brand-black/5 p-20 text-center flex flex-col items-center justify-center">
          <div className="bg-brand-gray p-6 rounded-full mb-4">
            <CheckCircle2 className="h-12 w-12 text-brand-black/10" />
          </div>
          <h3 className="text-xl font-bold text-brand-black/30">Aucune demande en attente</h3>
          <p className="text-brand-black/30 text-sm mt-2">Le gérant n'a soumis aucune modification de prix.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {pendingRequests.map((req) => {
            const current = currentPrices.find(p => p.fuelType === req.fuelType);
            const diff = current ? Number(req.price) - Number(current.price) : 0;

            return (
              <div key={req.id} className="bg-white rounded-[2.5rem] border border-brand-black/5 shadow-xl overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="p-8">
                  <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 mb-8">
                    <div className="flex items-center gap-5">
                      <div className={`h-16 w-16 rounded-3xl flex items-center justify-center text-white shadow-lg ${
                        req.fuelType === 'ESSENCE' ? 'bg-brand-orange' : 'bg-brand-black'
                      }`}>
                        <Droplet className="h-8 w-8" />
                      </div>
                      <div>
                        <h2 className="text-2xl font-black text-brand-black uppercase tracking-tight">{req.fuelType}</h2>
                        <div className="flex items-center gap-2 text-brand-black/40 mt-1">
                          <User className="h-3 w-3" />
                          <p className="text-[10px] font-black uppercase tracking-widest">Demande de {req.requestedBy?.name}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-8">
                      <div className="text-center">
                        <p className="text-[9px] font-black text-brand-black/30 uppercase tracking-[0.2em] mb-1">Actuel</p>
                        <p className="text-lg font-black text-brand-black/30 line-through">
                          {current ? Number(current.price).toLocaleString() : '0'} F
                        </p>
                      </div>
                      <div className="h-12 w-[1px] bg-brand-gray"></div>
                      <div className="text-center">
                        <p className="text-[9px] font-black text-brand-orange uppercase tracking-[0.2em] mb-1">Nouveau</p>
                        <p className="text-3xl font-black text-brand-black">
                          {Number(req.price).toLocaleString()} <span className="text-xs">F</span>
                        </p>
                        <div className={`mt-1 flex items-center justify-center gap-1 text-[10px] font-black uppercase ${
                          diff > 0 ? 'text-brand-orange' : 'text-brand-orange'
                        }`}>
                          {diff > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                          {diff > 0 ? '+' : ''}{diff} F
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="bg-brand-gray rounded-2xl p-4 flex items-start gap-4 border border-brand-black/5 mb-8">
                    <Clock className="h-5 w-5 text-brand-orange shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs text-brand-black/70 font-bold leading-relaxed">
                        Cette modification a été demandée le {new Date(req.activeFrom).toLocaleDateString('fr-FR')} à {new Date(req.activeFrom).toLocaleTimeString('fr-FR')}.
                        En approuvant, vous confirmez que ce tarif est conforme aux directives officielles.
                      </p>
                    </div>
                  </div>

                  <form action={async () => {
                    "use server";
                    await approvePriceChange(req.id);
                  }} className="flex gap-4">
                    <button
                      type="submit"
                      className="flex-1 py-5 bg-brand-orange text-white rounded-2xl font-black text-xs uppercase tracking-[0.2em] shadow-lg shadow-brand-orange/20 hover:bg-brand-orange/90 active:scale-[0.98] transition-all flex items-center justify-center gap-3"
                    >
                      <CheckCircle2 className="h-5 w-5" />
                      Appliquer ce tarif
                    </button>
                    <button
                      type="button"
                      className="px-8 py-5 bg-white text-brand-black/30 border border-brand-black/10 rounded-2xl font-black text-xs uppercase tracking-[0.2em] hover:bg-brand-gray hover:text-brand-orange transition-all flex items-center justify-center"
                    >
                      <XCircle className="h-5 w-5" />
                    </button>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="p-8 bg-brand-black rounded-[2.5rem] text-white shadow-2xl relative overflow-hidden mt-12">
        <div className="relative z-10 flex items-center justify-between">
          <div className="max-w-md">
            <h3 className="font-black text-lg uppercase mb-2">Sécurité Double Commande</h3>
            <p className="text-white/50 text-xs font-medium leading-relaxed">
              Le système STATION PRO garantit qu'aucun changement de prix n'est possible sans votre signature numérique. Vos actions sont enregistrées dans le journal d'activité de la station.
            </p>
          </div>
          <div className="hidden md:block">
            <div className="h-20 w-20 rounded-full border-4 border-brand-orange/30 flex items-center justify-center">
                <ShieldCheck className="h-10 w-10 text-brand-orange" />
            </div>
          </div>
        </div>
        <div className="absolute top-[-50%] left-[-20%] h-64 w-64 bg-brand-orange/10 rounded-full blur-3xl"></div>
      </div>
    </div>
  );
}
