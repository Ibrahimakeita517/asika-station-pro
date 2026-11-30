"use server";

import { db } from "@/db";
import {
  stations,
  meterReadings,
  cashReceipts,
  tanks,
  approvalRequests,
  users,
  shifts,
  deliveries,
  anomalies,
  expenses,
  stationBudgets,
  auditReports
} from "@/db/schema";
import { sql, eq, and, desc, or } from "drizzle-orm";

export async function getPdgDashboardStats() {
  try {
    // 1. Chiffre d'Affaires Global (depuis les relevés d'index)
    const salesRes = await db.select({
      totalAmount: sql<string>`sum(amount)`,
      totalLiters: sql<string>`sum(liters_sold)`
    }).from(meterReadings);

    const totalAmount = parseFloat(salesRes[0]?.totalAmount || "0");
    const totalLiters = parseFloat(salesRes[0]?.totalLiters || "0");

    // 2. Écart Global (depuis les réceptions de cash)
    const gapRes = await db.select({
      totalGap: sql<string>`sum(gap)`
    }).from(cashReceipts);

    const totalGap = parseFloat(gapRes[0]?.totalGap || "0");

    // 3. Nombre de Stations
    const stationsRes = await db.select({
      count: sql<number>`count(*)`
    }).from(stations);

    const stationCount = Number(stationsRes[0]?.count || 0);

    // 4. Dernières approbations en attente
    const pendingApprovals = await db.query.approvalRequests.findMany({
      where: eq(approvalRequests.status, "PENDING"),
      with: {
        station: true,
        requester: true
      },
      orderBy: [desc(approvalRequests.createdAt)],
      limit: 5
    });

    return {
      stats: {
        totalCA: totalAmount,
        totalVolume: totalLiters,
        totalGap: totalGap,
        activeStations: stationCount,
      },
      pendingApprovals
    };
  } catch (error) {
    console.error("Error fetching PDG dashboard stats:", error);
    throw new Error("Failed to fetch dashboard data");
  }
}

export async function getStationsPerformance() {
  try {
    const results = await db.select({
      id: stations.id,
      name: stations.name,
      location: stations.location,
      salesToday: sql<string>`COALESCE(SUM(${meterReadings.amount}), 0)`,
      litersToday: sql<string>`COALESCE(SUM(${meterReadings.litersSold}), 0)`,
    })
    .from(stations)
    .leftJoin(shifts, eq(stations.id, shifts.stationId))
    .leftJoin(meterReadings, eq(shifts.id, meterReadings.shiftId))
    .groupBy(stations.id, stations.name, stations.location);

    // Récupérer les gérants pour chaque station
    const stationManagers = await db.query.users.findMany({
      where: eq(users.role, "GERANT")
    });

    // Récupérer le niveau de stock moyen par station
    const tankStocks = await db.select({
      stationId: tanks.stationId,
      avgStockPercent: sql<string>`AVG(current_stock / capacity * 100)`
    })
    .from(tanks)
    .groupBy(tanks.stationId);

    return results.map(s => {
      const manager = stationManagers.find(m => m.stationId === s.id);
      const stock = tankStocks.find(ts => ts.stationId === s.id);

      return {
        ...s,
        managerName: manager?.name || "Non assigné",
        stockLevel: parseFloat(stock?.avgStockPercent || "0"),
        status: "ACTIVE" // Par défaut pour l'instant
      };
    });
  } catch (error) {
    console.error("Error fetching stations performance:", error);
    throw new Error("Failed to fetch stations data");
  }
}

export async function getPendingApprovals() {
  return await db.query.approvalRequests.findMany({
    where: eq(approvalRequests.status, "PENDING"),
    with: {
      station: true,
      requester: true
    },
    orderBy: [desc(approvalRequests.createdAt)]
  });
}

export async function decideApproval(id: string, status: "APPROVED" | "REJECTED", note?: string) {
  try {
    await db.update(approvalRequests)
      .set({
        status,
        decisionNote: note,
        decidedAt: new Date()
      })
      .where(eq(approvalRequests.id, id));

    return { success: true };
  } catch (error) {
    console.error("Error deciding approval:", error);
    return { success: false, error: "Erreur lors de la décision" };
  }
}

