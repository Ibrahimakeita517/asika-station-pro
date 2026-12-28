"use server";

import { db } from "@/db";
import { incidents, pumps, nozzles } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireTenantStation } from "@/lib/tenant-security";
import { safeJSON } from "@/lib/utils";

export async function reportIncident(data: {
  reporterId: string;
  stationId: string;
  pumpId?: string;
  nozzleId?: string;
  type: string;
  description: string;
}) {
  try {
    const { user, stationId } = await requireTenantStation(
      ["PDG", "CONTROLEUR", "GERANT", "POMPISTE"],
      data.stationId,
      "Vous n'êtes pas autorisé à signaler cet incident.",
    );
    if (data.reporterId !== user.id) {
      return safeJSON({ success: false, error: "Vous n'êtes pas autorisé à signaler cet incident." });
    }
    if (data.pumpId) {
      const [pump] = await db.select({ id: pumps.id })
        .from(pumps)
        .where(and(eq(pumps.id, data.pumpId), eq(pumps.stationId, stationId)))
        .limit(1);
      if (!pump) return safeJSON({ success: false, error: "La pompe n'appartient pas à cette station." });
    }
    if (data.nozzleId) {
      const [nozzle] = await db.select({ id: nozzles.id })
        .from(nozzles)
        .innerJoin(pumps, eq(nozzles.pumpId, pumps.id))
        .where(and(eq(nozzles.id, data.nozzleId), eq(pumps.stationId, stationId)))
        .limit(1);
      if (!nozzle) return safeJSON({ success: false, error: "Le pistolet n'appartient pas à cette station." });
    }

    await db.insert(incidents).values({
      reporterId: user.id,
      stationId,
      pumpId: data.pumpId || null,
      nozzleId: data.nozzleId || null,
      type: data.type,
      description: data.description,
      status: "OPEN",
    });

    revalidatePath("/incidents");
    return safeJSON({ success: true });
  } catch (error) {
    console.error("Erreur signalement incident:", error);
    return safeJSON({ success: false, error: "Impossible d'envoyer le signalement." });
  }
}

export async function getStationIncidents(stationId: string) {
  await requireTenantStation(
    ["PDG", "CONTROLEUR", "GERANT", "POMPISTE"],
    stationId,
    "Vous n'êtes pas autorisé à consulter les incidents de cette station.",
  );

  const data = await db.query.incidents.findMany({
    where: (incidents, { eq }) => eq(incidents.stationId, stationId),
    with: {
      pump: true,
      nozzle: true,
    },
    orderBy: (incidents, { desc }) => [desc(incidents.createdAt)],
  });

  return safeJSON(data.map(i => ({
    ...i,
    createdAt: i.createdAt.toISOString()
  })));
}
