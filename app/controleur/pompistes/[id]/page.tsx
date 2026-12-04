import { db } from "@/db";
import { users, shifts, meterReadings, cashReceipts, pompisteDebts } from "@/db/schema";
import { eq, desc, and } from "drizzle-orm";
import {
  ArrowLeft,
  Fuel,
  Banknote,
  AlertTriangle,
  CheckCircle2,
  Clock,
  MapPin,
  Calendar,
  Activity,
  ShieldAlert,
  History
} from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

export default async function PompisteDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const userSession = await getSessionUser();
  if (!userSession || !userSession.companyId || !["CONTROLEUR", "ADMIN", "PDG"].includes(userSession.role)) redirect("/login");

  const { id } = await params;

  const pompiste = await db.query.users.findFirst({
    where: and(eq(users.id, id), eq(users.companyId, userSession.companyId)),
    with: {
      station: true,
      shifts: {
        orderBy: [desc(shifts.startTime)],
        limit: 20,
        with: {
          station: true,
          cashReceipts: true,
          meterReadings: true
        }
      },
      debts: {
        where: eq(pompisteDebts.status, "UNPAID"),
        orderBy: [desc(pompisteDebts.createdAt)]
      }
    }
  });

  if (!pompiste || pompiste.role !== "POMPISTE") return notFound();

  const totalVolume = pompiste.shifts.reduce((acc, s) =>
    acc + s.meterReadings.reduce((sum, r) => sum + Number(r.litersSold || 0), 0), 0
  );

  const totalGap = pompiste.shifts.reduce((acc, s) =>
    acc + s.cashReceipts.reduce((sum, r) => sum + Number(r.gap || 0), 0), 0
  );

  const unpaidDebtsTotal = pompiste.debts.reduce((acc, d) => acc + Number(d.amount), 0);

  return (
    <div className="space-y-8 pb-20 p-6 bg-slate-50 min-h-screen">
      {/* Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/controleur/pompistes"
          className="group flex items-center gap-2 text-slate-500 hover:text-slate-900 transition-colors"
        >
          <div className="p-2 rounded-xl group-hover:bg-white shadow-sm border border-transparent group-hover:border-slate-100 transition-all">
            <ArrowLeft className="h-4 w-4" />
          </div>
          <span className="text-[10px] font-black uppercase tracking-widest">Retour à la liste</span>
        </Link>
      </div>

      {/* Profile Header */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm flex flex-col md:flex-row gap-8 items-center">
          <div className="h-24 w-24 rounded-3xl bg-slate-900 flex items-center justify-center text-orange-500 text-4xl font-black shadow-xl border-4 border-white">
            {pompiste.name.charAt(0)}
          </div>
          <div className="flex-1 text-center md:text-left">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 mb-2">
              <h1 className="text-3xl font-black text-slate-900 uppercase tracking-tighter">{pompiste.name}</h1>
              <span className={cn(
                "px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border",
                pompiste.status === 'ACTIVE' ? "bg-emerald-50 text-emerald-700 border-emerald-100" : "bg-slate-100 text-slate-500 border-slate-200"
              )}>
                {pompiste.status === 'ACTIVE' ? 'Actif' : 'Inactif'}
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-slate-400">
              <div className="flex items-center gap-2">
                <MapPin className="h-3 w-3 text-orange-500" />
                <span className="text-[9px] font-black uppercase tracking-widest">{pompiste.station?.name || "Non assigné"}</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-3 w-3 text-slate-300" />
                <span className="text-[9px] font-bold uppercase">{pompiste.role} ID: {pompiste.id.slice(0,8)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className={cn(
          "p-8 rounded-[2.5rem] border flex flex-col justify-center items-center text-center shadow-sm transition-all",
          unpaidDebtsTotal > 0 ? "bg-rose-50 border-rose-100 text-rose-700" : "bg-emerald-50 border-emerald-100 text-emerald-700"
        )}>
          <p className="text-[9px] font-black uppercase tracking-widest mb-2 opacity-60">Dettes Impayées</p>
          <div className="text-3xl font-black tabular-nums"><CurrencyAmount amount={unpaidDebtsTotal} /></div>
          <p className="text-[9px] font-bold uppercase mt-1">{unpaidDebtsTotal > 0 ? "Solde débiteur" : "Aucune dette"}</p>
        </div>
      </div>

      {/* Stats Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Volume Total (20 derniers)</p>
            <div className="flex items-end gap-2">
               <span className="text-2xl font-black text-slate-900">{totalVolume.toLocaleString()}</span>
               <span className="text-xs font-black text-slate-300 mb-1">LITRES</span>
            </div>
         </div>
         <div className="bg-white p-6 rounded-[2.5rem] border border-slate-100 shadow-sm">
            <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-2">Écart Cumulé</p>
            <div className={cn("text-2xl font-black", totalGap < 0 ? "text-rose-600" : "text-emerald-600")}>
               <CurrencyAmount amount={totalGap} />
            </div>
         </div>
         <div className="bg-slate-900 p-6 rounded-[2.5rem] shadow-xl text-white">
            <p className="text-[9px] font-black text-white/40 uppercase tracking-widest mb-2">Services Effectués</p>
            <div className="text-2xl font-black">{pompiste.shifts.length}</div>
         </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* History Table */}
        <div className="xl:col-span-2 bg-white rounded-[2.5rem] border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-50 flex items-center justify-between bg-slate-50/30">
            <div className="flex items-center gap-3">
               <History className="h-4 w-4 text-slate-400" />
               <h2 className="text-[10px] font-black uppercase tracking-widest text-slate-900">Historique des Services</h2>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-50 text-[9px] font-black text-slate-400 uppercase tracking-widest">
                  <th className="px-6 py-4">Date</th>
                  <th className="px-6 py-4">Station</th>
                  <th className="px-6 py-4 text-right">Volume</th>
                  <th className="px-6 py-4 text-right">Recette</th>
                  <th className="px-6 py-4 text-center">Écart</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {pompiste.shifts.map((shift) => {
                  const liters = shift.meterReadings.reduce((acc, r) => acc + Number(r.litersSold || 0), 0);
                  const receipt = shift.cashReceipts?.[0];
                  const gap = receipt ? Number(receipt.gap) : 0;

                  return (
                    <tr key={shift.id} className="group hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-5">
                        <div className="flex flex-col">
                           <span className="text-xs font-black text-slate-900 uppercase tracking-tighter">
                              {format(new Date(shift.startTime), "dd MMM yyyy", { locale: fr })}
                           </span>
                           <span className="text-[9px] font-bold text-slate-400 uppercase">{format(new Date(shift.startTime), "HH:mm")}</span>
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <span className="text-[10px] font-black text-slate-600 uppercase">{shift.station.name}</span>
                      </td>
                      <td className="px-6 py-5 text-right font-mono text-[11px] font-bold text-slate-600">
                        {liters.toLocaleString()} L
                      </td>
                      <td className="px-6 py-5 text-right font-black text-xs text-slate-900">
                        <CurrencyAmount amount={shift.totalAmountCalculated || 0} />
                      </td>
                      <td className="px-6 py-5 text-center">
                        <div className={cn(
                          "inline-flex px-2 py-0.5 rounded-full text-[9px] font-black uppercase",
                          gap === 0 ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                        )}>
                          <CurrencyAmount amount={gap} />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Debts & Actions */}
        <div className="space-y-6">
          <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm space-y-6">
            <h2 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">Détail des Dettes</h2>
            {pompiste.debts.length > 0 ? (
              <div className="space-y-4">
                {pompiste.debts.map((debt) => (
                  <div key={debt.id} className="p-4 bg-rose-50 border border-rose-100 rounded-2xl flex justify-between items-center">
                    <div>
                      <p className="text-[10px] font-black text-rose-700 uppercase tracking-widest">{debt.reason || "Écart de caisse"}</p>
                      <p className="text-[9px] text-rose-400 font-bold uppercase">{format(new Date(debt.createdAt), "dd/MM/yyyy")}</p>
                    </div>
                    <span className="text-sm font-black text-rose-700"><CurrencyAmount amount={debt.amount} /></span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 text-center">
                 <CheckCircle2 className="h-10 w-10 text-emerald-500 mx-auto mb-3 opacity-20" />
                 <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Aucune dette active</p>
              </div>
            )}
          </div>

          <div className="bg-orange-500 p-8 rounded-[2.5rem] text-white shadow-2xl relative overflow-hidden group">
             <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-110 transition-transform">
                <Activity className="h-32 w-32" />
             </div>
             <h3 className="text-lg font-black uppercase tracking-tighter mb-2 relative z-10">Analyse de Fiabilité</h3>
             <p className="text-[11px] font-medium leading-relaxed opacity-90 relative z-10">
                {totalGap < -5000
                  ? "Attention : Cet agent présente un cumul d'écarts significatif. Une mission d'audit physique de ses index est recommandée lors de son prochain service."
                  : "L'agent maintient un niveau de conformité satisfaisant. Les écarts sont dans la marge de tolérance opérationnelle."}
             </p>
          </div>
        </div>
      </div>
    </div>
  );
}
