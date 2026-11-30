"use server";

import { db } from "@/db";
import { shifts, meterReadings, nozzles, pumps, users, handovers, fuelPrices, anomalies } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { calculateVente } from "@/lib/calculations";

/**
 * Récupère les prix actuels pour une station
 */
export async function getCurrentStationPrices(stationId: string) {
  const result = await db.query.fuelPrices.findMany({
    where: eq(fuelPrices.stationId, stationId),
    orderBy: [desc(fuelPrices.activeFrom)],
  });

  // Retourne un objet mappé par type de carburant pour un accès facile
  const prices: Record<string, string> = {};
  result.forEach((p) => {
    if (!prices[p.fuelType]) {
      prices[p.fuelType] = p.price;
    }
  });
  return prices;
}

/**
 * Récupère les pompes et pistolets disponibles pour une station
 */
export async function getAvailablePumps(stationId: string) {
  const result = await db.query.pumps.findMany({
    where: eq(pumps.stationId, stationId),
    with: {
      nozzles: true,
    },
  });
  return result;
}

/**
 * Démarre un nouveau service pour un pompiste
 */
export async function startShift(data: {
  pompisteId: string;
  stationId: string;
  selections: { nozzleId: string; startIndex: string; fuelPrice: string }[];
}) {
  try {
    // 1. Créer le shift
    const [newShift] = await db.insert(shifts).values({
      pompisteId: data.pompisteId,
      stationId: data.stationId,
      status: "OPEN",
    }).returning();

    // 2. Créer les relevés de départ pour chaque pistolet sélectionné
    for (const selection of data.selections) {
      // Sécurité : Si startIndex n'est pas fourni, on prend le dernier index connu du pistolet
      let startIndex = selection.startIndex;

      if (!startIndex) {
        const nozzle = await db.query.nozzles.findFirst({
          where: eq(nozzles.id, selection.nozzleId)
        });
        startIndex = nozzle?.lastIndex || "0";
      }

      await db.insert(meterReadings).values({
        shiftId: newShift.id,
        nozzleId: selection.nozzleId,
        startIndex: startIndex,
        fuelPrice: selection.fuelPrice,
      });

      // Mettre à jour le dernier index connu du pistolet
      await db.update(nozzles)
        .set({ lastIndex: startIndex })
        .where(eq(nozzles.id, selection.nozzleId));
    }

    revalidatePath("/dashboard");
    return { success: true, shiftId: newShift.id };
  } catch (error) {
    console.error("Erreur lors du démarrage du service:", error);
    return { success: false, error: "Impossible de démarrer le service." };
  }
}

/**
 * Récupère le service actif d'un pompiste
 */
export async function getActiveShift(pompisteId: string) {
  return await db.query.shifts.findFirst({
    where: and(
      eq(shifts.pompisteId, pompisteId),
      eq(shifts.status, "OPEN")
    ),
    with: {
      meterReadings: {
        with: {
          nozzle: true
        }
      }
    }
  });
}

/**
 * Clôture le service et calcule les ventes finales
 */
export async function closeShift(shiftId: string, readings: { nozzleId: string; endIndex: string }[], isHandover = false) {
  try {
    let totalShiftAmount = 0;

    for (const reading of readings) {
      // 1. Récupérer le relevé de départ
      const startReading = await db.query.meterReadings.findFirst({
        where: and(
          eq(meterReadings.shiftId, shiftId),
          eq(meterReadings.nozzleId, reading.nozzleId)
        )
      });

      if (!startReading) continue;

      // 2. Calculer les ventes
      const { liters, amount } = calculateVente(startReading.startIndex, reading.endIndex, startReading.fuelPrice);

      totalShiftAmount += amount;

      // 3. Mettre à jour le relevé avec l'index de fin et les résultats
      await db.update(meterReadings)
        .set({
          endIndex: reading.endIndex,
          litersSold: liters.toString(),
          amount: amount.toString(),
          isHandover: isHandover, // Marqué comme passation si c'est le cas
        })
        .where(eq(meterReadings.id, startReading.id));

      // 4. Mettre à jour le dernier index du pistolet pour la station (La source de vérité)
      await db.update(nozzles)
        .set({ lastIndex: reading.endIndex })
        .where(eq(nozzles.id, reading.nozzleId));
    }

    // 5. Fermer le shift
    await db.update(shifts)
      .set({
        status: "CLOSED",
        endTime: new Date(),
        totalAmountCalculated: totalShiftAmount.toString()
      })
      .where(eq(shifts.id, shiftId));

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Erreur lors de la clôture:", error);
    return { success: false, error: "Erreur lors de la clôture du service." };
  }
}

