import { getSessionUser } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getStationLogs } from "@/app/actions/gerant";
import LogsClient from "@/components/gerant/LogsClient";

export const dynamic = "force-dynamic";

export default async function StationLogsPage({
  searchParams
}: {
  searchParams: { all?: string; search?: string; type?: string }
}) {
  const user = await getSessionUser();

  if (!user || user.role !== 'GERANT' || !user.stationId) {
    redirect('/login');
  }

  const showAll = searchParams.all === 'true';
  const logs = await getStationLogs(
    user.stationId,
    showAll ? 100 : 20,
    searchParams.search,
    searchParams.type
  );

  return <LogsClient initialLogs={logs} showAll={showAll} />;
}
