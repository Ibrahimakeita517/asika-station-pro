"use server";

import { db } from "@/db";
import { shifts, meterReadings, nozzles, pumps, users, handovers, fuelPrices, anomalies, stations, pompisteDebts } from "@/db/schema";
import { eq, and, desc, inArray, ne, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { calculateVente } from "@/lib/calculations";
import { requireTenantStation, type TenantStationContext } from "@/lib/tenant-security";
import { safeJSON } from "@/lib/utils";

type PompisteSessionUser = TenantStationContext["user"];

async function requirePompiste(): Promise<PompisteSessionUser> {
  return (await requireTenantStation(
    ["POMPISTE"],
    undefined,
    "Accès réservé au pompiste de l'entreprise.",
  )).user;
}

async function assertPompisteStation(stationId: string) {
  const user = await requirePompiste();
  if (stationId !== user.stationId) {
    return safeJSON({ success: false, error: "Cette station n'appartient pas à votre compte." });
  }
  return user;
}

async function stationOwnsNozzles(stationId: string, nozzleIds: string[]) {
  const uniqueNozzleIds = new Set(nozzleIds);
  if (uniqueNozzleIds.size !== nozzleIds.length) return false;
  if (uniqueNozzleIds.size === 0) return true;

  const authorizedNozzles = await db.select({ id: nozzles.id })
    .from(nozzles)
    .innerJoin(pumps, eq(nozzles.pumpId, pumps.id))
    .where(and(
      inArray(nozzles.id, [...uniqueNozzleIds]),
      eq(pumps.stationId, stationId),
    ));

  return authorizedNozzles.length === uniqueNozzleIds.size;
}

/**
 * Récupère les prix actuels pour une station
 */
export async function getCurrentStationPrices(stationId: string) {
  await assertPompisteStation(stationId);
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
  return safeJSON(prices);
}

/**
 * Récupère les pompes et pistolets disponibles pour une station
 */
export async function getAvailablePumps(stationId: string) {
  await assertPompisteStation(stationId);
  const result = await db.query.pumps.findMany({
    where: eq(pumps.stationId, stationId),
    with: {
      nozzles: true,
    },
  });
  return safeJSON(result);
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
    const user = await assertPompisteStation(data.stationId);
    if (data.pompisteId !== user.id || data.selections.length === 0) {
      return safeJSON({ success: false, error: "Les informations du service sont invalides." });
    }

    const selectedNozzleIds = data.selections.map((selection) => selection.nozzleId);
    const authorizedNozzles = await db.select({ id: nozzles.id })
      .from(nozzles)
      .innerJoin(pumps, eq(nozzles.pumpId, pumps.id))
      .where(and(
        inArray(nozzles.id, selectedNozzleIds),
        eq(pumps.stationId, user.stationId),
      ));
    if (authorizedNozzles.length !== selectedNozzleIds.length) {
      return safeJSON({ success: false, error: "Un ou plusieurs pistolets ne sont pas dans votre station." });
    }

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
    return safeJSON({ success: true, shiftId: newShift.id });
  } catch (error) {
    console.error("Erreur lors du démarrage du service:", error);
    return safeJSON({ success: false, error: "Impossible de démarrer le service." });
  }
}

/**
 * Récupère le service actif d'un pompiste
 */
export async function getActiveShift(pompisteId: string) {
  const user = await requirePompiste();
  if (pompisteId !== user.id) return null;
  const activeShift = await db.query.shifts.findFirst({
    where: and(
      eq(shifts.pompisteId, user.id),
      eq(shifts.stationId, user.stationId),
      eq(shifts.status, "OPEN")
    ),
    with: {
      meterReadings: {
        with: {
          nozzle: {
            with: {
              pump: true,
            },
          },
        }
      }
    }
  });
  if (!activeShift) return safeJSON(null);
  return safeJSON({
    ...activeShift,
    startTime: activeShift.startTime.toISOString(),
    endTime: activeShift.endTime?.toISOString() || null,
    meterReadings: activeShift.meterReadings
      .filter((reading) => reading.nozzle.pump.stationId === user.stationId)
      .map((reading) => ({
        ...reading,
        createdAt: reading.createdAt.toISOString(),
      })),
  });
}