/**
 * Met à jour les relevés sans clôturer le shift (relevé intermédiaire)
 */
export async function updateReadings(shiftId: string, readings: { nozzleId: string; endIndex: string }[]) {
  try {
    let totalShiftAmount = 0;

    for (const reading of readings) {
      const startReading = await db.query.meterReadings.findFirst({
        where: and(
          eq(meterReadings.shiftId, shiftId),
          eq(meterReadings.nozzleId, reading.nozzleId)
        )
      });

      if (!startReading) continue;

      const { liters, amount } = calculateVente(startReading.startIndex, reading.endIndex, startReading.fuelPrice);
      totalShiftAmount += amount;

      await db.update(meterReadings)
        .set({
          endIndex: reading.endIndex,
          litersSold: liters.toString(),
          amount: amount.toString(),
        })
        .where(eq(meterReadings.id, startReading.id));
    }

    // On met à jour le montant total calculé du shift en cours
    await db.update(shifts)
      .set({
        totalAmountCalculated: totalShiftAmount.toString()
      })
      .where(eq(shifts.id, shiftId));

    revalidatePath("/dashboard");
    return { success: true };
  } catch (error) {
    return { success: false, error: "Erreur lors de la mise à jour des relevés." };
  }
}

import { sendPushNotification } from "@/lib/push/notifications";

/**
 * Initie une passation (Pompiste sortant)
 */
export async function initiateHandover(shiftId: string, readings: { nozzleId: string; endIndex: string }[], notes?: string) {
  try {
    const shift = await db.query.shifts.findFirst({
      where: eq(shifts.id, shiftId),
      with: { pompiste: true }
    });

    if (!shift) return { success: false, error: "Shift non trouvé" };

    // 1. On effectue d'abord une clôture technique du shift sortant avec le flag handover
    const closeResult = await closeShift(shiftId, readings, true);
    if (!closeResult.success) return closeResult;

    // 2. On crée l'entrée de passation en attente
    await db.insert(handovers).values({
      outgoingShiftId: shiftId,
      status: "PENDING",
      notes: notes,
    });

    // 3. Notifier les gérants de la station (Optionnel, mais utile)
    const stationManagers = await db.query.users.findMany({
      where: and(
        eq(users.stationId, shift.stationId),
        eq(users.role, "GERANT")
      )
    });

    for (const manager of stationManagers) {
      await sendPushNotification(manager.id, {
        title: "Passation Initiée",
        body: `Le pompiste ${shift.pompiste.name} a clôturé sa pompe. Index transmis.`,
        url: "/gerant/dashboard"
      });
    }

    revalidatePath("/handovers");
    revalidatePath("/gerant/dashboard");
    return { success: true };
  } catch (error) {
    return { success: false, error: "Erreur lors de l'initiation de la passation." };
  }
}

/**
 * Accepte une passation et démarre le nouveau service (Pompiste entrant)
 * Ajout d'une vérification des index pour la validation croisée
 */
