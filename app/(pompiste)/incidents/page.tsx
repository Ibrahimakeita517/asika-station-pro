import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getStationIncidents } from "@/app/actions/incident";
import IncidentList from "@/components/pompiste/IncidentList";
import Link from "next/link";
import { Plus, AlertTriangle } from "lucide-react";

export default async function IncidentsPage() {
  const user = await getSessionUser();

  if (!user || user.role !== "POMPISTE") {
    redirect("/login");
  }

  if (!user.stationId) {
    redirect("/dashboard");
  }

  const incidents = await getStationIncidents(user.stationId);

  return (
    <div className="min-h-screen bg-neutral-50 pb-20">
      <div className="bg-[#171717] text-white pt-12 pb-24 px-6 rounded-b-[3rem]">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black uppercase tracking-tighter">
              Mes <span className="text-orange-500">Signalements</span>
            </h1>
            <p className="text-neutral-400 font-bold text-sm uppercase tracking-widest mt-2">
              Suivi des incidents de la station
            </p>
          </div>
          <Link
            href="/incidents/new"
            className="h-14 w-14 bg-orange-600 rounded-2xl flex items-center justify-center shadow-xl shadow-orange-900/20 active:scale-95 transition-transform"
          >
            <Plus className="h-7 w-7 text-white" />
          </Link>
        </div>
      </div>

      <div className="-mt-12 px-4 space-y-6">
        <div className="bg-orange-50 border border-orange-100 rounded-3xl p-6 flex items-start gap-4">
          <div className="h-10 w-10 bg-orange-500 rounded-xl flex items-center justify-center shrink-0">
            <AlertTriangle className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-orange-900 font-black uppercase text-xs tracking-tight">Information</p>
            <p className="text-orange-700 text-[11px] font-bold leading-relaxed mt-1">
              Tous vos signalements sont transmis en temps réel au gérant pour une intervention rapide.
            </p>
          </div>
        </div>

        <IncidentList incidents={incidents} />
      </div>
    </div>
  );
}
