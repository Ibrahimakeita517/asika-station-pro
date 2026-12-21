"use server";

import { db } from "@/db";
import { shifts, cashReceipts, deliveries, expenses, users, tanks, pumps, fuelPrices, anomalies, stations } from "@/db/schema";
import { desc, eq, and, inArray, sql, gte, lte } from "drizzle-orm";
import { requireTenantStation, type TenantStationContext } from "@/lib/tenant-security";
import { revalidatePath } from "next/cache";
import { sendPushNotification } from "@/lib/push/notifications";

type ManagerStationContext = TenantStationContext;

async function requireManagerStation(requestedStationId?: string): Promise<ManagerStationContext> {
  return requireTenantStation(
    ["GERANT"],
    requestedStationId,
    "Accès réservé au gérant de cette station.",
  );
}

async function getManagerShiftIds(stationId: string) {
  const stationShifts = await db.select({ id: shifts.id })
    .from(shifts)
    .where(eq(shifts.stationId, stationId));
  return stationShifts.map((shift) => shift.id);
}

export async function getStationLogs(stationId: string, limit: number = 20) {
  const { stationId: authorizedStationId } = await requireManagerStation(stationId);
  try {
    const shiftIds = await getManagerShiftIds(authorizedStationId);
    // On récupère les dernières activités de différents types
    const fetchLimit = Math.max(limit, 50); // Fetch more to allow better sorting/merging
    const [shiftLogs, cashLogs, deliveryLogs, expenseLogs] = await Promise.all([
      db.query.shifts.findMany({
        where: eq(shifts.stationId, authorizedStationId),
        with: { pompiste: true },
        orderBy: [desc(shifts.startTime)],
        limit: fetchLimit
      }),
      shiftIds.length
        ? db.query.cashReceipts.findMany({
            where: and(
              eq(cashReceipts.status, "COMPLETED"),
              inArray(cashReceipts.shiftId, shiftIds),
            ),
            with: {
              shift: { with: { pompiste: true } },
              manager: true
            },
            orderBy: [desc(cashReceipts.receivedAt)],
            limit: fetchLimit
          })
        : Promise.resolve([]),
      db.query.deliveries.findMany({
        where: eq(deliveries.stationId, authorizedStationId),
        with: { receivedBy: true },
        orderBy: [desc(deliveries.receivedAt)],
        limit: fetchLimit
      }),
      db.query.expenses.findMany({
        where: eq(expenses.stationId, authorizedStationId),
        with: { recordedBy: true },
        orderBy: [desc(expenses.date)],
        limit: fetchLimit
      })
    ]);

    // Fusionner et formater les logs
    const allLogs = [
      ...shiftLogs.map(s => ({
        id: s.id,
        type: "SERVICE",
        title: `Service ${s.status === 'OPEN' ? 'Démarré' : 'Clôturé'}`,
        description: `Pompiste: ${s.pompiste.name}`,
        date: s.startTime.toISOString(),
        user: s.pompiste.name
      })),
      ...cashLogs.map(c => ({
        id: c.id,
        type: "CASH",
        title: "Recette Reçue",
        description: `Montant: ${parseFloat(c.amountReceived).toLocaleString()} FCFA`,
        date: c.receivedAt.toISOString(),
        user: c.manager.name
      })),
      ...deliveryLogs.map(d => ({
        id: d.id,
        type: "DELIVERY",
        title: "Livraison Carburant",
        description: `Quantité: ${parseFloat(d.quantityReceived).toLocaleString()} L`,
        date: d.receivedAt.toISOString(),
        user: d.receivedBy.name
      })),
      ...expenseLogs.map(e => ({
        id: e.id,
        type: "EXPENSE",
        title: "Dépense Enregistrée",
        description: `${e.category}: ${parseFloat(e.amount).toLocaleString()} FCFA`,
        date: e.date.toISOString(),
        user: e.recordedBy.name
      }))
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return allLogs.slice(0, 20);
  } catch (error) {
    console.error("Error fetching logs:", error);
    return [];
  }
}

export async function getManagerDashboardStats(stationId: string, period: 'today' | 'week' | 'month' = 'today') {
  const { stationId: authorizedStationId } = await requireManagerStation(stationId);
  try {
    const now = new Date();
    let startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());

    if (period === 'week') {
      startDate.setDate(startDate.getDate() - 7);
    } else if (period === 'month') {
      startDate.setMonth(startDate.getMonth() - 1);
    }

    // 1. Chiffre d'Affaires Théorique (Somme des shifts sur la période)
    const periodShifts = await db.query.shifts.findMany({
      where: and(
        eq(shifts.stationId, authorizedStationId),
      )
    });

    const filteredShifts = periodShifts.filter(s => s.startTime >= startDate);
    const totalTheoretical = filteredShifts.reduce((acc, s) => acc + Number(s.totalAmountCalculated || 0), 0);

    // 2. Recettes Confirmées
    const shiftIds = await getManagerShiftIds(authorizedStationId);
    const receipts = shiftIds.length
      ? await db.query.cashReceipts.findMany({
          where: and(
            inArray(cashReceipts.status, ["COMPLETED", "HAS_GAP"]),
            inArray(cashReceipts.shiftId, shiftIds),
          ),
        })
      : [];
    const filteredReceipts = receipts.filter(r => r.receivedAt >= startDate);
    const totalReceived = filteredReceipts.reduce((acc, r) => acc + Number(r.amountReceived || 0), 0);

    // 3. Stocks Cuves
    const stationTanks = await db.query.tanks.findMany({
      where: eq(tanks.stationId, authorizedStationId)
    });

    // 4. Supervision Live
    const activeShifts = await db.query.shifts.findMany({
      where: and(
        eq(shifts.stationId, authorizedStationId),
        eq(shifts.status, "OPEN")
      ),
      with: { pompiste: true }
    });

    return {
      commercial: {
        theoretical: totalTheoretical,
        received: totalReceived,
        pending: totalTheoretical - totalReceived
      },
      tanks: stationTanks.map(t => ({
        type: t.fuelType,
        name: t.name,
        current: Number(t.currentStock),
        capacity: Number(t.capacity),
        percent: (Number(t.currentStock) / Number(t.capacity)) * 100,
        isLow: Number(t.currentStock) <= Number(t.alertThreshold),
        lastInventoryDate: t.lastInventoryDate?.toISOString() || null
      })),
      live: {
        activePompistes: activeShifts.length,
        activePumps: new Set(activeShifts.map(s => s.id)).size
      }
    };
  } catch (error) {
    console.error("Error fetching dashboard stats:", error);
    return null;
  }
}

