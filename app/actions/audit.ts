"use server";

import { db } from "@/db";
import {
  anomalies,
  meterReadings,
  shifts,
  users,
  nozzles,
  pumps,
  stations,
  cashReceipts,
  deliveries,
  tanks,
  expenses,
  explanationRequests,
  explanationResponses,
  auditReports,
  auditMissions,
  approvalRequests,
  fuelPrices
} from "@/db/schema";
import { desc, asc, eq, and, sql, lt, ne, gte, lte, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getTenantUser, requireTenantUser } from "@/lib/tenant-security";
import { safeJSON } from "@/lib/utils";

async function requireCompanyContext() {
  return requireTenantUser(
    ["CONTROLEUR", "ADMIN", "PDG"],
    "Accès réservé au personnel autorisé de l'entreprise.",
  );
}

async function getCompanyStationIds(companyId: string) {
  const companyStations = await db.select({ id: stations.id })
    .from(stations)
    .where(eq(stations.companyId, companyId));
  return companyStations.map((station) => station.id);
}

async function getCompanyShiftIds(companyId: string) {
  const companyShifts = await db.select({ id: shifts.id })
    .from(shifts)
    .innerJoin(stations, eq(shifts.stationId, stations.id))
    .where(eq(stations.companyId, companyId));
  return companyShifts.map((shift) => shift.id);
}

/**
 * Récupère les statistiques globales pour le tableau de bord contrôleur
 */
export async function getControllerDashboardStats(stationId?: string) {
  try {
    const user = await getTenantUser(["CONTROLEUR", "ADMIN", "PDG"]);
    if (!user) return safeJSON(null);
    const companyId = user.companyId;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // 1. Anomalies
    const whereAnomalies = stationId ? and(eq(anomalies.companyId, companyId), eq(anomalies.stationId, stationId)) : eq(anomalies.companyId, companyId);
    const allAnomalies = await db.query.anomalies.findMany({
      where: whereAnomalies,
      with: { station: true },
      orderBy: [desc(anomalies.detectedAt)],
      limit: 5
    });

    const statsAnomalies = await db.select({
      total: sql<number>`count(*)`,
      critical: sql<number>`count(*) filter (where ${anomalies.severity} = 'CRITICAL' and ${anomalies.status} != 'RESOLVED')`
    }).from(anomalies).where(whereAnomalies);

    // 2. Cumul des ventes de l'entreprise et volume vendu aujourd'hui
    const salesData = await db.select({
      totalAmount: sql<string>`coalesce(sum(${meterReadings.amount}), 0)::text`,
      totalLiters: sql<string>`coalesce(sum(${meterReadings.litersSold}), 0)::text`,
      todayLiters: sql<string>`coalesce(sum(${meterReadings.litersSold}) filter (where ${meterReadings.createdAt} >= ${today}), 0)::text`,
    }).from(meterReadings)
      .innerJoin(shifts, eq(meterReadings.shiftId, shifts.id))
      .innerJoin(stations, eq(shifts.stationId, stations.id))
      .where(and(
        eq(stations.companyId, companyId),
        stationId ? eq(stations.id, stationId) : undefined,
      ));

    // 3. Écarts Financiers (Somme des écarts sur les clôtures récentes)
    const gapsData = await db.select({
      totalGap: sql<number>`sum(${cashReceipts.gap})`
    }).from(cashReceipts)
      .innerJoin(shifts, eq(cashReceipts.shiftId, shifts.id))
      .innerJoin(stations, eq(shifts.stationId, stations.id))
      .where(and(
        eq(stations.companyId, companyId),
        stationId ? eq(stations.id, stationId) : undefined
      ));

    // 4. Audit Stocks (Nombre de cuves en alerte)
    const stockAlerts = await db.select({
      count: sql<number>`count(*)`
    }).from(tanks)
      .innerJoin(stations, eq(tanks.stationId, stations.id))
      .where(and(
        eq(stations.companyId, companyId),
        stationId ? eq(stations.id, stationId) : undefined,
        sql`${tanks.currentStock} <= ${tanks.alertThreshold}`
      ));

    // 5. Stations pour le filtre
    const allStations = await db.query.stations.findMany({
      where: eq(stations.companyId, companyId)
    });

    return safeJSON({
      stats: {
        anomalies: {
          total: Number(statsAnomalies[0]?.total || 0),
          critical: Number(statsAnomalies[0]?.critical || 0)
        },
        sales: {
          totalAmount: Number(salesData[0]?.totalAmount || 0),
          totalLiters: Number(salesData[0]?.totalLiters || 0),
          todayLiters: Number(salesData[0]?.todayLiters || 0),
        },
        gaps: {
          total: Number(gapsData[0]?.totalGap || 0)
        },
        stocks: {
          alerts: Number(stockAlerts[0]?.count || 0)
        }
      },
      recentAnomalies: allAnomalies.map(a => ({
        ...a,
        detectedAt: a.detectedAt.toISOString(),
        resolvedAt: a.resolvedAt?.toISOString() || null,
        station: a.station ? { ...a.station, createdAt: a.station.createdAt.toISOString() } : null
      })),
      stations: allStations.map(s => ({ ...s, createdAt: s.createdAt.toISOString() }))
    });
  } catch (error) {
    console.error("Dashboard Stats Error:", error);
    return safeJSON(null);
  }
}

/**
 * Récupère les relevés d'index récents pour audit avec détection d'anomalies
 */
