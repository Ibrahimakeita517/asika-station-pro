import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { db } from "@/db";
import IncidentForm from "@/components/pompiste/IncidentForm";

export default async function NewIncidentPage() {
  const user = await getSessionUser();

  if (!user || user.role !== "POMPISTE") {
    redirect("/login");
  }

  if (!user.stationId) {
    return (
      <div className="p-8 text-center">
        <h1 className="text-2xl font-bold text-red-600">Erreur</h1>
        <p>Vous n'êtes affecté à aucune station.</p>
      </div>
    );
  }

  const stationId = user.stationId;
  const pumps = await db.query.pumps.findMany({
    where: (pumps, { eq }) => eq(pumps.stationId, stationId),
    with: {
      nozzles: true,
    },
  });

  return (
    <div className="min-h-screen bg-neutral-50 pb-20">
      <div className="bg-[#171717] text-white pt-12 pb-24 px-6 rounded-b-[3rem]">
        <h1 className="text-3xl font-black uppercase tracking-tighter">
          Signaler un <span className="text-orange-500">Incident</span>
        </h1>
        <p className="text-neutral-400 font-bold text-sm uppercase tracking-widest mt-2">
          Aidez-nous à maintenir la station en parfait état
        </p>
      </div>

      <div className="-mt-12 px-4">
        <IncidentForm
          pompisteId={user.id}
          stationId={stationId}
          pumps={pumps}
        />
      </div>
    </div>
  );
}