/**
 * Clôture le service et calcule les ventes finales
 */
export async function closeShift(shiftId: string, readings: { nozzleId: string; endIndex: string }[], isHandover = false) {
  try {
    const user = await requirePompiste();
    const shift = await db.query.shifts.findFirst({
      where: and(
        eq(shifts.id, shiftId),
        eq(shifts.pompisteId, user.id),
        eq(shifts.stationId, user.stationId),
      ),
    });
    if (!shift) return safeJSON({ success: false, error: "Service introuvable pour votre compte." });
    if (!await stationOwnsNozzles(user.stationId, readings.map((reading) => reading.nozzleId))) {
      return safeJSON({ success: false, error: "Un ou plusieurs pistolets ne sont pas dans votre station." });
    }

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
        .where(and(
          eq(meterReadings.id, startReading.id),
          eq(meterReadings.shiftId, shiftId),
          eq(meterReadings.nozzleId, reading.nozzleId),
        ));

      // 4. Mettre à jour le dernier index du pistolet pour la station (La source de vérité)
      await db.update(nozzles)
        .set({ lastIndex: reading.endIndex })
        .where(and(
          eq(nozzles.id, reading.nozzleId),
          inArray(nozzles.pumpId, db.select({ id: pumps.id })
            .from(pumps)
            .where(eq(pumps.stationId, user.stationId))),
        ));
    }

    // 5. Fermer le shift
    await db.update(shifts)
      .set({
        status: isHandover ? "HANDOVER_PENDING" : "CLOSED",
        endTime: new Date(),
        totalAmountCalculated: totalShiftAmount.toString()
      })
      .where(and(
        eq(shifts.id, shiftId),
        eq(shifts.pompisteId, user.id),
        eq(shifts.stationId, user.stationId),
      ));

    revalidatePath("/dashboard");
    return safeJSON({ success: true });
  } catch (error) {
    console.error("Erreur lors de la clôture:", error);
    return safeJSON({ success: false, error: "Erreur lors de la clôture du service." });
  }
}

/**
 * Met à jour les relevés sans clôturer le shift (relevé intermédiaire)
 */
export async function updateReadings(shiftId: string, readings: { nozzleId: string; endIndex: string }[]) {
  try {
    const user = await requirePompiste();
    const shift = await db.query.shifts.findFirst({
      where: and(
        eq(shifts.id, shiftId),
        eq(shifts.pompisteId, user.id),
        eq(shifts.stationId, user.stationId),
      ),
    });
    if (!shift) return safeJSON({ success: false, error: "Service introuvable pour votre compte." });
    if (!await stationOwnsNozzles(user.stationId, readings.map((reading) => reading.nozzleId))) {
      return safeJSON({ success: false, error: "Un ou plusieurs pistolets ne sont pas dans votre station." });
    }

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
        .where(and(
          eq(meterReadings.id, startReading.id),
          eq(meterReadings.shiftId, shiftId),
          eq(meterReadings.nozzleId, reading.nozzleId),
        ));
    }

    // On met à jour le montant total calculé du shift en cours
    await db.update(shifts)
      .set({
        totalAmountCalculated: totalShiftAmount.toString()
      })
      .where(and(
        eq(shifts.id, shiftId),
        eq(shifts.pompisteId, user.id),
        eq(shifts.stationId, user.stationId),
      ));

    revalidatePath("/dashboard");
    return safeJSON({ success: true });
  } catch (error) {
    return safeJSON({ success: false, error: "Erreur lors de la mise à jour des relevés." });
  }
}

import { sendPushNotification } from "@/lib/push/notifications";

/**
 * Initie une passation (Pompiste sortant)
 */
