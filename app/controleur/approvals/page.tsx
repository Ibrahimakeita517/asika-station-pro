import { getPendingApprovalRequests, decideApprovalRequest } from "@/app/actions/audit";
import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  ShieldCheck,
  CheckCircle2,
  Clock,
  User,
  Droplets,
  AlertTriangle,
  ArrowRight,
  XCircle,
  ThumbsUp,
  ThumbsDown,
  Info
} from "lucide-react";
import { cn } from "@/lib/utils";
import { revalidatePath } from "next/cache";
import { CurrencyAmount } from "@/components/currency/TenantCurrencyProvider";

export default async function ControllerApprovalsPage({
  searchParams,
}: {
  searchParams: Promise<{ stationId?: string }>;
}) {
  const user = await getSessionUser();
  if (!user || (user.role !== 'CONTROLEUR' && user.role !== 'ADMIN' && user.role !== 'PDG')) {
    redirect("/login");
  }

  const { stationId } = await searchParams;
  const pendingRequests = await getPendingApprovalRequests(stationId);

  async function handleDecision(formData: FormData) {
    "use server";
    const id = formData.get("requestId") as string;
    const status = formData.get("status") as "APPROVED" | "REJECTED";
    const note = formData.get("note") as string;

    await decideApprovalRequest(id, status, note);
    revalidatePath("/controleur/approvals");
  }

  return (
    <div className="space-y-8 pb-20">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-blue-600" />
            Centre d'Approbation
          </h1>
          <p className="text-slate-500 text-sm font-medium">Validation des corrections de stock et opérations sensibles</p>
        </div>
      </div>

      {pendingRequests.length === 0 ? (
        <div className="bg-white rounded-[2.5rem] border-2 border-dashed border-slate-200 p-20 text-center flex flex-col items-center justify-center">
          <div className="bg-slate-50 p-6 rounded-full mb-4">
            <CheckCircle2 className="h-12 w-12 text-slate-200" />
          </div>
          <h3 className="text-xl font-bold text-slate-400">Aucune demande en attente</h3>
          <p className="text-slate-400 text-sm mt-2 max-w-xs mx-auto">Toutes les opérations sensibles ont été traitées pour le moment.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {pendingRequests.map((req: any) => (
            <div key={req.id} className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden group hover:shadow-md transition-all">
              <div className="p-8">
                <div className="flex flex-col lg:flex-row justify-between gap-8">
                  {/* Info Section */}
                  <div className="flex-1 space-y-6">
                    <div className="flex items-center gap-4">
                      <div className={cn(
                        "h-14 w-14 rounded-2xl flex items-center justify-center shadow-sm",
                        req.type === 'TANK_DIP' ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600'
                      )}>
                        {req.type === 'TANK_DIP' ? <Droplets className="h-7 w-7" /> : <Info className="h-7 w-7" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-black uppercase tracking-[0.2em] px-2 py-0.5 bg-slate-100 text-slate-500 rounded-md">
                            {req.type}
                          </span>
                          <span className="text-[10px] font-black uppercase tracking-[0.2em] px-2 py-0.5 bg-blue-100 text-blue-600 rounded-md">
                            {req.station?.name}
                          </span>
                        </div>
                        <h2 className="text-xl font-black text-slate-900 mt-1 uppercase tracking-tighter">{req.title}</h2>
                      </div>
                    </div>

                    <div className="bg-slate-50 rounded-2xl p-5 border border-slate-100">
                      <p className="text-sm font-medium text-slate-600 leading-relaxed italic">
                        "{req.description}"
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-6">
                      <div className="flex items-center gap-2 text-slate-500">
                        <User className="h-4 w-4" />
                        <span className="text-xs font-bold uppercase tracking-widest">{req.requester?.name}</span>
                      </div>
                      <div className="flex items-center gap-2 text-slate-500">
                        <Clock className="h-4 w-4" />
                        <span className="text-xs font-bold uppercase tracking-widest">
                          {new Date(req.createdAt).toLocaleDateString('fr-FR')} à {new Date(req.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Action Section */}
                  <div className="lg:w-80 flex flex-col justify-center border-l border-slate-100 lg:pl-8 space-y-4">
                    <div className="text-center mb-4">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">
                         {req.type === 'TANK_DIP' ? 'Volume Proposé' : 'Nouveau Tarif'}
                       </p>
                       <p className="text-4xl font-black text-slate-900 tracking-tighter">
                         {req.type === 'TANK_DIP' ? (
                           <>{Number(req.amount).toLocaleString()} <span className="text-sm font-bold text-slate-400 ml-1 uppercase">L</span></>
                         ) : <CurrencyAmount amount={req.amount} />}
                       </p>
                    </div>

                    <form action={handleDecision} className="space-y-3">
                      <input type="hidden" name="requestId" value={req.id} />
                      <input type="text" name="note" placeholder="Note facultative..." className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500/20" />

                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="submit"
                          name="status"
                          value="APPROVED"
                          className="flex items-center justify-center gap-2 py-4 bg-green-600 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-green-200 hover:bg-green-700 transition-all active:scale-95"
                        >
                          <ThumbsUp className="h-4 w-4" /> Approuver
                        </button>
                        <button
                          type="submit"
                          name="status"
                          value="REJECTED"
                          className="flex items-center justify-center gap-2 py-4 bg-white text-rose-600 border border-rose-200 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-rose-50 transition-all active:scale-95"
                        >
                          <ThumbsDown className="h-4 w-4" /> Rejeter
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Info Card */}
      <div className="bg-slate-900 rounded-[2.5rem] p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10 flex items-center justify-between">
          <div className="max-w-md space-y-3">
            <h3 className="font-black text-lg uppercase tracking-tighter">Sécurité des Stocks</h3>
            <p className="text-white/50 text-xs font-medium leading-relaxed">
              Toute correction manuelle du stock physique impacte directement les métriques de coulage et de performance. Votre validation confirme que l'écart a été dûment vérifié sur le terrain.
            </p>
            <div className="flex items-center gap-2 text-blue-400">
               <AlertTriangle className="h-4 w-4" />
               <span className="text-[10px] font-black uppercase tracking-widest">Audit numérique activé</span>
            </div>
          </div>
          <div className="hidden lg:block">
             <div className="h-24 w-24 rounded-full border-8 border-slate-800 flex items-center justify-center bg-slate-900 shadow-inner">
                <ShieldCheck className="h-10 w-10 text-blue-500" />
             </div>
          </div>
        </div>
        <div className="absolute top-0 right-0 h-full w-1/3 bg-gradient-to-l from-blue-600/10 to-transparent"></div>
      </div>
    </div>
  );
}
