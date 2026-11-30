import { db } from "@/db";
import { tanks, deliveries, users, suppliers } from "@/db/schema";
import { eq, desc } from "drizzle-orm";
import { cookies } from "next/headers";
import TanksClient from "@/components/gerant/TanksClient";

export default async function TanksManagementPage() {
  const cookieStore = await cookies();
  const userId = cookieStore.get("user_id")?.value;

  if (!userId) return null;

  const user = await db.query.users.findFirst({
    where: (users, { eq }) => eq(users.id, userId),
  });

  const stationId = user?.stationId;

  if (!stationId) return <div className="p-8 text-slate-500 italic">Station non trouvée.</div>;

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
      userId={userId}
      allSuppliers={allSuppliers}
    />
  );
}
