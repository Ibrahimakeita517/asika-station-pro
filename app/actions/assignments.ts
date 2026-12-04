"use server";

import { db } from "@/db";
import { pumps, nozzles, shifts, meterReadings, handovers, users } from "@/db/schema";
import { eq, and, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireTenantStation } from "@/lib/tenant-security";

export async function getStationEquipments(stationId: string) {
  try {
    await requireTenantStation(
      ["GERANT"],
      stationId,
      "Vous n'êtes pas autorisé à consulter cette station.",
    );

    const stationPumps = await db.query.pumps.findMany({
      where: eq(pumps.stationId, stationId),
      with: {
        nozzles: true
      }
    });
    return { success: true, data: stationPumps };
  } catch (error) {
    console.error("Error fetching equipments:", error);
    return { success: false, error: "Erreur lors de la récupération des équipements" };
  }
}

export async function openShift(formData: FormData) {
  const pompisteId = formData.get("pompisteId") as string;
  const stationId = formData.get("stationId") as string;
  const nozzleIds = formData.getAll("nozzleIds") as string[];

  if (!pompisteId || !stationId || nozzleIds.length === 0) {
    return { success: false, error: "Données manquantes" };
  }

  try {
    const { user: manager, companyId } = await requireTenantStation(
      ["GERANT"],
      stationId,
      "Vous n'êtes pas autorisé à ouvrir un service dans cette station.",
    );
    const [pompiste] = await db.select({ id: users.id })
      .from(users)
      .where(and(
        eq(users.id, pompisteId),
        eq(users.companyId, companyId),
        eq(users.stationId, stationId),
        eq(users.role, "POMPISTE"),
      ))
      .limit(1);
    const authorizedNozzles = await db.select({ id: nozzles.id })
      .from(nozzles)
      .innerJoin(pumps, eq(nozzles.pumpId, pumps.id))
      .where(and(
        inArray(nozzles.id, nozzleIds),
        eq(pumps.stationId, stationId),
      ));
    if (!pompiste || authorizedNozzles.length !== new Set(nozzleIds).size) {
      return { success: false, error: "Le pompiste ou les équipements n'appartiennent pas à votre station." };
    }

    // 1. Créer le shift
    const [newShift] = await db.insert(shifts).values({
      pompisteId,
      stationId,
      status: "OPEN",
    }).returning();

    // 2. Créer les relevés d'index initiaux (meter_readings) pour chaque pistolet
    for (const nozzleId of nozzleIds) {
      const nozzle = await db.query.nozzles.findFirst({
        where: eq(nozzles.id, nozzleId),
      });

      if (nozzle) {
        // Vérifier s'il y a une passation en attente pour cette buse
        const pendingHandoverReading = await db.query.meterReadings.findFirst({
          where: and(
            eq(meterReadings.nozzleId, nozzleId),
            eq(meterReadings.isHandover, true)
          ),
          with: {
            shift: true
          }
        });

        // Utiliser l'index de fin de passation si dispo, sinon le lastIndex de la buse
        const startIndex = (pendingHandoverReading?.endIndex) || nozzle.lastIndex;

        // Récupérer le prix actuel (simplifié)
        const currentPrice = nozzle.fuelType === "ESSENCE" ? "800" : "750";

        await db.insert(meterReadings).values({
          shiftId: newShift.id,
          nozzleId: nozzle.id,
          startIndex: startIndex,
          fuelPrice: currentPrice,
        });

        // Si on a utilisé une passation, on clôture le shift sortant et la passation
        if (pendingHandoverReading && pendingHandoverReading.shift.status === 'OPEN') {
           // On ferme le shift sortant
           await db.update(shifts)
             .set({ status: 'CLOSED', endTime: new Date() })
             .where(eq(shifts.id, pendingHandoverReading.shiftId));

           // On marque la passation comme complétée
           await db.update(handovers)
             .set({ status: 'COMPLETED' })
             .where(eq(handovers.outgoingShiftId, pendingHandoverReading.shiftId));
        }
      }
    }

    revalidatePath("/gerant/assignments");
    revalidatePath("/gerant/services");
    return { success: true, data: newShift };
  } catch (error) {
    console.error("Error opening shift:", error);
    return { success: false, error: "Erreur lors de l'ouverture du service" };
  }
}