export async function getIndexAuditData(stationId?: string) {
  try {
    const user = await requireCompanyContext();
    const readingIds = await db.select({ id: meterReadings.id })
      .from(meterReadings)
      .innerJoin(shifts, eq(meterReadings.shiftId, shifts.id))
      .innerJoin(stations, eq(shifts.stationId, stations.id))
      .where(and(
        eq(stations.companyId, user.companyId),
        stationId ? eq(stations.id, stationId) : undefined,
      ))
      .orderBy(desc(meterReadings.createdAt))
      .limit(100);
    if (readingIds.length === 0) return safeJSON([]);

    const readings = await db.query.meterReadings.findMany({
      where: inArray(meterReadings.id, readingIds.map((reading) => reading.id)),
      with: {
        shift: {
          with: {
            pompiste: true,
            station: true
          }
        },
        nozzle: {
          with: {
            pump: true
          }
        }
      },
      orderBy: [desc(meterReadings.createdAt)],
      limit: 100,
    });

    return safeJSON(readings.map(r => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      shift: {
        ...r.shift,
        startTime: r.shift.startTime.toISOString(),
        endTime: r.shift.endTime?.toISOString() || null,
        pompiste: r.shift.pompiste ? { ...r.shift.pompiste, createdAt: r.shift.pompiste.createdAt.toISOString() } : null,
        station: r.shift.station ? { ...r.shift.station, createdAt: r.shift.station.createdAt.toISOString() } : null,
      }
    })));
  } catch (error) {
    console.error("Erreur audit index:", error);
    return safeJSON([]);
  }
}

/**
 * Détecte les anomalies de continuité des compteurs
 */
export async function checkIndexContinuity(nozzleId: string) {
  const user = await requireCompanyContext();
  const [authorizedNozzle] = await db.select({ id: nozzles.id })
    .from(nozzles)
    .innerJoin(pumps, eq(nozzles.pumpId, pumps.id))
    .innerJoin(stations, eq(pumps.stationId, stations.id))
    .where(and(
      eq(nozzles.id, nozzleId),
      eq(stations.companyId, user.companyId),
    ))
    .limit(1);
  if (!authorizedNozzle) return safeJSON(null);

  // Récupère les deux derniers relevés pour ce pistolet
  const lastReadings = await db.select()
    .from(meterReadings)
    .where(eq(meterReadings.nozzleId, nozzleId))
    .orderBy(desc(meterReadings.createdAt))
    .limit(2);

  if (lastReadings.length < 2) return safeJSON(null);

  const current = lastReadings[0];
  const previous = lastReadings[1];

  // Si l'index de départ du service actuel ne correspond pas à l'index de fin du service précédent
  if (current.startIndex !== previous.endIndex) {
    return safeJSON({
      type: "INDEX_GAP",
      expected: previous.endIndex,
      actual: current.startIndex,
      gap: Number(current.startIndex) - Number(previous.endIndex),
      readingId: current.id
    });
  }

  return safeJSON(null);
}

/**
 * Crée une anomalie manuellement ou automatiquement
 */
export async function createAnomaly(data: {
  companyId: string;
  stationId: string;
  category: string;
  type: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  description: string;
  relatedObjectId?: string;
  relatedUserId?: string;
  detectedById: string;
}) {
  try {
    const user = await requireCompanyContext();
    const [authorizedStation] = await db.select({ id: stations.id })
      .from(stations)
      .where(and(
        eq(stations.id, data.stationId),
        eq(stations.companyId, user.companyId),
      ))
      .limit(1);
    if (!authorizedStation) {
      return safeJSON({ success: false, error: "La station n'appartient pas à votre entreprise." });
    }
    if (data.relatedUserId) {
      const [relatedUser] = await db.select({ id: users.id })
        .from(users)
        .where(and(
          eq(users.id, data.relatedUserId),
          eq(users.companyId, user.companyId),
        ))
        .limit(1);
      if (!relatedUser) {
        return safeJSON({ success: false, error: "L'utilisateur associé n'appartient pas à votre entreprise." });
      }
    }

    const [newAnomalyRaw] = await db.insert(anomalies).values({
      ...data,
      companyId: user.companyId,
      detectedById: user.id,
      status: "NEW",
    }).returning();

    const newAnomaly = {
      ...newAnomalyRaw,
      detectedAt: newAnomalyRaw.detectedAt.toISOString(),
      resolvedAt: newAnomalyRaw.resolvedAt?.toISOString() || null,
    };

    revalidatePath("/controleur/anomalies");
    return safeJSON({ success: true, anomaly: newAnomaly });
  } catch (error) {
    console.error("Erreur création anomalie:", error);
    return safeJSON({ success: false, error: "Erreur lors de la création de l'anomalie" });
  }
}

/**
 * Récupère les données de recettes pour audit
 */
export async function getCashAuditData() {
  const user = await requireCompanyContext();
  try {
    const shiftIds = await getCompanyShiftIds(user.companyId);
    if (shiftIds.length === 0) return safeJSON([]);
    const data = await db.query.cashReceipts.findMany({
      where: inArray(cashReceipts.shiftId, shiftIds),
      with: {
        shift: {
          with: {
            pompiste: true,
            station: true
          }
        },
        manager: true
      },
      orderBy: [desc(cashReceipts.receivedAt)],
      limit: 50
    });
    return safeJSON(data.map(d => ({
      ...d,
      receivedAt: d.receivedAt.toISOString(),
      shift: {
        ...d.shift,
        startTime: d.shift.startTime.toISOString(),
        endTime: d.shift.endTime?.toISOString() || null,
        pompiste: d.shift.pompiste ? { ...d.shift.pompiste, createdAt: d.shift.pompiste.createdAt.toISOString() } : null,
        station: d.shift.station ? { ...d.shift.station, createdAt: d.shift.station.createdAt.toISOString() } : null,
      },
      manager: d.manager ? { ...d.manager, createdAt: d.manager.createdAt.toISOString() } : null,
    })));
  } catch (error) {
    console.error("Erreur audit cash:", error);
    return safeJSON([]);
  }
}

/**
 * Récupère les livraisons pour audit
 */
