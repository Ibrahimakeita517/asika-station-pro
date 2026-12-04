import { getDeliveryAuditData } from "@/app/actions/audit";
import {
  Truck,
  FileCheck,
  AlertTriangle,
  CheckCircle2,
  Search,
  Filter,
  ArrowRight,
  ShieldAlert,
  Calendar,
  Eye,
  FileText,
  TrendingUp
} from "lucide-react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

export default async function DeliveriesAuditPage() {
  const deliveries = await getDeliveryAuditData();

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <Truck className="h-6 w-6 text-indigo-500" />
            Audit des Approvisionnements
          </h1>
          <p className="text-slate-500 text-sm font-medium">Contrôle des réceptions de carburant et des bons de livraison</p>
        </div>

        <div className="flex items-center gap-2">
           <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="N° Bon ou Fournisseur..."
                className="pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20 w-64"
              />
           </div>
           <button className="p-2 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition-all text-slate-600">
              <Filter className="h-5 w-5" />
           </button>
        </div>
      </div>

      {/* Delivery Table */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-100">
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date / Réf</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Fournisseur & Cuve</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Quantité (BL → Réelle)</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Montant Total</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Réceptionné par</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Audit Doc</th>
                <th className="px-6 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {deliveries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-400">
                    <div className="flex flex-col items-center">
                      <FileText className="h-10 w-10 mb-2 opacity-20" />
                      <p>Aucune livraison enregistrée à auditer.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                deliveries.map((delivery: any) => {
                  const hasGap = Number(delivery.quantityOrdered) !== Number(delivery.quantityReceived);

                  return (
                    <tr key={delivery.id} className={cn(
                      "hover:bg-slate-50/80 transition-all group",
                      hasGap && "bg-amber-50/30"
                    )}>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <p className="text-sm font-bold text-slate-900">
                          {format(new Date(delivery.receivedAt), 'dd MMM yyyy', { locale: fr })}
                        </p>
                        <p className="text-[10px] text-indigo-600 font-bold uppercase tracking-tighter">
                          {delivery.deliveryNoteRef || 'SANS RÉF'}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-bold text-slate-900">{delivery.supplier?.name}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className="text-[10px] bg-slate-100 px-1.5 py-0.5 rounded text-slate-500 font-bold">
                            {delivery.tank?.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                           <span className="text-xs text-slate-400 font-medium line-through">
                             {Number(delivery.quantityOrdered).toLocaleString()}L
                           </span>
                           <ArrowRight className="h-3 w-3 text-slate-300" />
                           <span className={cn(
                             "text-sm font-black",
                             hasGap ? "text-amber-600" : "text-slate-900"
                           )}>
                             {Number(delivery.quantityReceived).toLocaleString()} L
                           </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-right whitespace-nowrap">
                        <p className="text-sm font-black text-slate-900"><CurrencyAmount amount={delivery.totalAmount} /></p>
                        <p className="text-[10px] text-slate-400 font-bold"><CurrencyAmount amount={delivery.unitPrice} />/L</p>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm font-medium text-slate-600 italic">
                          {delivery.receivedBy?.name}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        {hasGap ? (
                          <div className="flex items-center justify-center gap-1 text-amber-600">
                            <AlertTriangle className="h-4 w-4" />
                            <span className="text-[9px] font-black uppercase tracking-tighter">Écart BL</span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-center gap-1 text-emerald-600">
                            <FileCheck className="h-4 w-4" />
                            <span className="text-[9px] font-black uppercase tracking-tighter">Certifié</span>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <button className="p-2 bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 transition-all">
                          <Eye className="h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Alert Panel for Controller */}
      <div className="bg-indigo-900 rounded-[2.5rem] p-8 text-white relative overflow-hidden shadow-xl shadow-indigo-100">
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div>
            <h3 className="text-xl font-black mb-4 flex items-center gap-3">
              <ShieldAlert className="h-6 w-6 text-indigo-300" />
              Points de contrôle Livraison
            </h3>
            <ul className="space-y-3">
              <li className="flex gap-3 text-sm text-indigo-100/80">
                <div className="h-5 w-5 rounded-full bg-indigo-500/30 flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-white">1</div>
                Vérifier que le prix d'achat correspond au tarif négocié avec {`[Fournisseur]`}.
              </li>
              <li className="flex gap-3 text-sm text-indigo-100/80">
                <div className="h-5 w-5 rounded-full bg-indigo-500/30 flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-white">2</div>
                Signaler tout écart entre la quantité commandée (BL) et la quantité réellement mesurée en cuve.
              </li>
              <li className="flex gap-3 text-sm text-indigo-100/80">
                <div className="h-5 w-5 rounded-full bg-indigo-500/30 flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-white">3</div>
                S'assurer de la présence du scan du Bon de Livraison pour chaque opération.
              </li>
            </ul>
          </div>
          <div className="hidden lg:block">
             <div className="bg-white/10 backdrop-blur-md rounded-3xl p-6 border border-white/10">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-black uppercase tracking-widest text-indigo-200">Volume Total Reçu (Mois)</span>
                  <TrendingUp className="h-4 w-4 text-emerald-400" />
                </div>
                <div className="text-4xl font-black mb-2">125 000 L</div>
                <div className="w-full bg-white/10 h-2 rounded-full overflow-hidden">
                   <div className="bg-indigo-400 h-full w-[65%]"></div>
                </div>
             </div>
          </div>
        </div>
        {/* Background blobs */}
        <div className="absolute bottom-0 left-0 -mb-20 -ml-20 h-64 w-64 bg-indigo-600/20 rounded-full blur-3xl"></div>
      </div>
    </div>
  );
}
