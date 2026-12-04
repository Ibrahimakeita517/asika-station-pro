import { redirect } from "next/navigation";
import { getControllerStationsSummary } from "@/app/actions/stations";
import ControllerStationsManager from "@/components/controleur/ControllerStationsManager";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ControllerStationsPage() {
  const user = await getSessionUser();
  if (!user || user.role !== "CONTROLEUR") redirect("/login");

  const result = await getControllerStationsSummary();
  if (!result.success) {
    return <p className="rounded-2xl bg-rose-50 p-5 font-bold text-rose-700">{result.error}</p>;
  }

  return (
    <ControllerStationsManager
      plan={result.plan}
      stations={result.stations}
    />
  );
}