export async function getGlobalStockStatus() {
  try {
    const stockRes = await db.select({
      fuelType: tanks.fuelType,
      totalStock: sql<string>`sum(current_stock)`,
      totalCapacity: sql<string>`sum(capacity)`,
      stationCount: sql<number>`count(distinct station_id)`
    }).from(tanks).groupBy(tanks.fuelType);

    const recentDeliveries = await db.query.deliveries.findMany({
      with: {
        station: true,
        supplier: true
      },
      orderBy: [desc(deliveries.receivedAt)],
      limit: 10
    });

    const anomaliesRes = await db.query.anomalies.findMany({
      where: and(
        eq(anomalies.status, "NEW"),
        sql`${anomalies.severity} IN ('HIGH', 'CRITICAL')`
      ),
      with: {
        station: true
      },
      orderBy: [desc(anomalies.detectedAt)],
      limit: 5
    });

    return {
      stockSummary: stockRes.map(s => ({
        type: s.fuelType,
        total: parseFloat(s.totalStock),
        capacity: parseFloat(s.totalCapacity),
        stations: s.stationCount,
        status: (parseFloat(s.totalStock) / parseFloat(s.totalCapacity)) < 0.2 ? "LOW" : "OK"
      })),
      recentDeliveries,
      criticalAnomalies: anomaliesRes
    };
  } catch (error) {
    console.error("Error fetching global stock:", error);
    throw new Error("Failed to fetch stock data");
  }
}

export async function getFinancesData() {
  try {
    const allExpenses = await db.query.expenses.findMany({
      with: {
        station: true,
      },
      orderBy: [desc(expenses.date)]
    });

    const totalExpenses = allExpenses.reduce((acc, exp) => acc + parseFloat(exp.amount), 0);

    // Récupérer les budgets
    const allBudgets = await db.select({
      totalPlanned: sql<string>`sum(amount_planned)`
    }).from(stationBudgets);

    const totalPlanned = parseFloat(allBudgets[0]?.totalPlanned || "0");

    return {
      expenses: allExpenses,
      stats: {
        totalExpenses,
        totalPlanned,
        remainingBudget: totalPlanned - totalExpenses,
        pendingAmount: 0 // On pourrait calculer ça si on avait un statut sur les dépenses
      }
    };
  } catch (error) {
    console.error("Error fetching finances:", error);
    throw new Error("Failed to fetch finances data");
  }
}

export async function getSalesData() {
  try {
    const salesByStation = await db.select({
      stationId: stations.id,
      stationName: stations.name,
      totalVolume: sql<string>`COALESCE(SUM(${meterReadings.litersSold}), 0)`,
      totalAmount: sql<string>`COALESCE(SUM(${meterReadings.amount}), 0)`,
    })
    .from(stations)
    .leftJoin(shifts, eq(stations.id, shifts.stationId))
    .leftJoin(meterReadings, eq(shifts.id, meterReadings.shiftId))
    .groupBy(stations.id, stations.name);

    const globalStats = await db.select({
      totalVolume: sql<string>`COALESCE(SUM(liters_sold), 0)`,
      totalAmount: sql<string>`COALESCE(SUM(amount), 0)`,
    }).from(meterReadings);

    return {
      salesByStation: salesByStation.map(s => ({
        ...s,
        totalVolume: parseFloat(s.totalVolume),
        totalAmount: parseFloat(s.totalAmount)
      })),
      global: {
        totalVolume: parseFloat(globalStats[0]?.totalVolume || "0"),
        totalAmount: parseFloat(globalStats[0]?.totalAmount || "0"),
      }
    };
  } catch (error) {
    console.error("Error fetching sales data:", error);
    throw new Error("Failed to fetch sales data");
  }
}

export async function getGlobalTrends() {
  try {
    // Agrégation par jour sur les 30 derniers jours
    const last30Days = await db.select({
      date: sql<string>`DATE_TRUNC('day', ${meterReadings.createdAt})`,
      amount: sql<string>`SUM(${meterReadings.amount})`,
      liters: sql<string>`SUM(${meterReadings.litersSold})`
    })
    .from(meterReadings)
    .where(sql`${meterReadings.createdAt} > NOW() - INTERVAL '30 days'`)
    .groupBy(sql`DATE_TRUNC('day', ${meterReadings.createdAt})`)
    .orderBy(sql`DATE_TRUNC('day', ${meterReadings.createdAt})`);

    // Agrégation par station pour comparaison
    const stationTrends = await db.select({
      stationId: stations.id,
      stationName: stations.name,
      date: sql<string>`DATE_TRUNC('day', ${meterReadings.createdAt})`,
      amount: sql<string>`SUM(${meterReadings.amount})`
    })
    .from(meterReadings)
    .innerJoin(shifts, eq(meterReadings.shiftId, shifts.id))
    .innerJoin(stations, eq(shifts.stationId, stations.id))
    .where(sql`${meterReadings.createdAt} > NOW() - INTERVAL '7 days'`)
    .groupBy(stations.id, stations.name, sql`DATE_TRUNC('day', ${meterReadings.createdAt})`)
    .orderBy(sql`DATE_TRUNC('day', ${meterReadings.createdAt})`);

    return {
      daily: last30Days.map(d => ({
        date: d.date,
        amount: parseFloat(d.amount),
        liters: parseFloat(d.liters)
      })),
      byStation: stationTrends.map(s => ({
        station: s.stationName,
        date: s.date,
        amount: parseFloat(s.amount)
      }))
    };
  } catch (error) {
    console.error("Error fetching global trends:", error);
    throw new Error("Failed to fetch trend data");
  }
}