export async function getDeliveryAuditData() {
  const user = await requireCompanyContext();
  try {
    const stationIds = await getCompanyStationIds(user.companyId);
    if (stationIds.length === 0) return safeJSON([]);
    const data = await db.query.deliveries.findMany({
      where: inArray(deliveries.stationId, stationIds),
      with: {
        station: true,
        supplier: true,
        tank: true,
        receivedBy: true
      },
      orderBy: [desc(deliveries.receivedAt)],
      limit: 50
    });
    return safeJSON(data.map(d => ({
      ...d,
      receivedAt: d.receivedAt.toISOString(),
      station: d.station ? { ...d.station, createdAt: d.station.createdAt.toISOString() } : null,
      receivedBy: d.receivedBy ? { ...d.receivedBy, createdAt: d.receivedBy.createdAt.toISOString() } : null,
      tank: d.tank ? { ...d.tank, lastInventoryDate: d.tank.lastInventoryDate?.toISOString() || null } : null,
    })));
  } catch (error) {
    console.error("Erreur audit deliveries:", error);
    return safeJSON([]);
  }
}

/**
 * Récupère l'état des stocks pour audit
 */
export async function getStockAuditData() {
  const user = await requireCompanyContext();
  try {
    const stationIds = await getCompanyStationIds(user.companyId);
    if (stationIds.length === 0) return safeJSON([]);
    const data = await db.query.tanks.findMany({
      where: inArray(tanks.stationId, stationIds),
      with: {
        station: true
      },
      orderBy: [asc(tanks.name)]
    });
    return safeJSON(data.map(d => ({
      ...d,
      lastInventoryDate: d.lastInventoryDate?.toISOString() || null,
      station: d.station ? { ...d.station, createdAt: d.station.createdAt.toISOString() } : null,
    })));
  } catch (error) {
    console.error("Erreur audit stocks:", error);
    return safeJSON([]);
  }
}

/**
 * Récupère l'historique des audits de stock (Dips et Anomalies)
 */
export async function getTankAuditHistory(stationId?: string) {
  const user = await requireCompanyContext();
  try {
    const history = await db.query.approvalRequests.findMany({
      where: and(
        eq(approvalRequests.companyId, user.companyId),
        eq(approvalRequests.type, "TANK_DIP"),
        stationId ? eq(approvalRequests.stationId, stationId) : undefined
      ),
      with: {
        station: true,
        requester: true
      },
      orderBy: [desc(approvalRequests.createdAt)],
      limit: 20
    });
    return safeJSON(history.map(h => ({
      ...h,
      createdAt: h.createdAt.toISOString(),
      decidedAt: h.decidedAt?.toISOString() || null,
      station: h.station ? { ...h.station, createdAt: h.station.createdAt.toISOString() } : null,
      requester: h.requester ? { ...h.requester, createdAt: h.requester.createdAt.toISOString() } : null,
    })));
  } catch (error) {
    console.error("Erreur historique stock:", error);
    return safeJSON([]);
  }
}

export async function recordTankInventory(formData: FormData) {
  const user = await requireCompanyContext();
  const tankId = formData.get("tankId");
  const measuredValue = formData.get("currentStock");
  const reasonValue = formData.get("reason");

  if (
    typeof tankId !== "string" ||
    !tankId ||
    typeof measuredValue !== "string" ||
    !measuredValue.trim()
  ) {
    return safeJSON({ success: false, error: "Sélectionnez une cuve et indiquez le volume relevé." });
  }

  const parsedStock = Number(measuredValue);
  const measuredStock = Number.isFinite(parsedStock) ? Number(parsedStock.toFixed(2)) : Number.NaN;
  if (!Number.isFinite(measuredStock) || measuredStock < 0) {
    return safeJSON({ success: false, error: "Le volume relevé doit être un nombre positif ou nul." });
  }

  const reason = typeof reasonValue === "string" ? reasonValue.trim().slice(0, 1000) : "";

  try {
    const result = await db.transaction(async (tx) => {
      const tank = await tx.query.tanks.findFirst({
        where: eq(tanks.id, tankId),
        with: { station: true },
      });
      if (!tank || tank.station.companyId !== user.companyId) {
        return { success: false as const, error: "Cette cuve n'appartient pas à votre entreprise." };
      }

      const capacity = Number(tank.capacity);
      if (!Number.isFinite(capacity) || capacity <= 0) {
        return { success: false as const, error: "La capacité de cette cuve n'est pas configurée correctement." };
      }
      if (measuredStock > capacity) {
        return {
          success: false as const,
          error: `Le volume relevé dépasse la capacité de la cuve (${capacity.toLocaleString()} L).`,
        };
      }

      const now = new Date();
      await tx.update(tanks)
        .set({
          currentStock: measuredStock.toString(),
          lastInventoryDate: now,
        })
        .where(and(
          eq(tanks.id, tank.id),
          eq(tanks.stationId, tank.stationId),
        ));

      await tx.insert(approvalRequests).values({
        companyId: user.companyId,
        stationId: tank.stationId,
        requesterId: user.id,
        type: "TANK_DIP",
        title: `Inventaire physique : ${tank.name}`,
        description: reason || `Relevé physique enregistré : ${measuredStock.toLocaleString()} L.`,
        amount: measuredStock.toString(),
        relatedObjectId: tank.id,
        status: "APPROVED",
        decisionNote: "Inventaire effectué et validé par le contrôleur.",
        decidedAt: now,
      });

      return { success: true as const };
    });

    if (result.success) {
      revalidatePath("/controleur/stocks");
      revalidatePath("/controleur/approvals");
      revalidatePath("/gerant/tanks");
      revalidatePath("/pdg/stocks");
    }
    return safeJSON(result);
  } catch (error) {
    console.error("Erreur enregistrement inventaire:", error);
    return safeJSON({ success: false, error: "Échec de l'enregistrement de l'inventaire." });
  }
}

