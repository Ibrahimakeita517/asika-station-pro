import { getStationsPerformance } from "@/app/actions/pdg";
import StationsClient from "./StationsClient";

export const dynamic = "force-dynamic";

export default async function PdgStationsPage() {
  const stationsList = await getStationsPerformance();

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-brand-black tracking-tight">Mes Stations</h1>
          <p className="text-slate-500 mt-2 font-medium">Gérez et surveillez la performance de votre réseau.</p>
        </div>
      </div>

      <StationsClient stations={stationsList} />
    </div>
  );
}
