import { getStationDeliveries } from "@/app/actions/gerant";
import { getCurrentUser } from "@/app/actions/auth";
import { redirect } from "next/navigation";
import TanksHistoryClient from "@/components/gerant/TanksHistoryClient";

export default async function TankHistoryPage({
  searchParams
}: {
  searchParams: { search?: string }
}) {
  const user = await getCurrentUser();
  if (!user || user.role !== "GERANT" || !user.companyId || !user.stationId) redirect("/login");
  const stationId = user.stationId;

  const deliveriesData = await getStationDeliveries(stationId, searchParams.search);

  return <TanksHistoryClient deliveries={deliveriesData} />;
}