/**
 * Récupère les dépenses pour audit avec détection automatique d'anomalies
 */
export async function getExpenseAuditData() {
  const user = await requireCompanyContext();
  try {
    const stationIds = await getCompanyStationIds(user.companyId);
    if (stationIds.length === 0) {
      return {
        expenses: [],
        summary: {
          monthlyTotal: 0,
          majorCategory: null,
          receiptPercentage: 0,
          toReview: 0,
        },
      };
    }

    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthlyExpenseFilter = and(
      inArray(expenses.stationId, stationIds),
      gte(expenses.date, monthStart),
      lte(expenses.date, now),
    );

    const [monthlyTotals] = await db.select({
      total: sql<string>`coalesce(sum(${expenses.amount}), 0)::text`,
      count: sql<number>`count(*)::int`,
      withReceipt: sql<number>`count(*) filter (where ${expenses.receiptUrl} is not null and ${expenses.receiptUrl} <> '')::int`,
      toReview: sql<number>`count(*) filter (where ${expenses.receiptUrl} is null or ${expenses.receiptUrl} = '')::int`,
    }).from(expenses).where(monthlyExpenseFilter);

    const [majorCategory] = await db.select({
      category: expenses.category,
    }).from(expenses)
      .where(monthlyExpenseFilter)
      .groupBy(expenses.category)
      .orderBy(desc(sql`sum(${expenses.amount})`))
      .limit(1);

    const data = await db.query.expenses.findMany({
      where: inArray(expenses.stationId, stationIds),
      with: {
        station: true,
        recordedBy: true
      },
      orderBy: [desc(expenses.date)],
      limit: 50
    });

    return safeJSON({
      expenses: data.map(e => ({
        ...e,
        date: e.date.toISOString(),
        station: e.station ? { ...e.station, createdAt: e.station.createdAt.toISOString() } : null,
        recordedBy: e.recordedBy ? { ...e.recordedBy, createdAt: e.recordedBy.createdAt.toISOString() } : null,
      })),
      summary: {
        monthlyTotal: Number(monthlyTotals.total),
        majorCategory: majorCategory?.category ?? null,
        receiptPercentage: monthlyTotals.count > 0
          ? Math.round((monthlyTotals.withReceipt / monthlyTotals.count) * 100)
          : 0,
        toReview: monthlyTotals.toReview,
      },
    });
  } catch (error) {
    console.error("Erreur audit expenses:", error);
    return safeJSON({
      expenses: [],
      summary: { monthlyTotal: 0, majorCategory: null, receiptPercentage: 0, toReview: 0 },
      error: "Erreur lors de la récupération des données d'audit des dépenses"
    });
  }
}

export async function createAuditMission(formData: FormData) {
  const user = await requireCompanyContext();
  const stationId = formData.get("stationId");
  const type = formData.get("type");
  const scheduledAtValue = formData.get("scheduledAt");
  const notesValue = formData.get("notes");

  if (
    typeof stationId !== "string" ||
    !stationId ||
    typeof type !== "string" ||
    !type.trim() ||
    typeof scheduledAtValue !== "string" ||
    !scheduledAtValue
  ) {
    redirect("/controleur/missions/new?error=invalid");
  }

  const scheduledAt = new Date(scheduledAtValue);
  if (Number.isNaN(scheduledAt.getTime())) {
    redirect("/controleur/missions/new?error=invalid");
  }

  const station = await db.query.stations.findFirst({
    where: and(
      eq(stations.id, stationId),
      eq(stations.companyId, user.companyId),
    ),
    columns: { id: true },
  });
  if (!station) redirect("/controleur/missions/new?error=station");

  await db.insert(auditMissions).values({
    stationId: station.id,
    controllerId: user.id,
    type: type.trim().slice(0, 100),
    scheduledAt,
    status: "PLANNED",
    notes: typeof notesValue === "string" && notesValue.trim()
      ? notesValue.trim().slice(0, 2000)
      : null,
  });

  revalidatePath("/controleur/missions");
  redirect("/controleur/missions");
}

export async function startAuditMission(missionId: string) {
  const user = await requireCompanyContext();
  const mission = await db.query.auditMissions.findFirst({
    where: eq(auditMissions.id, missionId),
    with: { station: true },
  });
  if (!mission || mission.station.companyId !== user.companyId) {
    return safeJSON({ success: false, error: "Mission introuvable pour votre entreprise." });
  }
  if (mission.status === "COMPLETED") {
    redirect(`/controleur/missions/${missionId}`);
  }

  if (mission.status !== "IN_PROGRESS") {
    await db.update(auditMissions)
      .set({ status: "IN_PROGRESS" })
      .where(and(
        eq(auditMissions.id, missionId),
        eq(auditMissions.stationId, mission.stationId),
      ));
  }

  revalidatePath("/controleur/missions");
  revalidatePath(`/controleur/missions/${missionId}`);
  redirect(`/controleur/missions/${missionId}`);
}

/**
 * Détecte les anomalies sur une dépense spécifique
 */