export async function acceptHandover(
  handoverId: string,
  incomingPompisteId: string,
  verifications: { nozzleId: string, observedIndex: string }[]
) {
  try {
    const handover = await db.query.handovers.findFirst({
      where: eq(handovers.id, handoverId),
      with: {
        outgoingShift: {
          with: {
            pompiste: true,
            meterReadings: {
              with: {
                nozzle: true
              }
            },
            station: true
          }
        }
      }
    });

    if (!handover || handover.status !== "PENDING") {
      return { success: false, error: "Passation introuvable ou déjà complétée." };
    }

    const outgoingShift = (handover as any).outgoingShift;
    const selectedNozzleIds = verifications.map(v => v.nozzleId);
    let anomalyDetected = false;

    // 1. Vérification des écarts (Validation Croisée)
    for (const verification of verifications) {
      const reading = outgoingShift.meterReadings.find((mr: any) => mr.nozzleId === verification.nozzleId);
      if (reading && reading.endIndex !== verification.observedIndex) {
        anomalyDetected = true;
        // CRÉATION D'UNE ANOMALIE POUR LE GÉRANT
        await db.insert(anomalies).values({
          companyId: outgoingShift.station.companyId,
          stationId: outgoingShift.stationId,
          category: "PASSATION",
          type: "ECART_INDEX",
          severity: "HIGH",
          description: `Écart d'index : Sortant (${outgoingShift.pompiste.name}) = ${reading.endIndex}, Entrant = ${verification.observedIndex} (Buse ${reading.nozzle.fuelType}).`,
          detectedById: incomingPompisteId,
          relatedUserId: outgoingShift.pompisteId,
          relatedObjectId: reading.id,
          status: "NEW"
        });
      }
    }

    if (anomalyDetected) {
      // Notifier le gérant de l'anomalie
      const managers = await db.query.users.findMany({
        where: and(eq(users.stationId, outgoingShift.stationId), eq(users.role, "GERANT"))
      });
      for (const m of managers) {
        await sendPushNotification(m.id, {
          title: "ALERTE : Écart d'Index",
          body: "Une anomalie de passation a été détectée. Veuillez vérifier les index.",
          url: "/gerant/anomalies"
        });
      }
    }

    // 2. Préparer les sélections (Héritage forcé de l'index de fin du sortant)
    const selections = outgoingShift.meterReadings
      .filter((mr: any) => selectedNozzleIds.includes(mr.nozzleId))
      .map((mr: any) => ({
        nozzleId: mr.nozzleId,
        startIndex: mr.endIndex, // HÉRITAGE STRICT
        fuelPrice: mr.fuelPrice
      }));

    if (selections.length === 0) {
        return { success: false, error: "Veuillez sélectionner au moins un pistolet à reprendre." };
    }

    // 3. Démarrer le nouveau shift
    const newShift = await startShift({
      pompisteId: incomingPompisteId,
      stationId: outgoingShift.stationId,
      selections
    });

    if (!newShift.success) return newShift;

    // 4. Marquer la passation comme complétée
    await db.update(handovers)
      .set({
        incomingShiftId: newShift.shiftId,
        status: "COMPLETED"
      })
      .where(eq(handovers.id, handoverId));

    revalidatePath("/dashboard");
    revalidatePath("/gerant/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Erreur acceptHandover:", error);
    return { success: false, error: "Erreur lors de la reprise de service." };
  }
}

/**
 * Récupère l'historique des services d'un pompiste
 */
export async function getShiftHistory(pompisteId: string) {
  return await db.query.shifts.findMany({
    where: eq(shifts.pompisteId, pompisteId),
    with: {
      meterReadings: {
        with: {
          nozzle: true
        }
      }
    },
    orderBy: [desc(shifts.startTime)],
    limit: 50
  });
}

/**
 * Récupère les passations en attente pour une station, avec filtrage par pompe assignée
 */
export async function getPendingHandovers(stationId: string, assignedPumpId?: string | null) {
  const results = await db.query.handovers.findMany({
    where: eq(handovers.status, "PENDING"),
    with: {
      outgoingShift: {
        with: {
          pompiste: true,
          meterReadings: {
            with: {
              nozzle: {
                with: {
                  pump: true
                }
              }
            }
          }
        }
      }
    },
    orderBy: [desc(handovers.createdAt)]
  });

  // Filtrage manuel par station (via le shift sortant)
  let stationHandovers = results.filter(h => h.outgoingShift.stationId === stationId);

  // Si le pompiste est affecté à une pompe spécifique, il ne voit que celle-là
  if (assignedPumpId) {
    stationHandovers = stationHandovers.filter(h =>
      h.outgoingShift.meterReadings.some(mr => (mr.nozzle as any).pumpId === assignedPumpId)
    );
  }

  return stationHandovers;
}