export async function getPompistesWithPumps(stationId: string) {
  const { stationId: authorizedStationId } = await requireManagerStation(stationId);
  try {
    return await db.select({
      id: users.id,
      name: users.name,
      email: users.email,
      assignedPumpId: users.assignedPumpId,
    })
    .from(users)
    .where(and(eq(users.stationId, authorizedStationId), eq(users.role, 'POMPISTE')));
  } catch (error) {
    console.error("Error fetching pompistes:", error);
    return [];
  }
}

export async function getStationExpenses(stationId: string, search?: string, category?: string, from?: string, to?: string) {
  const { stationId: authorizedStationId } = await requireManagerStation(stationId);
  try {
    let conditions = [eq(expenses.stationId, authorizedStationId)];

    if (search) {
      conditions.push(sql`${expenses.description} ILIKE ${'%' + search + '%'}`);
    }

    if (category && category !== "all") {
      conditions.push(eq(expenses.category, category));
    }

    if (from) {
      conditions.push(gte(expenses.date, new Date(from)));
    }

    if (to) {
      conditions.push(lte(expenses.date, new Date(to)));
    }

    const whereClause = and(...conditions);

    return await db.query.expenses.findMany({
      where: whereClause,
      orderBy: [desc(expenses.date)],
      with: {
        recordedBy: true
      },
      limit: 100
    });
  } catch (error) {
    console.error("Error fetching expenses:", error);
    return [];
  }
}

export async function getStationDeliveries(stationId: string, search?: string) {
  const { stationId: authorizedStationId } = await requireManagerStation(stationId);
  try {
    const whereClause = search
      ? and(eq(deliveries.stationId, authorizedStationId), sql`${deliveries.deliveryNoteRef} ILIKE ${'%' + search + '%'}`)
      : eq(deliveries.stationId, authorizedStationId);

    return await db.query.deliveries.findMany({
      where: whereClause,
      orderBy: [desc(deliveries.receivedAt)],
      with: {
        supplier: true,
        tank: true,
        receivedBy: true
      }
    });
  } catch (error) {
    console.error("Error fetching deliveries:", error);
    return [];
  }
}

export async function getStationPumps(stationId: string) {
  const { stationId: authorizedStationId } = await requireManagerStation(stationId);
  try {
    return await db.select().from(pumps).where(eq(pumps.stationId, authorizedStationId));
  } catch (error) {
    console.error("Error fetching pumps:", error);
    return [];
  }
}

export async function resolveAnomaly(anomalyId: string, resolutionNote: string, status: "RESOLVED" | "DISMISSED" = "RESOLVED") {
  try {
    const { user, stationId } = await requireManagerStation();
    await db.update(anomalies)
      .set({
        status: status,
        resolutionNote: resolutionNote,
        resolvedAt: new Date()
      })
      .where(and(
        eq(anomalies.id, anomalyId),
        eq(anomalies.companyId, user.companyId),
        eq(anomalies.stationId, stationId),
      ));

    revalidatePath('/gerant/anomalies');
    revalidatePath('/gerant/dashboard');
    return { success: true };
  } catch (error) {
    console.error("Erreur résolution anomalie:", error);
    return { success: false, error: "Erreur lors de la résolution" };
  }
}

export async function updatePompisteAssignment(pompisteId: string, pumpId: string | null) {
  try {
    const { user, stationId } = await requireManagerStation();
    const [pompiste] = await db.select({ id: users.id })
      .from(users)
      .where(and(
        eq(users.id, pompisteId),
        eq(users.companyId, user.companyId),
        eq(users.stationId, stationId),
        eq(users.role, "POMPISTE"),
      ))
      .limit(1);
    if (!pompiste) {
      return { success: false, error: "Pompiste introuvable dans votre station." };
    }

    if (pumpId) {
      const [pump] = await db.select({ id: pumps.id })
        .from(pumps)
        .where(and(eq(pumps.id, pumpId), eq(pumps.stationId, stationId)))
        .limit(1);
      if (!pump) return { success: false, error: "La pompe sélectionnée ne dépend pas de votre station." };
    }

    await db.update(users)
      .set({ assignedPumpId: pumpId })
      .where(and(
        eq(users.id, pompisteId),
        eq(users.companyId, user.companyId),
        eq(users.stationId, stationId),
      ));

    if (pumpId) {
      await sendPushNotification(pompisteId, {
        title: "Nouveau Service",
        body: "Le gérant vous a assigné une nouvelle pompe. Vous pouvez démarrer votre service.",
        url: "/dashboard"
      });
    }

    revalidatePath('/gerant/assignments');
    revalidatePath('/dashboard');
    return { success: true };
  } catch (error) {
    console.error("Erreur assignation:", error);
    return { success: false, error: "Erreur lors de l'assignation" };
  }
}