export async function analyzeExpense(expenseId: string) {
  try {
    const user = await requireCompanyContext();
    const expense = await db.query.expenses.findFirst({
      where: eq(expenses.id, expenseId),
      with: { station: true }
    });

    if (!expense || expense.station.companyId !== user.companyId) return safeJSON(null);

    const amount = Number(expense.amount);
    const anomalies_found = [];

    // 1. Détection par seuil absolu (ex: > 500,000 FCFA nécessite audit systématique)
    if (amount > 500000) {
      anomalies_found.push({
        type: "HIGH_AMOUNT",
        description: `Dépense élevée détectée (${amount.toLocaleString()} FCFA). Justification requise.`
      });
    }

    // 2. Détection par catégorie "sensible"
    const sensitiveCategories = ["MAINTENANCE", "AUTRE", "DIVERS"];
    if (sensitiveCategories.includes(expense.category.toUpperCase()) && amount > 50000) {
      anomalies_found.push({
        type: "SENSITIVE_CATEGORY",
        description: `Dépense en catégorie '${expense.category}' supérieure à 50,000 FCFA.`
      });
    }

    if (anomalies_found.length > 0) {
      // Créer automatiquement l'anomalie dans la table
      await createAnomaly({
        companyId: (expense.station as any).companyId,
        stationId: expense.stationId,
        category: "EXPENSE",
        type: anomalies_found[0].type,
        severity: amount > 1000000 ? "CRITICAL" : "MEDIUM",
        description: anomalies_found.map(a => a.description).join(" | "),
        relatedObjectId: expense.id,
        detectedById: "SYSTEM", // Id idéalement constant pour le système
      });
      return safeJSON(true);
    }

    return safeJSON(false);
  } catch (error) {
    console.error("Erreur analyse dépense:", error);
    return safeJSON(false);
  }
}

/**
 * Génère un rapport d'audit (Simulation de génération PDF)
 */
export async function generateAuditReport(data: {
  companyId: string;
  stationId: string;
  controllerId: string;
  title: string;
  periodStart: Date;
  periodEnd: Date;
  summary: string;
}) {
  try {
    const user = await requireCompanyContext();
    const [authorizedStation] = await db.select({ id: stations.id })
      .from(stations)
      .where(and(
        eq(stations.id, data.stationId),
        eq(stations.companyId, user.companyId),
      ))
      .limit(1);
    if (!authorizedStation) {
      return safeJSON({ success: false, error: "La station n'appartient pas à votre entreprise." });
    }

    const [reportRaw] = await db.insert(auditReports).values({
      ...data,
      companyId: user.companyId,
      controllerId: user.id,
      content: JSON.stringify({
        generatedAt: new Date().toISOString(),
        title: data.title,
        periodStart: data.periodStart.toISOString(),
        periodEnd: data.periodEnd.toISOString(),
        summary: data.summary,
      }),
      pdfUrl: null,
    }).returning();

    const report = {
      ...reportRaw,
      periodStart: reportRaw.periodStart.toISOString(),
      periodEnd: reportRaw.periodEnd.toISOString(),
      createdAt: reportRaw.createdAt.toISOString(),
    };

    revalidatePath("/controleur/reports");
    return safeJSON({ success: true, report });
  } catch (error) {
    console.error("Erreur génération rapport:", error);
    return safeJSON({ success: false, error: "Échec de la génération du rapport" });
  }
}

export async function getAuditReportById(reportId: string) {
  const user = await requireCompanyContext();
  const report = await db.query.auditReports.findFirst({
    where: and(
      eq(auditReports.id, reportId),
      eq(auditReports.companyId, user.companyId),
    ),
    with: { station: true },
  });

  if (!report) return safeJSON(null);

  return safeJSON({
    ...report,
    periodStart: report.periodStart.toISOString(),
    periodEnd: report.periodEnd.toISOString(),
    createdAt: report.createdAt.toISOString(),
    station: report.station ? { ...report.station, createdAt: report.station.createdAt.toISOString() } : null,
  });
}

export async function createAuditReport(formData: FormData) {
  const user = await requireCompanyContext();
  const stationId = formData.get("stationId");
  const title = formData.get("title");
  const periodStartValue = formData.get("periodStart");
  const periodEndValue = formData.get("periodEnd");
  const summaryValue = formData.get("summary");

  if (
    typeof stationId !== "string" ||
    !stationId ||
    typeof title !== "string" ||
    !title.trim() ||
    typeof periodStartValue !== "string" ||
    typeof periodEndValue !== "string" ||
    !periodStartValue ||
    !periodEndValue
  ) {
    redirect("/controleur/reports/new?error=invalid");
  }

  const periodStart = new Date(`${periodStartValue}T00:00:00.000Z`);
  const periodEnd = new Date(`${periodEndValue}T23:59:59.999Z`);
  if (
    Number.isNaN(periodStart.getTime()) ||
    Number.isNaN(periodEnd.getTime()) ||
    periodStart > periodEnd
  ) {
    redirect("/controleur/reports/new?error=invalid");
  }

  const result = await generateAuditReport({
    companyId: user.companyId,
    stationId,
    controllerId: user.id,
    title: title.trim().slice(0, 200),
    periodStart,
    periodEnd,
    summary: typeof summaryValue === "string" ? summaryValue.trim().slice(0, 5000) : "",
  });
  if (!result.success) {
    redirect("/controleur/reports/new?error=save");
  }

  revalidatePath("/controleur/reports");
  redirect("/controleur/reports");
}

/**
 * Met à jour une mission de contrôle (Checklist terrain)
 */
export async function updateMissionChecklist(missionId: string, formData: FormData) {
  const user = await requireCompanyContext();
  const mission = await db.query.auditMissions.findFirst({
    where: eq(auditMissions.id, missionId),
    with: { station: true },
  });
  if (!mission || mission.station.companyId !== user.companyId) {
    return safeJSON({ success: false, error: "Mission introuvable pour votre entreprise." });
  }
  if (mission.status === "COMPLETED") {
    return safeJSON({ success: false, error: "Cette mission est déjà terminée." });
  }

  const intent = formData.get("intent");
  if (intent !== "save" && intent !== "complete") {
    return safeJSON({ success: false, error: "Action de mission invalide." });
  }

  const checkedItems = formData.getAll("checkedItems")
    .filter((value): value is string => typeof value === "string");
  const observationsValue = formData.get("observations");
  const observations = typeof observationsValue === "string"
    ? observationsValue.trim().slice(0, 5000)
    : "";
  const completed = intent === "complete";

  await db.update(auditMissions)
    .set({
      notes: JSON.stringify({ checkedItems, observations }),
      status: completed ? "COMPLETED" : "IN_PROGRESS",
      completedAt: completed ? new Date() : mission.completedAt,
    })
    .where(and(
      eq(auditMissions.id, missionId),
      eq(auditMissions.stationId, mission.stationId),
    ));

  revalidatePath("/controleur/missions");
  revalidatePath(`/controleur/missions/${missionId}`);
  redirect(`/controleur/missions/${missionId}`);
}

