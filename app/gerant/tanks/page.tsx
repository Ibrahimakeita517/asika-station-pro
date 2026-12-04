import { db } from "@/db";
import { tanks, deliveries, suppliers } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { getCurrentUser } from "@/app/actions/auth";
import { redirect } from "next/navigation";
import TanksClient from "@/components/gerant/TanksClient";

export default async function TanksManagementPage() {
  const user = await getCurrentUser();
  if (!user || user.role !== "GERANT" || !user.companyId || !user.stationId) redirect("/login");
  const stationId = user.stationId;

  const stationTanks = await db.query.tanks.findMany({
    where: eq(tanks.stationId, stationId),
  });

  const allSuppliers = await db.query.suppliers.findMany({
    where: eq(suppliers.companyId, user.companyId || ""),
  });

  const recentDeliveries = await db.query.deliveries.findMany({
    where: eq(deliveries.stationId, stationId),
    orderBy: [desc(deliveries.receivedAt)],
    with: {
      supplier: true,
      tank: true,
      receivedBy: true
    },
    limit: 5
  });

  return (
    <TanksClient
      stationTanks={stationTanks}
      recentDeliveries={recentDeliveries}
      stationId={stationId}
      userId={user.id}
      allSuppliers={allSuppliers}
    />
  );
}
