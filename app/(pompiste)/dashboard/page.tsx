import { getCurrentUser } from "@/app/actions/auth";
import { getActiveShift } from "@/app/actions/shift";
import ShiftDashboard from "@/components/pompiste/ShiftDashboard";
import { redirect } from "next/navigation";
import { Clock, ArrowRightLeft } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function PompisteDashboardPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "POMPISTE") {
    redirect("/login");
  }

  const activeShift = await getActiveShift(user.id);
  const stationId = user.stationId;

  if (!stationId) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border border-brand-orange/20 shadow-sm">
        <h1 className="text-xl font-bold text-brand-orange mb-2">Station non assignée</h1>
        <p className="text-brand-black/60">
          Votre compte n'est rattaché à aucune station. Veuillez contacter votre gérant.
        </p>
      </div>
    );
  }

  // 1. VERIFICATION PASSATION : S'il n'a pas de shift actif, on regarde si une passation attend à la station
  const { getPendingHandovers } = await import("@/app/actions/shift");
  const pendingHandovers = await getPendingHandovers(stationId);

  if (!activeShift && pendingHandovers.length > 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[70vh] space-y-8 text-center p-6 animate-in fade-in duration-500">
        <div className="relative">
          <div className="absolute inset-0 bg-orange-500 blur-3xl opacity-20 rounded-full animate-pulse"></div>
          <div className="relative bg-white p-8 rounded-[2.5rem] border-4 border-orange-100 shadow-2xl">
            <ArrowRightLeft className="h-16 w-16 text-orange-600 mx-auto" />
          </div>
        </div>

        <div className="max-w-sm">
          <h1 className="text-2xl font-black text-neutral-900 uppercase tracking-tighter leading-none mb-4">
            Service en Attente
          </h1>
          <p className="text-neutral-500 font-medium">
            Bonjour {user.name.split(' ')[0]}, un service vous a été assigné. Vous devez d'abord valider la passation des index pour commencer.
          </p>
        </div>

        <Link
          href="/handovers"
          className="w-full max-w-xs bg-orange-600 hover:bg-orange-700 text-white py-6 rounded-[2rem] font-black text-sm uppercase tracking-widest transition-all shadow-xl shadow-orange-200 active:scale-95 flex items-center justify-center gap-3"
        >
          Faire la Passation <ArrowRightLeft className="h-5 w-5" />
        </Link>
      </div>
    );
  }

  // 2. Si aucun shift actif et aucune passation en attente
  if (!activeShift) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-6 text-center p-6">
        <div className="bg-neutral-100 p-8 rounded-full">
          <Clock className="h-16 w-16 text-neutral-300" />
        </div>
        <div className="max-w-md">
          <h1 className="text-2xl font-black text-neutral-900 uppercase tracking-tighter">Aucun Service Assigné</h1>
          <p className="text-neutral-500 mt-2 font-medium">
            Bonjour {user.name.split(' ')[0]}, vous n'avez pas de service.
            Veuillez attendre que le gérant vous assigne une pompe.
          </p>
        </div>
      </div>
    );
  }

  // 3. Si shift actif, on affiche le tableau de bord normal
  return <ShiftDashboard shift={activeShift as any} user={user} />;
}
