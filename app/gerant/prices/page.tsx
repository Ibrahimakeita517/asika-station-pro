import { db } from "@/db";
import { fuelPrices } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getCurrentUser } from "@/app/actions/auth";
import { redirect } from "next/navigation";
import { Droplet, History, Info, Clock, CheckCircle2, AlertCircle } from "lucide-react";
import PriceRequestForm from "@/components/gerant/PriceRequestForm";
import { CurrencyAmount, CurrencyCode } from "@/components/currency/TenantCurrencyProvider";

export default async function PricesPage() {
  const manager = await getCurrentUser();
  if (!manager || manager.role !== "GERANT" || !manager.companyId || !manager.stationId) redirect("/login");
  const stationId = manager.stationId;

  // Récupérer tout l'historique et les demandes
  const allPrices = await db.query.fuelPrices.findMany({
    where: eq(fuelPrices.stationId, stationId),
    orderBy: [desc(fuelPrices.activeFrom)],
    with: {
      requestedBy: true,
      approvedBy: true,
    }
  });

  // Séparer les prix actifs des demandes en attente
  const activePrices = {
    ESSENCE: allPrices.find(p => p.fuelType === "ESSENCE" && p.status === "APPROVED"),
    GASOIL: allPrices.find(p => p.fuelType === "GASOIL" && p.status === "APPROVED"),
  };

  const pendingRequests = allPrices.filter(p => p.status === "PENDING");

  return (
    <div className="p-6 space-y-8 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl font-black text-slate-900 tracking-tight uppercase">Carburants & Prix</h1>
        <p className="text-slate-500 text-sm font-medium">Système de double validation sécurisé.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">

          {/* 1. Formulaire de proposition (Gérant) */}
          <PriceRequestForm currentPrices={activePrices} />

          {/* 2. Demandes en attente */}
          {pendingRequests.length > 0 && (
            <div className="bg-orange-50 border border-orange-100 rounded-3xl overflow-hidden">
              <div className="p-4 bg-orange-100/50 border-b border-orange-100 flex items-center gap-2">
                <Clock className="h-4 w-4 text-orange-600" />
                <h2 className="text-[10px] font-black text-orange-800 uppercase tracking-widest">Demandes en attente de validation</h2>
              </div>
              <div className="divide-y divide-orange-100">
                {pendingRequests.map((req) => (
                  <div key={req.id} className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-white rounded-xl text-orange-600 shadow-sm">
                            <Droplet className="h-4 w-4" />
                        </div>
                        <div>
                            <p className="text-xs font-black text-slate-900 uppercase">{req.fuelType}</p>
                            <p className="text-[10px] text-orange-600 font-bold">Nouveau prix proposé : <CurrencyAmount amount={req.price} /></p>
                        </div>
                    </div>
                    <div className="text-right">
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-tighter">Demandé par</p>
                        <p className="text-[10px] font-bold text-slate-700">{req.requestedBy?.name}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 3. Historique complet */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h2 className="font-black text-slate-900 flex items-center gap-2 uppercase text-sm tracking-widest">
                <History className="h-4 w-4 text-slate-400" />
                Historique des prix
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr className="text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">
                    <th className="px-6 py-4">Type</th>
                    <th className="px-6 py-4">Prix (<CurrencyCode />)</th>
                    <th className="px-6 py-4">Statut</th>
                    <th className="px-6 py-4">Validation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {allPrices.map((p) => (
                    <tr key={p.id} className="text-sm hover:bg-slate-50/50 transition-colors">
                      <td className="px-6 py-4 font-bold text-slate-700 uppercase">{p.fuelType}</td>
                      <td className="px-6 py-4 font-black text-slate-900"><CurrencyAmount amount={p.price} /></td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase tracking-tighter ${
                          p.status === 'APPROVED' ? 'bg-green-100 text-green-700' :
                          p.status === 'PENDING' ? 'bg-orange-100 text-orange-700' : 'bg-red-100 text-red-700'
                        }`}>
                          {p.status === 'APPROVED' ? 'ACTIF' : p.status === 'PENDING' ? 'EN ATTENTE' : 'REJETÉ'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {p.status === 'APPROVED' ? (
                          <div className="flex items-center gap-2">
                             <CheckCircle2 className="h-3 w-3 text-green-500" />
                             <span className="text-[10px] text-slate-500 font-bold uppercase">{p.approvedBy?.name}</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 italic">En attente...</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Sidebar Info */}
        <div className="space-y-6">
          <div className="bg-slate-900 rounded-[2rem] p-8 text-white shadow-xl relative overflow-hidden">
            <div className="relative z-10">
              <h3 className="font-black text-lg uppercase tracking-tight mb-4">Règle de sécurité</h3>
              <p className="text-slate-400 text-xs font-medium leading-relaxed mb-6">
                Pour modifier un prix, le Gérant doit faire une proposition. Un Contrôleur ou le PDG doit ensuite se connecter avec son propre compte pour approuver physiquement le changement.
              </p>
              <div className="p-4 bg-blue-600/20 border border-blue-500/30 rounded-2xl flex items-start gap-3 text-blue-200">
                <AlertCircle className="h-5 w-5 shrink-0" />
                <p className="text-[10px] font-bold leading-normal uppercase">
                  Aucun pistolet ne vendra au nouveau prix tant que la validation n'est pas effectuée.
                </p>
              </div>
            </div>
            {/* Décoration */}
            <div className="absolute top-[-20%] right-[-20%] h-40 w-40 bg-blue-600/10 rounded-full blur-3xl"></div>
          </div>
        </div>
      </div>
    </div>
  );
}
