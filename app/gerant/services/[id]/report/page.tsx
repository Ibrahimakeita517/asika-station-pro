import { db } from "@/db";
import { shifts, users, meterReadings, nozzles, cashReceipts, pompisteDebts } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import {
  FileText,
  Printer,
  ArrowLeft,
  Droplets,
  Banknote,
  AlertCircle,
  Clock,
  User,
  MapPin
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cn } from "@/lib/utils";
import { getSessionUser } from "@/lib/auth";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

export default async function ServiceReportPage(props: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user || user.role !== "GERANT" || !user.companyId || !user.stationId) {
    return notFound();
  }

  const params = await props.params;
  const shiftId = params.id;

  const shift = await db.query.shifts.findFirst({
    where: and(
      eq(shifts.id, shiftId),
      eq(shifts.stationId, user.stationId),
    ),
    with: {
      pompiste: true,
      station: true,
      meterReadings: {
        with: {
          nozzle: true
        }
      },
      cashReceipts: true,
      debts: true
    }
  });

  if (!shift) return notFound();

  const totalSold = shift.meterReadings.reduce((acc, r) => acc + Number(r.amount), 0);
  const totalLiters = shift.meterReadings.reduce((acc, r) => acc + Number(r.litersSold), 0);

  // Since we changed cashReceipts to many(), we take the first one if it exists
  const receipt = shift.cashReceipts && shift.cashReceipts.length > 0 ? shift.cashReceipts[0] : null;

  return (
    <div className="p-4 sm:p-8 max-w-4xl mx-auto space-y-8 print:p-0 print:max-w-none">
      {/* Navigation - Hidden on Print */}
      <div className="flex items-center justify-between print:hidden">
        <Link
          href={`/gerant/services/${shiftId}`}
          className="inline-flex items-center text-sm font-bold text-gray-400 hover:text-brand-orange transition-colors uppercase tracking-widest text-[10px]"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Retour au service
        </Link>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center px-6 py-3 bg-brand-black text-white text-[10px] font-black uppercase tracking-widest rounded-2xl hover:bg-[#262626] transition-all shadow-xl active:scale-95"
        >
          <Printer className="h-4 w-4 mr-2 text-brand-orange" />
          Imprimer le rapport
        </button>
      </div>

      {/* Report Container */}
      <div className="bg-white rounded-[2.5rem] border border-gray-100 shadow-2xl overflow-hidden print:shadow-none print:border-none print:rounded-none">
        {/* Header */}
        <div className="p-10 border-b border-gray-100 bg-brand-black text-white flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-6">
            <div className="h-20 w-20 bg-brand-orange rounded-3xl flex items-center justify-center text-white shadow-2xl border-4 border-[#262626]">
              <FileText className="h-10 w-10" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tight uppercase">Rapport Fin Service</h1>
              <p className="text-brand-orange font-black text-[10px] uppercase tracking-[0.2em] flex items-center gap-1.5 mt-2">
                <span className="bg-brand-orange/20 px-2 py-0.5 rounded">Réf: {shift.id.slice(0, 8).toUpperCase()}</span>
                <span className="text-gray-400">•</span>
                <span className={cn(
                  "px-2 py-0.5 rounded",
                  shift.status === 'OPEN' ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'
                )}>{shift.status}</span>
              </p>
            </div>
          </div>
          <div className="text-right">
             <div className="flex items-center gap-2 justify-end mb-2">
               <MapPin className="h-5 w-5 text-brand-orange" />
               <p className="text-xl font-black tracking-tight">{shift.station.name}</p>
             </div>
             <p className="text-[10px] text-gray-500 font-black uppercase tracking-widest">Généré le {new Date().toLocaleString('fr-FR')}</p>
          </div>
        </div>

        {/* Content */}
        <div className="p-10 space-y-12">
          {/* Section: Infos Agent */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <div className="space-y-6">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 border-b border-gray-50 pb-3 flex items-center gap-2">
                <User className="h-4 w-4 text-brand-orange" />
                Informations Pompiste
              </h3>
              <div className="flex items-center gap-5 bg-gray-50 p-6 rounded-[2rem] border border-gray-100">
                <div className="h-14 w-14 rounded-2xl bg-brand-black flex items-center justify-center font-black text-brand-orange text-xl shadow-lg">
                  {shift.pompiste.name.charAt(0)}
                </div>
                <div>
                  <p className="font-black text-brand-black text-lg">{shift.pompiste.name}</p>
                  <p className="text-xs font-bold text-gray-400">{shift.pompiste.email}</p>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 border-b border-gray-50 pb-3 flex items-center gap-2">
                <Clock className="h-4 w-4 text-brand-orange" />
                Horaires du Service
              </h3>
              <div className="grid grid-cols-2 gap-4 bg-gray-50 p-6 rounded-[2rem] border border-gray-100">
                <div>
                  <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Début</p>
                  <p className="text-sm font-black text-brand-black">{new Date(shift.startTime).toLocaleString('fr-FR')}</p>
                </div>
                <div>
                  <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest mb-1">Fin</p>
                  <p className="text-sm font-black text-brand-black">
                    {shift.endTime ? new Date(shift.endTime).toLocaleString('fr-FR') : 'En cours'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Section: Ventes au Compteur */}
          <div className="space-y-6">
             <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 border-b border-gray-50 pb-3 flex items-center gap-2">
                <Droplets className="h-4 w-4 text-brand-orange" />
                Détail des Ventes (Compteurs)
             </h3>
             <div className="overflow-hidden border border-gray-100 rounded-[2rem] shadow-sm">
               <table className="w-full text-left text-sm">
                 <thead>
                   <tr className="bg-brand-black border-b border-white/5 text-[9px] font-black text-gray-400 uppercase tracking-[0.15em]">
                     <th className="px-6 py-4">Pistolet</th>
                     <th className="px-6 py-4 text-right">Index Début</th>
                     <th className="px-6 py-4 text-right">Index Fin</th>
                     <th className="px-6 py-4 text-right">Volume (L)</th>
                     <th className="px-6 py-4 text-right">Prix (L)</th>
                     <th className="px-6 py-4 text-right">Total</th>
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-gray-50 font-bold text-brand-black bg-white">
                   {shift.meterReadings.map((reading) => (
                     <tr key={reading.id} className="hover:bg-gray-50/50 transition-colors">
                       <td className="px-6 py-4 font-black uppercase text-xs">{reading.nozzle.fuelType}</td>
                       <td className="px-6 py-4 text-right font-mono text-gray-400">{Number(reading.startIndex).toLocaleString()}</td>
                       <td className="px-6 py-4 text-right font-mono text-gray-400">{reading.endIndex ? Number(reading.endIndex).toLocaleString() : '---'}</td>
                       <td className="px-6 py-4 text-right text-brand-orange font-black">{Number(reading.litersSold).toLocaleString()} L</td>
                       <td className="px-6 py-4 text-right text-gray-400 font-mono text-xs">{reading.fuelPrice}</td>
                       <td className="px-6 py-4 text-right font-black text-brand-black"><CurrencyAmount amount={reading.amount || 0} /></td>
                     </tr>
                   ))}
                 </tbody>
                 <tfoot>
                   <tr className="bg-brand-black text-white font-black">
                     <td colSpan={3} className="px-6 py-5 text-[10px] uppercase tracking-[0.2em]">Total Général</td>
                     <td className="px-6 py-5 text-right text-brand-orange font-black text-base">{totalLiters.toLocaleString()} L</td>
                     <td></td>
                     <td className="px-6 py-5 text-right text-xl text-white font-black"><CurrencyAmount amount={totalSold} /></td>
                   </tr>
                 </tfoot>
               </table>
             </div>
          </div>

          {/* Section: Bilan de Caisse & Dettes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            {/* Recette Réelle */}
            <div className="space-y-6">
               <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 border-b border-gray-50 pb-3 flex items-center gap-2">
                  <Banknote className="h-4 w-4 text-brand-orange" />
                  Versement Effectué
               </h3>
               <div className="bg-gray-50 p-8 rounded-[2rem] border border-gray-100 space-y-6 shadow-sm">
                 <div className="flex justify-between items-center">
                   <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Montant attendu</p>
                   <p className="font-black text-brand-black"><CurrencyAmount amount={totalSold} /></p>
                 </div>
                 <div className="flex justify-between items-center p-4 bg-white rounded-2xl border border-gray-100">
                   <p className="text-xs font-black text-brand-orange uppercase tracking-widest">Reçu en caisse</p>
                   <p className="text-2xl font-black text-brand-black">{receipt ? <CurrencyAmount amount={receipt.amountReceived} /> : '---'}</p>
                 </div>
                 <div className="pt-4 border-t border-gray-200 flex justify-between items-center">
                   <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Écart constaté</p>
                   <p className={cn(
                     "text-lg font-black",
                     receipt && Number(receipt.gap) < 0 ? "text-red-600" : "text-green-600"
                   )}>
                     {receipt ? <CurrencyAmount amount={receipt.gap} /> : '---'}
                   </p>
                 </div>
               </div>
            </div>

            {/* Dettes & Engagements */}
            <div className="space-y-6">
               <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-red-500 border-b border-red-50 pb-3 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  Dettes & Engagements
               </h3>
               <div className="space-y-4">
                 {shift.debts.map((debt) => (
                   <div key={debt.id} className="p-6 bg-red-50/50 border border-red-100 rounded-[2rem] flex justify-between items-center shadow-sm">
                     <div>
                       <p className="text-[10px] font-black text-red-600 uppercase tracking-widest">Manquant de Caisse</p>
                       <p className="text-[9px] text-red-400 font-black mt-1 uppercase tracking-tight">Statut: {debt.status}</p>
                     </div>
                     <p className="text-xl font-black text-red-700"><CurrencyAmount amount={debt.amount} /></p>
                   </div>
                 ))}
                 {shift.debts.length === 0 && (
                   <div className="p-12 text-center border-2 border-dashed border-gray-100 rounded-[2rem] bg-gray-50/30">
                     <p className="text-gray-300 text-[10px] font-black uppercase tracking-widest italic">Aucune dette enregistrée pour ce service.</p>
                   </div>
                 )}
               </div>
            </div>
          </div>

          {/* Section: Signatures */}
          <div className="pt-16 grid grid-cols-2 gap-20">
             <div className="space-y-24">
                <p className="text-[9px] font-black uppercase tracking-[0.3em] text-gray-400 text-center">Visa de l'Agent Pompiste</p>
                <div className="border-b-2 border-gray-100 w-full mx-auto max-w-[200px]"></div>
             </div>
             <div className="space-y-24">
                <p className="text-[9px] font-black uppercase tracking-[0.3em] text-gray-400 text-center">Visa de la Direction Gérance</p>
                <div className="border-b-2 border-gray-100 w-full mx-auto max-w-[200px]"></div>
             </div>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-brand-black p-6 text-center border-t border-white/5">
          <p className="text-[8px] text-gray-500 font-black uppercase tracking-[0.5em]">Propulsé par ASIKA STATIONS • Système de Gestion Intégrée Hautes Performances</p>
        </div>
      </div>
    </div>
  );
}
