import { db } from "@/db";
import { users, shifts, cashReceipts } from "@/db/schema";
import { eq, and, desc, or } from "drizzle-orm";
import { getCurrentUser } from "@/app/actions/auth";
import { redirect } from "next/navigation";
import { Banknote, Clock, CheckCircle2, History, User } from "lucide-react";
import CashReceiptForm from "@/components/gerant/CashReceiptForm";
import Link from "next/link";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

export default async function CashReceptionPage(props: {
  searchParams: Promise<{ shiftId?: string }>;
}) {
  const searchParams = await props.searchParams;
  const manager = await getCurrentUser();
  if (!manager || manager.role !== "GERANT" || !manager.stationId || !manager.companyId) redirect("/login");
  const stationId = manager.stationId;
  const userId = manager.id;

  // 1. Récupérer TOUS les pompistes de la station avec leur dernier shift
  const allStationPompistes = await db.query.users.findMany({
    where: and(
      eq(users.companyId, manager.companyId),
      eq(users.stationId, stationId),
      or(eq(users.role, "POMPISTE"), eq(users.role, "pompiste"))
    ),
    with: {
      shifts: {
        orderBy: [desc(shifts.startTime)],
        limit: 1,
        with: {
          pompiste: true,
        }
      }
    }
  });

  // Extraire les shifts récents pour le sélecteur
  const allLatestShifts = allStationPompistes
    .map(p => p.shifts[0])
    .filter(Boolean);

  // Groupement pour l'affichage
  const pendingShifts = allLatestShifts.filter(s => s.status === "HANDOVER_PENDING");
  const activeShifts = allLatestShifts.filter(s => s.status === "OPEN");
  const inactivePompistes = allStationPompistes.filter(p =>
    !p.shifts[0] || p.shifts[0].status === "CLOSED"
  );

  const selectedShift = searchParams.shiftId
    ? await db.query.shifts.findFirst({
      where: and(
        eq(shifts.id, searchParams.shiftId),
        eq(shifts.stationId, stationId),
      ),
        with: {
          pompiste: true,
          cashReceipts: true
        }
      })
    : null;

  // Historique des encaissements
  const recentReceipts = await db.query.cashReceipts.findMany({
    where: eq(cashReceipts.managerId, userId),
    orderBy: [desc(cashReceipts.receivedAt)],
    limit: 5,
    with: {
      shift: {
        with: {
          pompiste: true
        }
      }
    }
  });

  return (
    <div className="p-6 space-y-8 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-neutral-900 tracking-tight uppercase">Réception des Recettes</h1>
          <p className="text-neutral-500 text-sm font-medium">Validez les montants et gérez les écarts de caisse.</p>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-orange-50 rounded-2xl border border-orange-100">
          <Banknote className="h-5 w-5 text-orange-600" />
          <span className="text-xs font-black text-orange-900 uppercase tracking-widest">Caisse Centrale</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Colonne de Gauche : Liste des Pompistes */}
        <div className="space-y-6">
          <div className="space-y-4">
            <h2 className="text-[10px] font-black text-neutral-400 uppercase tracking-[0.2em] flex items-center gap-2">
              <Clock className="h-4 w-4 text-orange-600" />
              En attente de versement
            </h2>

            <div className="space-y-3">
              {pendingShifts.map((shift) => (
                <Link
                  key={shift.id}
                  href={`?shiftId=${shift.id}`}
                  className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between group ${
                    selectedShift?.id === shift.id
                      ? 'bg-[#171717] border-[#171717] text-white shadow-xl shadow-neutral-900/20'
                      : 'bg-white border-neutral-200 text-neutral-900 hover:border-orange-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold text-sm ${
                      selectedShift?.id === shift.id ? 'bg-orange-600 text-white' : 'bg-neutral-100'
                    }`}>
                      {shift.pompiste.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-black text-xs uppercase tracking-tight">{shift.pompiste.name}</p>
                      <p className={`text-[9px] font-black uppercase tracking-tighter ${
                        selectedShift?.id === shift.id ? 'text-neutral-400' : 'text-neutral-400'
                      }`}>Service du {new Date(shift.startTime).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <div className="text-right">
                      <p className={`text-xs font-black ${selectedShift?.id === shift.id ? 'text-orange-500' : 'text-neutral-900'}`}><CurrencyAmount amount={shift.totalAmountCalculated || 0} /></p>
                  </div>
                </Link>
              ))}

              {pendingShifts.length === 0 && (
                <div className="p-8 bg-neutral-50 rounded-[2rem] border-2 border-dashed border-neutral-200 text-center">
                  <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest">Aucun versement en attente</p>
                </div>
              )}
            </div>
          </div>

          {/* Section : Pompistes en service actuellement - RENDUS CLIQUABLES */}
          {activeShifts.length > 0 && (
            <div className="pt-4 space-y-4">
              <h2 className="text-[10px] font-black text-neutral-400 uppercase tracking-[0.2em] flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-orange-500 animate-pulse"></div>
                En service (Intermédiaire)
              </h2>
              <div className="space-y-3">
                {activeShifts.map((shift) => (
                  <Link
                    key={shift.id}
                    href={`?shiftId=${shift.id}`}
                    className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between group ${
                      selectedShift?.id === shift.id
                        ? 'bg-[#171717] border-[#171717] text-white shadow-xl shadow-neutral-900/20'
                        : 'bg-white/50 border-neutral-100 text-neutral-600 hover:border-orange-200'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold text-sm ${
                        selectedShift?.id === shift.id ? 'bg-orange-600 text-white' : 'bg-neutral-100'
                      }`}>
                        {shift.pompiste.name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-black text-xs uppercase tracking-tight">{shift.pompiste.name}</p>
                        <span className="text-[9px] font-black text-orange-600 bg-orange-50 px-2 py-0.5 rounded-full uppercase">Actif</span>
                      </div>
                    </div>
                    <div className="text-right">
                        <p className={`text-xs font-black ${selectedShift?.id === shift.id ? 'text-orange-500' : 'text-neutral-900'}`}><CurrencyAmount amount={shift.totalAmountCalculated || 0} /></p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* Section : Pompistes enregistrés mais non actifs (Hors Service) */}
          {inactivePompistes.length > 0 && (
            <div className="pt-4 space-y-4">
              <h2 className="text-[10px] font-black text-neutral-400 uppercase tracking-[0.2em] flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-neutral-300"></div>
                Hors service / Repos
              </h2>
              <div className="space-y-2">
                {inactivePompistes.map((pompiste) => {
                  const lastShift = pompiste.shifts[0];
                  if (lastShift) {
                    return (
                      <Link
                        key={pompiste.id}
                        href={`?shiftId=${lastShift.id}`}
                        className={`w-full text-left p-4 rounded-2xl border transition-all flex items-center justify-between group ${
                          selectedShift?.id === lastShift.id
                            ? 'bg-[#171717] border-[#171717] text-white shadow-xl shadow-neutral-900/20'
                            : 'bg-neutral-50/50 border-neutral-100 text-neutral-600 hover:border-orange-200'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold text-sm ${
                            selectedShift?.id === lastShift.id ? 'bg-orange-600 text-white' : 'bg-white border border-neutral-200 text-neutral-400'
                          }`}>
                            {pompiste.name.charAt(0)}
                          </div>
                          <div>
                            <p className={`font-black text-xs uppercase tracking-tight ${selectedShift?.id === lastShift.id ? 'text-white' : 'text-neutral-500'}`}>{pompiste.name}</p>
                            <span className="text-[9px] font-black text-neutral-400 bg-white px-2 py-0.5 rounded-full border border-neutral-100 uppercase">Inactif</span>
                          </div>
                        </div>
                        {selectedShift?.id !== lastShift.id && (
                          <div className="text-right">
                              <p className="text-[10px] font-black text-neutral-400"><CurrencyAmount amount={lastShift.totalAmountCalculated || 0} /></p>
                          </div>
                        )}
                      </Link>
                    );
                  }
                  return (
                    <div key={pompiste.id} className="flex items-center justify-between p-4 bg-neutral-50/50 border border-neutral-100 rounded-2xl opacity-60">
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-xl bg-white border border-neutral-200 flex items-center justify-center font-bold text-neutral-400">
                          {pompiste.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-black text-xs uppercase text-neutral-500">{pompiste.name}</p>
                          <span className="text-[9px] font-black text-neutral-400 bg-white px-2 py-0.5 rounded-full border border-neutral-100 uppercase">Inactif</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Historique rapide */}
          <div className="pt-6">
            <h2 className="text-[10px] font-black text-neutral-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                <History className="h-4 w-4 text-orange-600" />
                Derniers Reçus
            </h2>
            <div className="bg-white rounded-[2rem] border border-neutral-100 divide-y divide-neutral-50 overflow-hidden shadow-sm">
                {recentReceipts.map((r) => (
                    <div key={r.id} className="p-4 flex items-center justify-between hover:bg-neutral-50 transition-colors">
                        <div>
                            <p className="text-[10px] font-black text-neutral-900 uppercase tracking-tight">{r.shift.pompiste.name}</p>
                            <p className="text-[9px] font-bold text-neutral-400 uppercase">{new Date(r.receivedAt).toLocaleDateString()}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-xs font-black text-neutral-900"><CurrencyAmount amount={r.amountReceived || 0} /></p>
                            {Number(r.gap) !== 0 && (
                                <p className={`text-[8px] font-black uppercase tracking-widest ${Number(r.gap) < 0 ? 'text-red-500' : 'text-orange-600'}`}>
                                    {Number(r.gap) < 0 ? 'Déficit' : 'Surplus'}
                                </p>
                            )}
                        </div>
                    </div>
                ))}
            </div>
          </div>
        </div>

        {/* Colonne Centrale : Le Formulaire */}
        <div className="lg:col-span-2">
          {selectedShift ? (
            <div className="bg-white rounded-[2.5rem] border border-neutral-100 shadow-sm overflow-hidden">
                <div className="px-8 py-6 border-b border-neutral-100 bg-neutral-50/50 flex items-center justify-between">
                    <h2 className="text-xs font-black text-neutral-900 uppercase tracking-[0.2em]">Enregistrement du versement</h2>
                    <div className="flex gap-2">
                        {selectedShift.status === 'CLOSED' && (
                            <span className="px-3 py-1 text-[10px] font-black rounded-full uppercase tracking-widest bg-green-600 text-white">
                                Clôturé
                            </span>
                        )}
                        <span className={`px-3 py-1 text-[10px] font-black rounded-full uppercase tracking-widest ${
                            selectedShift.status === 'OPEN' ? 'bg-orange-600 text-white' :
                            selectedShift.status === 'HANDOVER_PENDING' ? 'bg-[#171717] text-white' :
                            'bg-neutral-200 text-neutral-600'
                        }`}>
                            {selectedShift.status === 'OPEN' ? 'Service Ouvert' :
                             selectedShift.status === 'HANDOVER_PENDING' ? 'Service Terminé' :
                             'Historique'}
                        </span>
                    </div>
                </div>
                <div className="p-8">
                    {selectedShift.status === 'CLOSED' ? (
                        <div className="space-y-6">
                            <div className="p-6 bg-green-50 border border-green-100 rounded-[2rem] flex items-center gap-4">
                                <CheckCircle2 className="h-8 w-8 text-green-600" />
                                <div>
                                    <p className="text-sm font-black text-green-900 uppercase tracking-tight">Versement déjà effectué</p>
                                    <p className="text-xs text-green-700">Le service de {selectedShift.pompiste.name} a été clôturé avec succès.</p>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="p-6 bg-neutral-50 rounded-[2rem] border border-neutral-100">
                                    <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-1">Attendu</p>
                                    <p className="text-xl font-black text-neutral-900"><CurrencyAmount amount={selectedShift.totalAmountCalculated || 0} /></p>
                                </div>
                                <div className="p-6 bg-neutral-50 rounded-[2rem] border border-neutral-100">
                                    <p className="text-[10px] font-black text-neutral-400 uppercase tracking-widest mb-1">Total Reçu</p>
                                    <p className="text-xl font-black text-neutral-900">
                                        <CurrencyAmount amount={selectedShift.cashReceipts.reduce((acc, curr) => acc + Number(curr.amountReceived), 0)} />
                                    </p>
                                </div>
                            </div>

                            <Link
                                href="/gerant/cash-reception"
                                className="w-full py-4 bg-neutral-100 text-neutral-900 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] hover:bg-neutral-200 transition-all flex items-center justify-center"
                            >
                                Retour à la liste
                            </Link>
                        </div>
                    ) : (
                        <CashReceiptForm
                          shift={selectedShift}
                          managerId={userId || ""}
                        />
                    )}
                </div>
            </div>
          ) : (
            <div className="h-full min-h-[500px] bg-white rounded-[2.5rem] border-2 border-dashed border-neutral-200 flex flex-col items-center justify-center p-12 text-center group transition-colors hover:border-orange-200">
              <div className="h-24 w-24 bg-neutral-50 rounded-full flex items-center justify-center mb-6 shadow-inner group-hover:bg-orange-50 transition-colors">
                <User className="h-12 w-12 text-neutral-300 group-hover:text-orange-400 transition-colors" />
              </div>
              <h3 className="text-2xl font-black text-neutral-900 uppercase tracking-tight">Sélectionnez un pompiste</h3>
              <p className="text-neutral-500 text-sm mt-3 max-w-xs mx-auto font-medium">
                Choisissez un membre de l'équipe dans la liste de gauche pour enregistrer son versement, même si son service est encore actif.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
