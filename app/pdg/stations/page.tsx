import { getStationsPerformance } from "@/app/actions/pdg";
import StationsClient from "./StationsClient";

export const dynamic = "force-dynamic";

export default async function PdgStationsPage() {
  const response = await getStationsPerformance();

  if (!response.success) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-xl font-bold text-red-600">Erreur</h2>
        <p className="text-slate-500">{response.error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-brand-black tracking-tight">Mes Stations</h1>
          <p className="text-slate-500 mt-2 font-medium">Gérez et surveillez la performance de votre réseau.</p>
        </div>
      </div>

      <StationsClient stations={response.data} />
    </div>
  );
}