export async function getPdgNotifications() {
  try {
    // 1. Alertes de stock (sous le seuil d'alerte)
    const lowStocks = await db.select({
      stationName: stations.name,
      fuelType: tanks.fuelType,
      currentStock: tanks.currentStock,
      capacity: tanks.capacity,
      threshold: tanks.alertThreshold
    })
    .from(tanks)
    .innerJoin(stations, eq(tanks.stationId, stations.id))
    .where(sql`CAST(${tanks.currentStock} AS NUMERIC) < CAST(${tanks.alertThreshold} AS NUMERIC)`);

    // 2. Anomalies critiques récentes
    const recentAnomalies = await db.query.anomalies.findMany({
      where: and(
        eq(anomalies.status, "NEW"),
        sql`${anomalies.severity} IN ('HIGH', 'CRITICAL')`
      ),
      with: {
        station: true
      },
      orderBy: [desc(anomalies.detectedAt)],
      limit: 10
    });

    // 3. Écarts de cash importants (ex: > 50 000 FCFA)
    const largeGaps = await db.select({
      id: cashReceipts.id,
      stationName: stations.name,
      gap: cashReceipts.gap,
      receivedAt: cashReceipts.receivedAt
    })
    .from(cashReceipts)
    .innerJoin(shifts, eq(cashReceipts.shiftId, shifts.id))
    .innerJoin(stations, eq(shifts.stationId, stations.id))
    .where(sql`ABS(CAST(${cashReceipts.gap} AS NUMERIC)) > 50000`)
    .orderBy(desc(cashReceipts.receivedAt))
    .limit(5);

    const notifications = [
      ...lowStocks.map(s => ({
        id: `stock-${s.stationName}-${s.fuelType}-${Date.now()}`,
        type: "STOCK_LOW",
        title: "Stock Critique",
        message: `Niveau bas à ${s.stationName} (${s.fuelType}): ${parseFloat(s.currentStock).toLocaleString()}L restants.`,
        severity: "CRITICAL",
        createdAt: new Date()
      })),
      ...recentAnomalies.map(a => ({
        id: a.id,
        type: "ANOMALY",
        title: `Anomalie ${a.severity}`,
        message: `${a.station.name}: ${a.description}`,
        severity: a.severity,
        createdAt: a.detectedAt
      })),
      ...largeGaps.map(g => ({
        id: g.id,
        type: "CASH_GAP",
        title: "Écart de Caisse Important",
        message: `${g.stationName}: Écart de ${parseFloat(g.gap).toLocaleString()} FCFA détecté.`,
        severity: "HIGH",
        createdAt: g.receivedAt
      }))
    ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    return notifications;
  } catch (error) {
    console.error("Error fetching PDG notifications:", error);
    return [];
  }
}

export async function getReportsData() {
  try {
    const reports = await db.query.auditReports.findMany({
      orderBy: [desc(auditReports.createdAt)],
      limit: 10
    });

    // Calcul de rentabilité globale (simplifié)
    const totalSales = await db.select({ value: sql<string>`sum(amount)` }).from(meterReadings);
    const totalExp = await db.select({ value: sql<string>`sum(amount)` }).from(expenses);

    return {
      archivedReports: reports,
      globalPerformance: {
        sales: parseFloat(totalSales[0]?.value || "0"),
        expenses: parseFloat(totalExp[0]?.value || "0"),
        margin: parseFloat(totalSales[0]?.value || "0") - parseFloat(totalExp[0]?.value || "0")
      }
    };
  } catch (error) {
    console.error("Error fetching reports data:", error);
    throw new Error("Failed to fetch reports");
  }
}

export async function getPersonnelData() {
  try {
    const allUsers = await db.query.users.findMany({
      with: {
        station: true
      }
    });

    const totalStationsRes = await db.select({ count: sql<number>`count(*)` }).from(stations);
    const totalStations = Number(totalStationsRes[0]?.count || 0);

    const activeManagers = allUsers.filter(u => u.role === "GERANT" && u.status === "ACTIVE").length;
    const controllers = allUsers.filter(u => u.role === "CONTROLEUR").length;
    const pompistes = allUsers.filter(u => u.role === "POMPISTE").length;

    return {
      users: allUsers,
      stats: {
        activeManagers,
        totalStations,
        controllers,
        pompistes
      }
    };
  } catch (error) {
    console.error("Error fetching personnel data:", error);
    throw new Error("Failed to fetch personnel data");
  }
}

export async function getStationDetailsForPdg(stationId: string) {
  try {
    // 1. Infos de base de la station
    const station = await db.query.stations.findFirst({
      where: eq(stations.id, stationId),
    });

    if (!station) return null;

    // 2. Statistiques de ventes (CA et Volume)
    const salesRes = await db.select({
      totalAmount: sql<string>`sum(${meterReadings.amount})`,
      totalLiters: sql<string>`sum(${meterReadings.litersSold})`
    })
    .from(meterReadings)
    .innerJoin(shifts, eq(meterReadings.shiftId, shifts.id))
    .where(eq(shifts.stationId, stationId));

    // 3. Anomalies non résolues
    const unresolvedAnomalies = await db.select({
      count: sql<number>`count(*)`
    })
    .from(anomalies)
    .where(and(eq(anomalies.stationId, stationId), eq(anomalies.status, "NEW")));

    // 4. Effectif (Gérant et Pompistes)
    // On récupère ceux de la station + les gérants de la compagnie qui pourraient superviser
    const staff = await db.query.users.findMany({
      where: or(
        eq(users.stationId, stationId),
        and(eq(users.companyId, station.companyId), eq(users.role, "GERANT"))
      ),
    });

    // 5. État des Cuves
    const stationTanks = await db.query.tanks.findMany({
      where: eq(tanks.stationId, stationId),
    });

    // 6. Performance Quotidienne (30 derniers jours)
    const dailyPerformance = await db.select({
      date: sql<string>`DATE_TRUNC('day', ${meterReadings.createdAt})`,
      amount: sql<string>`SUM(${meterReadings.amount})`,
      liters: sql<string>`SUM(${meterReadings.litersSold})`
    })
    .from(meterReadings)
    .innerJoin(shifts, eq(meterReadings.shiftId, shifts.id))
    .where(and(
      eq(shifts.stationId, stationId),
      sql`${meterReadings.createdAt} > NOW() - INTERVAL '30 days'`
    ))
    .groupBy(sql`DATE_TRUNC('day', ${meterReadings.createdAt})`)
    .orderBy(sql`DATE_TRUNC('day', ${meterReadings.createdAt})`);

    // 7. Dernières Activités (Clôtures, Réceptions, Alertes)
    // On va mixer plusieurs sources pour les activités
    const recentShifts = await db.query.shifts.findMany({
      where: eq(shifts.stationId, stationId),
      orderBy: [desc(shifts.endTime)],
      limit: 5,
      with: {
        pompiste: true
      }
    });

    const recentDeliveries = await db.query.deliveries.findMany({
      where: eq(deliveries.stationId, stationId),
      orderBy: [desc(deliveries.receivedAt)],
      limit: 5,
      with: {
        tank: true
      }
    });

    const recentStationAnomalies = await db.query.anomalies.findMany({
      where: eq(anomalies.stationId, stationId),
      orderBy: [desc(anomalies.detectedAt)],
      limit: 5
    });

    return {
      station,
      stats: {
        totalCA: parseFloat(salesRes[0]?.totalAmount || "0"),
        totalVolume: parseFloat(salesRes[0]?.totalLiters || "0"),
        unresolvedAnomalies: Number(unresolvedAnomalies[0]?.count || 0),
        staffCount: staff.length
      },
      staff,
      tanks: stationTanks,
      performance: dailyPerformance.map(d => ({
        date: d.date,
        amount: parseFloat(d.amount),
        liters: parseFloat(d.liters)
      })),
      activities: [
        ...recentShifts.map(s => ({
          type: "SHIFT",
          title: `Clôture de shift - ${s.pompiste?.name || 'Pompiste'}`,
          time: s.endTime,
          detail: `Montant: ${parseFloat(s.totalAmountCalculated || "0").toLocaleString()} FCFA`,
          status: "success"
        })),
        ...recentDeliveries.map(d => ({
          type: "DELIVERY",
          title: `Réception carburant (${(d as any).tank?.fuelType || '?'})`,
          time: d.receivedAt,
          detail: `${d.quantityReceived}L dépotés`,
          status: "info"
        })),
        ...recentStationAnomalies.map(a => ({
          type: "ANOMALY",
          title: `Anomalie ${a.type}`,
          time: a.detectedAt,
          detail: a.description,
          status: a.severity === 'CRITICAL' || a.severity === 'HIGH' ? "warning" : "info"
        }))
      ].sort((a, b) => new Date(b.time || 0).getTime() - new Date(a.time || 0).getTime()).slice(0, 10)
    };
  } catch (error) {
    console.error("Error fetching station details:", error);
    throw new Error("Failed to fetch station details");
  }
}