/**
 * Lance un audit automatique sur toutes les dépenses non encore vérifiées
 */
export async function runGlobalExpenseAudit() {
  try {
    const user = await requireCompanyContext();
    const stationIds = await getCompanyStationIds(user.companyId);
    if (stationIds.length === 0) return { success: true, count: 0 };
    const allExpenses = await db.select()
      .from(expenses)
      .where(inArray(expenses.stationId, stationIds));
    let anomalyCount = 0;

    for (const exp of allExpenses) {
      // On vérifie si une anomalie n'existe pas déjà pour cet objet
      const existing = await db.query.anomalies.findFirst({
        where: and(
          eq(anomalies.relatedObjectId, exp.id),
          eq(anomalies.category, "EXPENSE")
        )
      });

      if (!existing) {
        const detected = await analyzeExpense(exp.id);
        if (detected) anomalyCount++;
      }
    }

    revalidatePath("/controleur/expenses");
    revalidatePath("/controleur/anomalies");
    return safeJSON({ success: true, count: anomalyCount });
  } catch (error) {
    console.error("Erreur audit global:", error);
    return safeJSON({ success: false });
  }
}

/**
 * Récupère une mission par son ID
 */
export async function getMissionById(id: string) {
  try {
    const user = await requireCompanyContext();
    const mission = await db.query.auditMissions.findFirst({
      where: eq(auditMissions.id, id),
      with: {
        station: true,
      }
    });

    if (!mission || mission.station.companyId !== user.companyId) return safeJSON(null);

    return safeJSON({
      ...mission,
      scheduledAt: mission.scheduledAt.toISOString(),
      completedAt: mission.completedAt?.toISOString() || null,
      station: { ...mission.station, createdAt: mission.station.createdAt.toISOString() }
    });
  } catch (error) {
    return safeJSON(null);
  }
}

/**
 * Met à jour le statut d'une anomalie
 */
export async function updateAnomalyStatus(anomalyId: string, status: any, note?: string) {
  try {
    const user = await requireCompanyContext();
    const updateData: any = { status };
    if (status === "RESOLVED") {
      updateData.resolvedAt = new Date();
      if (note) updateData.resolutionNote = note;
    }

    const updated = await db.update(anomalies)
      .set(updateData)
      .where(and(
        eq(anomalies.id, anomalyId),
        eq(anomalies.companyId, user.companyId),
      ))
      .returning({ id: anomalies.id });
    if (updated.length === 0) {
      return safeJSON({ success: false, error: "Anomalie introuvable pour votre entreprise." });
    }

    revalidatePath("/controleur/anomalies");
    revalidatePath("/controleur/dashboard");
    return safeJSON({ success: true });
  } catch (error) {
    console.error("Erreur mise à jour anomalie:", error);
    return safeJSON({ success: false, error: "Erreur lors de la mise à jour" });
  }
}

/**
 * Envoie une demande d'explication
 */
export async function sendExplanationRequest(data: {
  anomalyId: string;
  fromUserId: string;
  toUserId: string;
  question: string;
  deadline?: Date;
}) {
  try {
    const user = await requireCompanyContext();
    if (
      !data ||
      data.fromUserId !== user.id ||
      typeof data.question !== "string" ||
      !data.question.trim()
    ) {
      return safeJSON({ success: false, error: "Utilisateur non autorisé." });
    }

    await db.transaction(async (tx) => {
      const [anomaly] = await tx.select({
        id: anomalies.id,
        stationId: anomalies.stationId,
      })
        .from(anomalies)
        .where(and(
          eq(anomalies.id, data.anomalyId),
          eq(anomalies.companyId, user.companyId),
        ))
        .limit(1);
      const [recipient] = await tx.select({ id: users.id })
        .from(users)
        .where(and(
          eq(users.id, data.toUserId),
          eq(users.companyId, user.companyId),
          inArray(users.role, ["GERANT", "POMPISTE"]),
        ))
        .limit(1);
      if (!anomaly || !recipient) {
        return { success: false, error: "Anomalie ou destinataire introuvable pour votre entreprise." };
      }

      // 1. Créer la demande
      await tx.insert(explanationRequests).values({
        anomalyId: data.anomalyId,
        fromUserId: user.id,
        toUserId: recipient.id,
        question: data.question.trim().slice(0, 5000),
        deadline: data.deadline,
      });

      // 2. Mettre à jour le statut de l'anomalie
      await tx.update(anomalies)
        .set({ status: "EXPLANATION_REQUESTED" })
        .where(and(
          eq(anomalies.id, data.anomalyId),
          eq(anomalies.companyId, user.companyId),
        ));
    });

    revalidatePath("/controleur/anomalies");
    revalidatePath("/controleur/explanations");
    return safeJSON({ success: true });
  } catch (error) {
    console.error("Erreur demande explication:", error);
    return safeJSON({ success: false, error: "Erreur lors de l'envoi de la demande" });
  }
}

/**
 * Récupère les demandes d'explication
 */
