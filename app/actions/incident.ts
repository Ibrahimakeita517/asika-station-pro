"use server";

import { db } from "@/db";
import { incidents } from "@/db/schema";
import { revalidatePath } from "next/cache";

export async function reportIncident(data: {
  reporterId: string;
  stationId: string;
  pumpId?: string;
  nozzleId?: string;
  type: string;
  description: string;
}) {
  try {
    await db.insert(incidents).values({
      reporterId: data.reporterId,
      stationId: data.stationId,
      pumpId: data.pumpId || null,
      nozzleId: data.nozzleId || null,
      type: data.type,
      description: data.description,
      status: "OPEN",
    });

    revalidatePath("/incidents");
    return { success: true };
  } catch (error) {
    console.error("Erreur signalement incident:", error);
    return { success: false, error: "Impossible d'envoyer le signalement." };
  }
}

export async function getStationIncidents(stationId: string) {
  return await db.query.incidents.findMany({
    where: (incidents, { eq }) => eq(incidents.stationId, stationId),
    with: {
      pump: true,
      nozzle: true,
    },
    orderBy: (incidents, { desc }) => [desc(incidents.createdAt)],
  });
}
