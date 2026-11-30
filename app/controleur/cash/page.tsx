import { getCashAuditData } from "@/app/actions/audit";
import { Banknote } from "lucide-react";
import CashAuditControl from "@/components/controleur/CashAuditControl";

export default async function CashAuditPage() {
  const receipts = await getCashAuditData();

  return (
    <div className="space-y-6 pb-12">
      {/* Header simple */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-900 flex items-center gap-3">
            <div className="bg-emerald-500 p-2 rounded-2xl shadow-lg shadow-emerald-500/20">
              <Banknote className="h-6 w-6 text-white" />
            </div>
            Recettes & Caisse
          </h1>
          <p className="text-slate-500 text-sm font-medium mt-2">Audit financier : Comparaison des ventes théoriques vs versements réels gérants.</p>
        </div>
      </div>

      <CashAuditControl receipts={receipts as any} />

      {/* Guide Audit visuel */}
      <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <Banknote className="h-32 w-32" />
        </div>
        <h3 className="text-lg font-black uppercase tracking-widest mb-4 flex items-center gap-2">
           <div className="h-2 w-2 rounded-full bg-emerald-500"></div>
           Protocole de Vérification
        </h3>
        <p className="text-sm text-slate-400 leading-relaxed max-w-3xl italic">
          "Un audit de caisse est considéré comme conforme uniquement si l'écart est égal à zéro. Tout déficit (écart négatif) est automatiquement converti en dette pompiste s'il n'est pas justifié par un bon de carburant ou une dépense autorisée validée par le gérant."
        </p>
      </div>
    </div>
  );
}
