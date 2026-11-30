import { db } from "@/db";
import { pumps, tanks, users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import EquipmentsClient from "./EquipmentsClient";

export default async function EquipmentsPage() {
  const cookieStore = await cookies();
  const userId = cookieStore.get("user_id")?.value;

  const manager = await db.query.users.findFirst({
    where: eq(users.id, userId || ""),
  });

  const stationId = manager?.stationId;

  if (!stationId) {
    return <div className="p-8 text-center text-slate-500 italic">Station non assignée.</div>;
  }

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
