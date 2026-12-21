import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getAssignmentDashboardData } from "@/app/actions/assignments";
import AssignmentsClient from "./AssignmentsClient";

export default async function AssignmentsPage() {
  const user = await getSessionUser();

  if (!user || user.role !== 'GERANT') {
    redirect('/login');
  }

  const stationId = user.stationId;
  if (!stationId) return <div>Station non trouvée</div>;

  const result = await getAssignmentDashboardData(stationId);

  if (!result.success || !result.data) {
    return (
      <div className="p-8 text-center bg-white rounded-3xl border border-red-100 shadow-sm">
        <h1 className="text-xl font-bold text-red-600 mb-2">Erreur</h1>
        <p className="text-slate-500">{result.error || "Impossible de charger les données d'affectation."}</p>
      </div>
    );
  }

  return (
    <AssignmentsClient
      stationPumps={result.data.stationPumps as any}
      activeShifts={result.data.activeShifts as any}
      availablePompistes={result.data.availablePompistes as any}
      pendingHandovers={result.data.pendingHandovers as any}
      stationId={stationId}
    />
  );
}