export async function getExplanationRequests() {
  const user = await requireCompanyContext();
  try {
    const companyAnomalies = await db.select({ id: anomalies.id })
      .from(anomalies)
      .where(eq(anomalies.companyId, user.companyId));
    if (companyAnomalies.length === 0) return safeJSON([]);

    const rawResults = await db.query.explanationRequests.findMany({
      where: inArray(
        explanationRequests.anomalyId,
        companyAnomalies.map((anomaly) => anomaly.id),
      ),
      with: {
        anomaly: {
          with: {
            station: true
          }
        },
        responses: true
      },
      orderBy: [desc(explanationRequests.createdAt)]
    });

    return safeJSON(rawResults.map(req => ({
      ...req,
      createdAt: req.createdAt.toISOString(),
      deadline: req.deadline?.toISOString() || null,
      anomaly: {
        ...req.anomaly,
        detectedAt: req.anomaly.detectedAt.toISOString(),
        resolvedAt: req.anomaly.resolvedAt?.toISOString() || null,
        station: req.anomaly.station ? { ...req.anomaly.station, createdAt: req.anomaly.station.createdAt.toISOString() } : null,
      },
      responses: req.responses.map(res => ({
        ...res,
        createdAt: res.createdAt.toISOString()
      }))
    })));
  } catch (error) {
    console.error("Erreur récupération demandes:", error);
    return safeJSON([]);
  }
}

/**
 * Récupère une anomalie par son ID avec tout son historique
 */
export async function getAnomalyById(id: string) {
  try {
    const user = await getTenantUser(["CONTROLEUR", "ADMIN", "PDG", "GERANT"]);
    if (
      !user ||
      (user.role === "GERANT" && !user.stationId)
    ) return null;

    const whereConditions = [
      eq(anomalies.id, id),
      eq(anomalies.companyId, user.companyId),
    ];
    if (user.role === "GERANT" && user.stationId) {
      whereConditions.push(eq(anomalies.stationId, user.stationId));
    }

    const anomaly = await db.query.anomalies.findFirst({
      where: and(...whereConditions),
      with: {
        station: true,
        detectedBy: true,
        relatedUser: true,
        explanations: {
          with: {
            responses: {
              with: {
                user: true,
              }
            },
            fromUser: true,
            toUser: true,
          }
        }
      }
    });

    if (!anomaly || anomaly.station.companyId !== user.companyId) return safeJSON(null);

    // Serialisation
    const serializedAnomaly = {
      ...anomaly,
      detectedAt: anomaly.detectedAt.toISOString(),
      resolvedAt: anomaly.resolvedAt?.toISOString() || null,
      station: anomaly.station ? { ...anomaly.station, createdAt: anomaly.station.createdAt.toISOString() } : null,
      detectedBy: anomaly.detectedBy ? { ...anomaly.detectedBy, createdAt: anomaly.detectedBy.createdAt.toISOString() } : null,
      relatedUser: anomaly.relatedUser ? { ...anomaly.relatedUser, createdAt: anomaly.relatedUser.createdAt.toISOString() } : null,
      explanations: anomaly.explanations.map(e => ({
        ...e,
        createdAt: e.createdAt.toISOString(),
        deadline: e.deadline?.toISOString() || null,
        fromUser: e.fromUser ? { ...e.fromUser, createdAt: e.fromUser.createdAt.toISOString() } : null,
        toUser: e.toUser ? { ...e.toUser, createdAt: e.toUser.createdAt.toISOString() } : null,
        responses: e.responses.map(r => ({
          ...r,
          createdAt: r.createdAt.toISOString(),
          user: r.user ? { ...r.user, createdAt: r.user.createdAt.toISOString() } : null,
        }))
      }))
    };

    const linkedUserIds = new Set([
      anomaly.detectedById,
      anomaly.relatedUserId,
      ...anomaly.explanations.flatMap((request) => [
        request.fromUserId,
        request.toUserId,
        ...request.responses.map((response) => response.userId),
      ]),
    ].filter((id): id is string => Boolean(id)));
    const linkedUsers = await db.select({
      id: users.id,
      companyId: users.companyId,
      stationId: users.stationId,
      role: users.role,
    })
      .from(users)
      .where(and(
        eq(users.companyId, user.companyId),
        inArray(users.id, [...linkedUserIds]),
      ));
    if (linkedUsers.length !== linkedUserIds.size) return safeJSON(null);

    if (
      user.role === "GERANT" &&
      linkedUsers.some((linkedUser) =>
        linkedUser.stationId !== user.stationId &&
        !["CONTROLEUR", "PDG", "ADMIN"].includes(linkedUser.role)
      )
    ) return safeJSON(null);

    return safeJSON(serializedAnomaly);
  } catch (error) {
    console.error("Erreur récupération détail anomalie:", error);
    return safeJSON(null);
  }
}

/**
 * Répond à une demande d'explication
 */
export async function submitExplanationResponse(data: {
  requestId: string;
  userId: string;
  response: string;
  attachmentUrl?: string;
}) {
  try {
    const user = await getTenantUser(["CONTROLEUR", "ADMIN", "PDG", "GERANT", "POMPISTE"]);
    if (
      !data ||
      !user ||
      data.userId !== user.id ||
      typeof data.response !== "string" ||
      !data.response.trim()
    ) {
      return safeJSON({ success: false, error: "Utilisateur non autorisé." });
    }

    await db.transaction(async (tx) => {
      const request = await tx.query.explanationRequests.findFirst({
        where: eq(explanationRequests.id, data.requestId),
        with: { anomaly: true },
      });
      if (
        !request ||
        request.anomaly.companyId !== user.companyId ||
        request.toUserId !== user.id ||
        (["GERANT", "POMPISTE"].includes(user.role) &&
          (!user.stationId || request.anomaly.stationId !== user.stationId))
      ) {
        return { success: false, error: "Demande introuvable pour votre entreprise." };
      }

      await tx.insert(explanationResponses).values({
        requestId: request.id,
        userId: user.id,
        response: data.response.trim().slice(0, 5000),
        attachmentUrl: data.attachmentUrl?.trim().slice(0, 2000),
      });

      await tx.update(anomalies)
        .set({ status: "WAITING_RESPONSE" })
        .where(and(
          eq(anomalies.id, request.anomalyId),
          eq(anomalies.companyId, user.companyId),
        ));
    });

    revalidatePath("/controleur/anomalies");
    return safeJSON({ success: true });
  } catch (error) {
    console.error("Erreur réponse explication:", error);
    return safeJSON({ success: false, error: "Erreur lors de l'envoi de la réponse" });
  }
}