export async function initiateHandover(shiftId: string, readings: { nozzleId: string; endIndex: string }[], notes?: string) {
  try {
    const user = await requirePompiste();
    const shift = await db.query.shifts.findFirst({
      where: and(
        eq(shifts.id, shiftId),
        eq(shifts.pompisteId, user.id),
        eq(shifts.stationId, user.stationId),
      ),
      with: { pompiste: true }
    });

    if (!shift) return safeJSON({ success: false, error: "Shift non trouvé" });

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
        eq(users.companyId, user.companyId),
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
    return safeJSON({ success: true });
  } catch (error) {
    return safeJSON({ success: false, error: "Erreur lors de l'initiation de la passation." });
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
    const user = await requirePompiste();
    if (incomingPompisteId !== user.id) {
      return safeJSON({ success: false, error: "Vous ne pouvez accepter une passation que pour votre compte." });
    }

    const handover = await db.query.handovers.findFirst({
      where: and(
        eq(handovers.id, handoverId),
        eq(handovers.status, "PENDING"),
      ),
      with: {
        outgoingShift: {
          with: {
            pompiste: true,
            meterReadings: {
              with: {
                nozzle: {
                  with: {
                    pump: true,
                  },
                },
              }
            },
            station: true
          }
        }
      }
    });

    if (
      !handover ||
      handover.status !== "PENDING" ||
      handover.outgoingShift.stationId !== user.stationId
    ) {
      return safeJSON({ success: false, error: "Passation introuvable ou déjà complétée." });
    }

    const outgoingShift = handover.outgoingShift;
    const stationReadings = outgoingShift.meterReadings.filter(
      (reading) => reading.nozzle.pump.stationId === user.stationId,
    );
    const selectedNozzleIds = verifications.map(v => v.nozzleId);
    let anomalyDetected = false;

    // 1. Vérification des écarts (Validation Croisée)
    for (const verification of verifications) {
      const reading = stationReadings.find((mr) => mr.nozzleId === verification.nozzleId);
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
        where: and(
          eq(users.stationId, outgoingShift.stationId),
          eq(users.companyId, user.companyId),
          eq(users.role, "GERANT"),
        ),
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
    const selections = stationReadings.flatMap((reading) => {
      if (!selectedNozzleIds.includes(reading.nozzleId) || reading.endIndex === null) {
        return [];
      }
      return [{
        nozzleId: reading.nozzleId,
        startIndex: reading.endIndex,
        fuelPrice: reading.fuelPrice,
      }];
    });

    if (selections.length === 0) {
        return safeJSON({ success: false, error: "Veuillez sélectionner au moins un pistolet à reprendre." });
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
    return safeJSON({ success: true });
  } catch (error) {
    console.error("Erreur acceptHandover:", error);
    return safeJSON({ success: false, error: "Erreur lors de la reprise de service." });
  }
}

/**
 * Récupère l'historique des services d'un pompiste
 */
export async function getShiftHistory(pompisteId: string) {
  const user = await requirePompiste();
  if (pompisteId !== user.id) return [];
  return await db.query.shifts.findMany({
    where: and(
      eq(shifts.pompisteId, user.id),
      eq(shifts.stationId, user.stationId),
    ),
    with: {
      meterReadings: {
        with: {
          nozzle: {
            with: {
              pump: true,
            },
          },
        }
      }
    },
    orderBy: [desc(shifts.startTime)],
    limit: 50
  }).then((history) => safeJSON(history.map((shift) => ({
    ...shift,
    startTime: shift.startTime.toISOString(),
    endTime: shift.endTime?.toISOString() || null,
    meterReadings: shift.meterReadings
      .filter((reading) => reading.nozzle.pump.stationId === user.stationId)
      .map((mr) => ({
        ...mr,
        createdAt: mr.createdAt.toISOString()
      })),
  }))));
}

export async function getPompisteSalesSummary() {
  const user = await requirePompiste();
  const shiftFilter = and(
    eq(shifts.pompisteId, user.id),
    eq(shifts.stationId, user.stationId),
    ne(shifts.status, "OPEN"),
  );
  const [[shiftTotals], [readingTotals], [debtTotals]] = await Promise.all([
    db.select({
      totalAmount: sql<string>`coalesce(sum(coalesce(${shifts.totalAmountCalculated}, 0)), 0)::text`,
      shiftCount: sql<number>`count(*)::int`,
    }).from(shifts).where(shiftFilter),
    db.select({
      totalLiters: sql<string>`coalesce(sum(${meterReadings.litersSold}), 0)::text`,
    }).from(meterReadings)
      .innerJoin(shifts, eq(meterReadings.shiftId, shifts.id))
      .innerJoin(nozzles, eq(meterReadings.nozzleId, nozzles.id))
      .innerJoin(pumps, eq(nozzles.pumpId, pumps.id))
      .where(and(shiftFilter, eq(pumps.stationId, user.stationId))),
    db.select({
      totalUnpaidDebt: sql<string>`coalesce(sum(${pompisteDebts.amount}), 0)::text`,
    }).from(pompisteDebts)
      .where(and(
        eq(pompisteDebts.pompisteId, user.id),
        eq(pompisteDebts.status, "UNPAID")
      )),
  ]);

  return safeJSON({
    totalAmount: Number(shiftTotals?.totalAmount || 0),
    totalLiters: Number(readingTotals?.totalLiters || 0),
    shiftCount: Number(shiftTotals?.shiftCount || 0),
    totalUnpaidDebt: Number(debtTotals?.totalUnpaidDebt || 0),
  });
}

/**
 * Récupère les passations en attente pour une station, avec filtrage par pompe assignée
 */
export async function getPendingHandovers(stationId: string, _assignedPumpId?: string | null) {
  const user = await assertPompisteStation(stationId);
  const pendingIds = await db.select({ id: handovers.id })
    .from(handovers)
    .innerJoin(shifts, eq(handovers.outgoingShiftId, shifts.id))
    .where(and(
      eq(handovers.status, "PENDING"),
      eq(shifts.stationId, user.stationId),
    ));
  if (pendingIds.length === 0) return safeJSON([]);

  const results = await db.query.handovers.findMany({
    where: inArray(handovers.id, pendingIds.map((handover) => handover.id)),
    with: {
      outgoingShift: {
        with: {
          pompiste: true,
          meterReadings: {
            with: {
              nozzle: {
                with: {
                  pump: true,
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
  let stationHandovers = results
    .filter((handover) =>
      handover.outgoingShift.stationId === user.stationId &&
      handover.outgoingShift.pompiste.companyId === user.companyId
    )
    .map((handover) => ({
      ...handover,
      outgoingShift: {
        ...handover.outgoingShift,
        meterReadings: handover.outgoingShift.meterReadings.filter(
          (reading) => reading.nozzle.pump.stationId === user.stationId,
        ),
      },
    }));

  // Si le pompiste est affecté à une pompe spécifique, il ne voit que celle-là
  if (user.assignedPumpId) {
    stationHandovers = stationHandovers.filter(h =>
      h.outgoingShift.meterReadings.some(mr => mr.nozzle.pumpId === user.assignedPumpId)
    );
  }

  return safeJSON(stationHandovers.map(h => ({
    ...h,
    createdAt: h.createdAt.toISOString(),
    outgoingShift: {
      ...h.outgoingShift,
      startTime: h.outgoingShift.startTime.toISOString(),
      endTime: h.outgoingShift.endTime?.toISOString() || null,
      pompiste: {
        ...h.outgoingShift.pompiste,
        createdAt: h.outgoingShift.pompiste.createdAt.toISOString(),
      },
      meterReadings: h.outgoingShift.meterReadings.map(mr => ({
        ...mr,
        createdAt: mr.createdAt.toISOString(),
      })),
    },
    incomingShift: h.incomingShift ? {
      ...h.incomingShift,
      startTime: h.incomingShift.startTime.toISOString(),
      endTime: h.incomingShift.endTime?.toISOString() || null,
    } : null,
  })));
}
