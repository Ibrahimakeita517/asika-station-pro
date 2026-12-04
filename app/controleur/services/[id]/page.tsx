import { db } from "@/db";
import { shifts, meterReadings, cashReceipts, pompisteDebts, stations } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import {
  ArrowLeft,
  Fuel,
  Calculator,
  Banknote,
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  ChevronRight,
  Printer
} from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { cn } from "@/lib/utils";
import MeterReadingsControl from "@/components/controleur/MeterReadingsControl";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

export default async function ServiceDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user || !user.companyId || !["CONTROLEUR", "ADMIN", "PDG"].includes(user.role)) redirect("/login");

  const { id } = await params;

  // Diagnostic : On vérifie d'abord si le shift existe sans les relations complexes
  const rawShift = await db.select({ id: shifts.id })
    .from(shifts)
    .innerJoin(stations, eq(shifts.stationId, stations.id))
    .where(and(
      eq(shifts.id, id),
      eq(stations.companyId, user.companyId),
    ))
    .limit(1);

  if (!rawShift || rawShift.length === 0) {
    console.error(`[DIAGNOSTIC] Service ID non trouvé : ${id}`);
    return notFound();
  }

  // Récupération complète du service avec ses relations
  const shift = await db.query.shifts.findFirst({
    where: eq(shifts.id, id),
    with: {
      pompiste: true,
      station: true,
      meterReadings: {
        with: {
          nozzle: {
            with: {
              pump: true
            }
          }
        }
      },
      cashReceipts: true,
      debts: true
    }
  });

  if (!shift) return notFound();

  const totalLiters = shift.meterReadings.reduce((acc, r) => acc + Number(r.litersSold || 0), 0);
  const totalAmount = Number(shift.totalAmountCalculated || 0);
  const receipt = shift.cashReceipts?.[0];
  const gap = receipt ? Number(receipt.gap) : 0;

  return (
    <div className="space-y-8 pb-20 p-6 bg-slate-50 min-h-screen">
      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/controleur/services"
          className="group flex items-center gap-2 text-slate-500 hover:text-brand-black transition-colors"
        >
          <div className="p-2 rounded-xl group-hover:bg-slate-100 transition-colors text-slate-900">
            <ArrowLeft className="h-4 w-4" />
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest">Journal des services</span>
        </Link>

        <button className="flex items-center gap-2 px-6 py-3 bg-slate-900 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 shadow-lg">
          <Printer className="h-4 w-4" />
          Imprimer
        </button>
      </div>

      {/* Header Info Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col md:flex-row gap-8 items-center">
          <div className="h-20 w-20 rounded-3xl bg-slate-900 flex items-center justify-center text-orange-500 text-3xl font-black shadow-xl">
            {shift.pompiste.name.charAt(0)}
          </div>
          <div className="flex-1 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2">
              <h1 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">{shift.pompiste.name}</h1>
              <span className={cn(
                "px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest",
                shift.status === 'OPEN' ? "bg-emerald-100 text-emerald-700" : "bg-slate-100 text-slate-500"
              )}>
                {shift.status === 'OPEN' ? 'En cours' : 'Clôturé'}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-slate-400">
              <div className="flex items-center gap-2">
                <MapPin className="h-3 w-3" />
                <span className="text-[9px] font-bold uppercase">{shift.station.name}</span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-3 w-3" />
                <span className="text-[9px] font-bold uppercase">
                  {new Date(shift.startTime).toLocaleString('fr-FR')}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className={cn(
          "p-8 rounded-[2.5rem] border flex flex-col justify-center items-center text-center",
          gap === 0 ? "bg-emerald-50 border-emerald-100 text-emerald-700" : "bg-rose-50 border-rose-100 text-rose-700"
        )}>
          <p className="text-[9px] font-black uppercase tracking-widest mb-2 opacity-60">Écart de Caisse</p>
          <div className="text-3xl font-black tabular-nums"><CurrencyAmount amount={gap} /></div>
          <p className="text-[9px] font-bold uppercase mt-1">{gap === 0 ? "Parfait" : "Anomalie détectée"}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Readings Table Interactif avec Recherche et Filtres */}
        <div className="xl:col-span-2">
          <MeterReadingsControl readings={shift.meterReadings as any} />
        </div>

        {/* Totals & Notes */}
        <div className="space-y-6">
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6">
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Récapitulatif Financier</h2>
            <div className="space-y-3">
              <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl">
                <span className="text-[9px] font-black text-slate-500 uppercase">Attendu</span>
                <span className="font-black text-slate-900"><CurrencyAmount amount={totalAmount} /></span>
              </div>
              <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl border-2 border-dashed border-slate-200">
                <span className="text-[9px] font-black text-slate-500 uppercase">Encaissé</span>
                <span className="font-black text-emerald-600">
                  {receipt ? <CurrencyAmount amount={receipt.amountReceived} /> : 'Non clôturé'}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white shadow-2xl">
             <div className="flex items-center gap-2 mb-6">
                <AlertTriangle className="h-4 w-4 text-orange-500" />
                <h2 className="text-[10px] font-black uppercase tracking-widest">Analyse IA</h2>
             </div>
             <p className="text-[10px] text-slate-400 leading-relaxed font-medium">
                {gap === 0
                  ? "La vacation est parfaitement équilibrée. Les index correspondent aux encaissements déclarés par le gérant."
                  : "Un écart a été détecté. Vérifiez les notes de clôture et les dettes pompistes éventuelles pour justifier la différence."}
             </p>
          </div>
        </div>
      </div>
    </div>
  );
}
