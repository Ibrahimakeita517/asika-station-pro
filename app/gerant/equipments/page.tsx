import { db } from "@/db";
import { pumps, tanks } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/app/actions/auth";
import { redirect } from "next/navigation";
import EquipmentsClient from "./EquipmentsClient";

export default async function EquipmentsPage() {
  const manager = await getCurrentUser();
  if (!manager || manager.role !== "GERANT" || !manager.companyId || !manager.stationId) redirect("/login");
  const stationId = manager.stationId;

  const stationPumps = await db.query.pumps.findMany({
    where: eq(pumps.stationId, stationId),
    with: {
      nozzles: true,
    },
  });

  const stationTanks = await db.query.tanks.findMany({
    where: eq(tanks.stationId, stationId),
  });

  return (
    <EquipmentsClient
      stationId={stationId}
      pumps={stationPumps}
      tanks={stationTanks}
    />
  );
}