/**
 * Récupère toutes les anomalies (pour le dashboard et la liste)
 */
export async function getAnomalies(filters?: { stationId?: string; status?: string; severity?: string }) {
  try {
    const user = await requireCompanyContext();
    const whereConditions = [eq(anomalies.companyId, user.companyId)];
    if (filters?.stationId) whereConditions.push(eq(anomalies.stationId, filters.stationId));
    if (filters?.status) whereConditions.push(eq(anomalies.status, filters.status as any));
    if (filters?.severity) whereConditions.push(eq(anomalies.severity, filters.severity as any));

    const results = await db.query.anomalies.findMany({
      where: whereConditions.length > 0 ? and(...whereConditions) : undefined,
      with: {
        station: true,
        detectedBy: true
      },
      orderBy: [desc(anomalies.detectedAt)]
    });

    return safeJSON(results.map(a => ({
      ...a,
      detectedAt: a.detectedAt.toISOString(),
      resolvedAt: a.resolvedAt?.toISOString() || null,
      station: a.station ? { ...a.station, createdAt: a.station.createdAt.toISOString() } : null,
      detectedBy: a.detectedBy ? { ...a.detectedBy, createdAt: a.detectedBy.createdAt.toISOString() } : null,
    })));
  } catch (error) {
    console.error("Erreur récupération anomalies:", error);
    return safeJSON([]);
  }
}

/**
 * Récupère les demandes d'approbation en attente (TANK_DIP, etc.)
 */
export async function getPendingApprovalRequests(stationId?: string) {
  const user = await requireCompanyContext();
  try {
    const whereConditions = [
      eq(approvalRequests.status, "PENDING"),
      eq(approvalRequests.companyId, user.companyId),
    ];
    if (stationId) whereConditions.push(eq(approvalRequests.stationId, stationId));

    const results = await db.query.approvalRequests.findMany({
      where: and(...whereConditions),
      with: {
        station: true,
        requester: true
      },
      orderBy: [desc(approvalRequests.createdAt)]
    });

    return safeJSON(results.map(r => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
      decidedAt: r.decidedAt?.toISOString() || null,
      station: r.station ? { ...r.station, createdAt: r.station.createdAt.toISOString() } : null,
      requester: r.requester ? { ...r.requester, createdAt: r.requester.createdAt.toISOString() } : null,
    })));
  } catch (error) {
    console.error("Erreur récupération approbations:", error);
    return safeJSON([]);
  }
}

/**
 * Décide d'une approbation (Approuver/Rejeter)
 */
export async function decideApprovalRequest(id: string, status: "APPROVED" | "REJECTED", note?: string) {
  try {
    const user = await requireCompanyContext();

    const result = await db.transaction(async (tx) => {
      // 1. Récupérer la demande
      const request = await tx.query.approvalRequests.findFirst({
        where: and(
          eq(approvalRequests.id, id),
          eq(approvalRequests.companyId, user.companyId),
        )
      });

      if (!request) return { success: false, error: "Demande non trouvée" };
      const [authorizedStation] = await tx.select({ id: stations.id })
        .from(stations)
        .where(and(
          eq(stations.id, request.stationId),
          eq(stations.companyId, user.companyId),
        ))
        .limit(1);
      if (!authorizedStation) return { success: false, error: "La station de cette demande n'appartient pas à votre entreprise." };

      // 2. Mettre à jour le statut de la demande
      await tx.update(approvalRequests)
        .set({
          status,
          decisionNote: note,
          decidedAt: new Date()
        })
        .where(and(
          eq(approvalRequests.id, id),
          eq(approvalRequests.companyId, user.companyId),
        ));

      // 3. Si c'est un TANK_DIP et que c'est approuvé, mettre à jour le stock
      if (request.type === "TANK_DIP" && status === "APPROVED" && request.relatedObjectId) {
        const updatedTanks = await tx.update(tanks)
          .set({
            currentStock: request.amount || "0",
            lastInventoryDate: new Date()
          })
          .where(and(
            eq(tanks.id, request.relatedObjectId),
            eq(tanks.stationId, request.stationId),
          ))
          .returning({ id: tanks.id });
        if (updatedTanks.length === 0) return { success: false, error: "La cuve liée à la demande est introuvable." };
      }

      // 4. Si c'est un FUEL_PRICE (Changement de tarif)
      if (request.type === "FUEL_PRICE" && request.relatedObjectId) {
        const updatedPrices = await tx.update(fuelPrices)
          .set({
            status: status === "APPROVED" ? "APPROVED" : "REJECTED",
            approvedById: user.id,
            approvedAt: new Date(),
          })
          .where(and(
            eq(fuelPrices.id, request.relatedObjectId),
            eq(fuelPrices.stationId, request.stationId),
          ))
          .returning({ id: fuelPrices.id });
        if (updatedPrices.length === 0) return { success: false, error: "Le prix lié à la demande est introuvable." };
      }

      return { success: true };
    });

    revalidatePath("/controleur/approvals");
    return safeJSON(result);
  } catch (error: any) {
    console.error("Erreur décision approbation:", error);
    return safeJSON({ success: false, error: error.message || "Erreur lors de la décision" });
  }
}
