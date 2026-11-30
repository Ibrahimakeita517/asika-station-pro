import { getCurrentUser } from "@/app/actions/auth";
import { getPendingHandovers } from "@/app/actions/shift";
import HandoverList from "@/components/pompiste/HandoverList";
import { ArrowRightLeft } from "lucide-react";
import { redirect } from "next/navigation";

export default async function HandoversPage() {
  const user = await getCurrentUser();

  if (!user || user.role !== "POMPISTE") {
    redirect("/login");
  }

  if (!user.stationId) {
    return <div>Erreur : Station non trouvée.</div>;
  }

  const pendingHandovers = await getPendingHandovers(user.stationId, user.assignedPumpId);

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-2">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-brand-black tracking-tight text-center sm:text-left">Passations</h1>
          <p className="text-brand-black/50 font-medium mt-1 text-center sm:text-left">
            {user.assignedPumpId
              ? "Validez vos index pour commencer votre service."
              : "Consultez les passations en attente à votre station."}
          </p>
        </div>
        <div className="p-3 bg-brand-gray rounded-2xl border border-brand-black/10 flex items-center gap-3 self-center sm:self-auto shadow-sm">
          <div className="bg-brand-orange p-2 rounded-xl">
            <ArrowRightLeft className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-[10px] font-bold text-brand-orange uppercase tracking-widest leading-none">Votre Station</p>
            <p className="text-sm font-bold text-brand-black/70 mt-1">{user.station?.name || "N/A"}</p>
          </div>
        </div>
      </div>

      <div className="px-2">
        <HandoverList
          handovers={pendingHandovers as any}
          currentPompisteId={user.id}
          assignedPumpId={user.assignedPumpId}
        />
      </div>
    </div>
  );
}
