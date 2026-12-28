"use server";

import { db } from "@/db";
import {
  companies,
  companySettings,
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
  auditReports,
} from "@/db/schema";
import { sql, eq, and, desc, or, inArray } from "drizzle-orm";
import { requireTenantUser } from "@/lib/tenant-security";
import { revalidatePath } from "next/cache";
import {
  convertFromXof,
  convertToXof,
  getCompanyCurrencyConfig,
} from "@/lib/company-currency";
import { formatCompanyCurrency } from "@/lib/currency-shared";
import { safeJSON } from "@/lib/utils";

const DEFAULT_EXPENSE_APPROVAL_THRESHOLD = "500000";
const DEFAULT_CASH_GAP_ALERT_THRESHOLD = "25000";
async function requirePdgCompanyId() {
  const user = await requireTenantUser(["PDG"], "Accès réservé au dirigeant de l'entreprise.");
  return user.companyId;
}

async function getCompanyStationIds(companyId: string) {
  const companyStations = await db.select({ id: stations.id })
    .from(stations)
    .where(eq(stations.companyId, companyId));
  return companyStations.map((station) => station.id);
}

export async function getPdgCompanySettings() {
  try {
    const companyId = await requirePdgCompanyId();
    const [[company], [settings]] = await Promise.all([
      db.select({
        name: companies.name,
        nif: companies.nif,
        address: companies.address,
      })
        .from(companies)
        .where(eq(companies.id, companyId))
        .limit(1),
      db.select({
        expenseApprovalThreshold: companySettings.expenseApprovalThreshold,
        cashGapAlertThreshold: companySettings.cashGapAlertThreshold,
      })
        .from(companySettings)
        .where(eq(companySettings.companyId, companyId))
        .limit(1),
    ]);
    if (!company) return safeJSON({ success: false, error: "Entreprise introuvable." });

    const currencyConfig = await getCompanyCurrencyConfig(companyId);

    return safeJSON({
      success: true,
      data: {
        ...company,
        currency: "FCFA",
        expenseApprovalThreshold: String(Number(convertFromXof(
          Number(settings?.expenseApprovalThreshold || DEFAULT_EXPENSE_APPROVAL_THRESHOLD),
          "FCFA",
          currencyConfig.rates,
        ).toFixed(2))),
        cashGapAlertThreshold: String(Number(convertFromXof(
          Number(settings?.cashGapAlertThreshold || DEFAULT_CASH_GAP_ALERT_THRESHOLD),
          "FCFA",
          currencyConfig.rates,
        ).toFixed(2))),
      }
    });
  } catch (error) {
    console.error("Error fetching PDG company settings:", error);
    return safeJSON({ success: false, error: "Impossible de charger les paramètres de l'entreprise." });
  }
}

export async function updatePdgCompanySettings(input: {
  name: string;
  nif: string;
  address: string;
  currency: string;
  expenseApprovalThreshold: string;
  cashGapAlertThreshold: string;
}) {
  try {
    const companyId = await requirePdgCompanyId();
    if (!input || typeof input !== "object") {
      return safeJSON({ success: false as const, error: "Les paramètres reçus sont invalides." });
    }

    const name = typeof input.name === "string" ? input.name.trim() : "";
    const nif = typeof input.nif === "string" ? input.nif.trim() : "";
    const address = typeof input.address === "string" ? input.address.trim() : "";
    const currency = typeof input.currency === "string" ? input.currency.trim().toUpperCase() : "";
    const expenseThreshold = typeof input.expenseApprovalThreshold === "string"
      ? input.expenseApprovalThreshold.trim()
      : "";
    const cashGapThreshold = typeof input.cashGapAlertThreshold === "string"
      ? input.cashGapAlertThreshold.trim()
      : "";

    if (!name || name.length > 120 || nif.length > 80 || address.length > 300) {
      return safeJSON({ success: false as const, error: "Vérifiez le nom, le NIF et l'adresse de l'entreprise." });
    }
    if (currency !== "FCFA") {
      return safeJSON({ success: false as const, error: "La devise choisie n'est pas prise en charge." });
    }
    if (!/^\d{1,15}(?:\.\d{1,2})?$/.test(expenseThreshold) || !/^\d{1,15}(?:\.\d{1,2})?$/.test(cashGapThreshold)) {
      return safeJSON({ success: false as const, error: "Les seuils doivent être des montants positifs ou nuls avec deux décimales au maximum." });
    }

    const currencyConfig = await getCompanyCurrencyConfig(companyId);
    const expenseThresholdXof = convertToXof(Number(expenseThreshold), "FCFA", currencyConfig.rates);
    const cashGapThresholdXof = convertToXof(Number(cashGapThreshold), "FCFA", currencyConfig.rates);

    await db.transaction(async (tx) => {
      const [company] = await tx.select({ id: companies.id })
        .from(companies)
        .where(eq(companies.id, companyId))
        .for("update")
        .limit(1);
      if (!company) return { success: false, error: "Entreprise introuvable." };

      await tx.update(companies)
        .set({
          name,
          nif: nif || null,
          address: address || null,
        })
        .where(eq(companies.id, companyId));

      await tx.insert(companySettings).values({
        companyId,
        currency,
        expenseApprovalThreshold: String(expenseThresholdXof),
        cashGapAlertThreshold: String(cashGapThresholdXof),
        updatedAt: new Date(),
      }).onConflictDoUpdate({
        target: companySettings.companyId,
        set: {
          currency,
          expenseApprovalThreshold: String(expenseThresholdXof),
          cashGapAlertThreshold: String(cashGapThresholdXof),
          updatedAt: new Date(),
        },
      });
    });

    revalidatePath("/pdg/settings");
    revalidatePath("/pdg/approvals");
    revalidatePath("/pdg/dashboard");
    return safeJSON({
      success: true as const,
      data: {
        name,
        nif,
        address,
        currency,
        expenseApprovalThreshold: expenseThreshold,
        cashGapAlertThreshold: cashGapThreshold,
      },
    });
  } catch (error) {
    console.error("Error updating PDG company settings:", error);
    return safeJSON({ success: false as const, error: "Impossible d'enregistrer les paramètres de l'entreprise." });
  }
}

export async function updateStation(stationId: string, data: { name: string; location: string }) {
  try {
    const companyId = await requirePdgCompanyId();
    const [updated] = await db.update(stations)
      .set({
        name: data.name.trim(),
        location: data.location.trim(),
      })
      .where(and(
        eq(stations.id, stationId),
        eq(stations.companyId, companyId)
      ))
      .returning();

    if (!updated) {
      return safeJSON({ success: false, error: "Station introuvable ou accès refusé." });
    }

    revalidatePath("/pdg/stations");
    revalidatePath(`/pdg/stations/${stationId}`);
    return safeJSON({ success: true });
  } catch (error) {
    console.error("Error updating station:", error);
    return safeJSON({ success: false, error: "Erreur lors de la mise à jour de la station." });
  }
}

export async function getPdgDashboardStats() {
  try {
    const companyId = await requirePdgCompanyId();
    // 1. Chiffre d'Affaires Global (depuis les relevés d'index) - CA Théorique
    const salesRes = await db.select({
      totalAmount: sql<string>`sum(${meterReadings.amount})`,
      totalLiters: sql<string>`sum(${meterReadings.litersSold})`
    })
      .from(meterReadings)
      .innerJoin(shifts, eq(meterReadings.shiftId, shifts.id))
      .innerJoin(stations, eq(shifts.stationId, stations.id))
      .where(eq(stations.companyId, companyId));

    const totalTheoretical = parseFloat(salesRes[0]?.totalAmount || "0");
    const totalVolume = parseFloat(salesRes[0]?.totalLiters || "0");

    // 2. Écart Global et CA Réel (depuis les réceptions de cash)
    const [gapRes] = await db.select({
      totalGap: sql<string>`sum(${cashReceipts.gap})`,
      totalReceived: sql<string>`sum(${cashReceipts.amountReceived})`,
      totalExpectedOfReceived: sql<string>`sum(${cashReceipts.amountExpected})`
    })
      .from(cashReceipts)
      .innerJoin(shifts, eq(cashReceipts.shiftId, shifts.id))
      .innerJoin(stations, eq(shifts.stationId, stations.id))
      .where(eq(stations.companyId, companyId));

    const totalGap = parseFloat(gapRes?.totalGap || "0");
    const totalReceived = parseFloat(gapRes?.totalReceived || "0");
    const totalExpectedOfReceived = parseFloat(gapRes?.totalExpectedOfReceived || "0");

    // 3. Calcul du reste à encaisser (Théorique - Ce qui a été traité en caisse)
    const totalPending = Math.max(0, totalTheoretical - totalExpectedOfReceived);

    // 4. Nombre de Stations
    const stationsRes = await db.select({
      count: sql<number>`count(*)`
    }).from(stations).where(eq(stations.companyId, companyId));

    const stationCount = Number(stationsRes[0]?.count || 0);

    // 5. Dernières approbations en attente
    const pendingApprovalsRaw = await db
      .select({
        approval: approvalRequests,
        station: stations,
        requester: users,
      })
      .from(approvalRequests)
      .leftJoin(stations, eq(approvalRequests.stationId, stations.id))
      .leftJoin(users, eq(approvalRequests.requesterId, users.id))
      .where(and(
        eq(approvalRequests.companyId, companyId),
        eq(approvalRequests.status, "PENDING"),
      ))
      .orderBy(desc(approvalRequests.createdAt))
      .limit(5);

    const pendingApprovals = pendingApprovalsRaw.map(row => ({
      ...row.approval,
      station: row.station,
      requester: row.requester
    }));

    // 6. Quotas et Budgets (Objectifs mensuels)
    const currentMonth = new Date().getMonth() + 1;
    const currentYear = new Date().getFullYear();
    const budgets = await db.select({
      category: stationBudgets.category,
      totalPlanned: sql<string>`sum(${stationBudgets.amountPlanned})`
    })
      .from(stationBudgets)
      .innerJoin(stations, eq(stationBudgets.stationId, stations.id))
      .where(and(
        eq(stations.companyId, companyId),
        eq(stationBudgets.month, currentMonth),
        eq(stationBudgets.year, currentYear)
      ))
      .groupBy(stationBudgets.category);

    return safeJSON({
      success: true,
      data: {
        stats: {
          totalCA: totalTheoretical,
          totalReceived: totalReceived,
          totalPending: totalPending,
          totalVolume: totalVolume,
          totalGap: totalGap,
          activeStations: stationCount,
        },
        pendingApprovals: pendingApprovals.map((app) => ({
          ...app,
          createdAt: app.createdAt.toISOString(),
          decidedAt: app.decidedAt?.toISOString() || null,
          station: app.station ? { ...app.station, createdAt: app.station.createdAt.toISOString() } : null,
          requester: app.requester ? { ...app.requester, createdAt: app.requester.createdAt.toISOString() } : null,
        })),
        budgets: budgets.map(b => ({
          category: b.category,
          planned: parseFloat(b.totalPlanned)
        }))
      }
    });
  } catch (error) {
    console.error("Error fetching PDG dashboard stats:", error);
    return safeJSON({ success: false, error: "Impossible de charger les statistiques du tableau de bord" });
  }
}

export async function getStationsPerformance() {
  const companyId = await requirePdgCompanyId();
  try {
    const theoreticalRes = await db.select({
      id: stations.id,
      name: stations.name,
      location: stations.location,
      totalTheoretical: sql<string>`COALESCE(SUM(${meterReadings.amount}), 0)`,
      totalLiters: sql<string>`COALESCE(SUM(${meterReadings.litersSold}), 0)`,
    })
    .from(stations)
    .leftJoin(shifts, eq(stations.id, shifts.stationId))
    .leftJoin(meterReadings, eq(shifts.id, meterReadings.shiftId))
    .where(eq(stations.companyId, companyId))
    .groupBy(stations.id, stations.name, stations.location);

    const receivedRes = await db.select({
      id: stations.id,
      totalReceived: sql<string>`COALESCE(SUM(${cashReceipts.amountReceived}), 0)`,
      totalGap: sql<string>`COALESCE(SUM(${cashReceipts.gap}), 0)`,
    })
    .from(stations)
    .leftJoin(shifts, eq(stations.id, shifts.stationId))
    .leftJoin(cashReceipts, eq(shifts.id, cashReceipts.shiftId))
    .where(eq(stations.companyId, companyId))
    .groupBy(stations.id);

    const expensesRes = await db.select({
      id: stations.id,
      totalExpenses: sql<string>`COALESCE(SUM(${expenses.amount}), 0)`,
    })
    .from(stations)
    .leftJoin(expenses, eq(stations.id, expenses.stationId))
    .where(eq(stations.companyId, companyId))
    .groupBy(stations.id);

    // Nouveau : Calcul des COGS (Coût des marchandises vendues) basés sur les livraisons
    const cogsRes = await db.select({
      id: stations.id,
      totalCogs: sql<string>`COALESCE(SUM(${deliveries.quantityReceived} * ${deliveries.unitPrice}), 0)`,
    })
    .from(stations)
    .leftJoin(deliveries, eq(stations.id, deliveries.stationId))
    .where(eq(stations.companyId, companyId))
    .groupBy(stations.id);

    const anomaliesRes = await db.select({
      id: stations.id,
      count: sql<number>`count(${anomalies.id})`,
    })
    .from(stations)
    .leftJoin(anomalies, and(eq(stations.id, anomalies.stationId), eq(anomalies.status, "NEW")))
    .where(eq(stations.companyId, companyId))
    .groupBy(stations.id);

    // Remplacement de db.query.users.findMany par db.select
    const stationManagers = await db
      .select()
      .from(users)
      .where(and(eq(users.companyId, companyId), eq(users.role, "GERANT")));

    // Récupérer le niveau de stock moyen par station
    const tankStocks = await db.select({
      stationId: tanks.stationId,
      avgStockPercent: sql<string>`AVG(CAST(current_stock AS NUMERIC) / CAST(capacity AS NUMERIC) * 100)`
    })
    .from(tanks)
    .innerJoin(stations, eq(tanks.stationId, stations.id))
    .where(eq(stations.companyId, companyId))
    .groupBy(tanks.stationId);

    const performance = theoreticalRes.map(t => {
      const r = receivedRes.find(res => res.id === t.id);
      const e = expensesRes.find(res => res.id === t.id);
      const c = cogsRes.find(res => res.id === t.id);
      const a = anomaliesRes.find(res => res.id === t.id);
      const manager = stationManagers.find(m => m.stationId === t.id);
      const stock = tankStocks.find(ts => ts.stationId === t.id);

      const theoreticalCA = parseFloat(t.totalTheoretical);
      const totalExpenses = parseFloat(e?.totalExpenses || "0");
      const totalCogs = parseFloat(c?.totalCogs || "0");

      return {
        id: t.id,
        name: t.name,
        location: t.location,
        theoreticalCA,
        receivedCA: parseFloat(r?.totalReceived || "0"),
        gap: parseFloat(r?.totalGap || "0"),
        expenses: totalExpenses,
        cogs: totalCogs,
        margin: theoreticalCA - totalExpenses - totalCogs,
        litersSold: parseFloat(t.totalLiters),
        unresolvedAnomalies: Number(a?.count || 0),
        managerName: manager?.name || "Non assigné",
        manager: manager ? { ...manager, createdAt: manager.createdAt.toISOString() } : null,
        stockLevel: parseFloat(stock?.avgStockPercent || "0"),
        status: "ACTIVE"
      };
    });

    return safeJSON({ success: true, data: performance });
  } catch (error) {
    console.error("Error fetching stations performance:", error);
    return safeJSON({ success: false, error: "Failed to fetch stations data" });
  }
}

export async function getPendingApprovals() {
  try {
    const companyId = await requirePdgCompanyId();
    const resultsRaw = await db
      .select({
        approval: approvalRequests,
        station: stations,
        requester: users,
      })
      .from(approvalRequests)
      .leftJoin(stations, eq(approvalRequests.stationId, stations.id))
      .leftJoin(users, eq(approvalRequests.requesterId, users.id))
      .where(and(
        eq(approvalRequests.companyId, companyId),
        eq(approvalRequests.status, "PENDING"),
      ))
      .orderBy(desc(approvalRequests.createdAt));

    const results = resultsRaw.map((row) => ({
      ...row.approval,
      createdAt: row.approval.createdAt.toISOString(),
      decidedAt: row.approval.decidedAt?.toISOString() || null,
      station: row.station ? { ...row.station, createdAt: row.station.createdAt.toISOString() } : null,
      requester: row.requester ? { ...row.requester, createdAt: row.requester.createdAt.toISOString() } : null,
    }));

    return safeJSON({ success: true, data: results });
  } catch (error) {
    console.error("Error fetching pending approvals:", error);
    return safeJSON({ success: false, error: "Impossible de charger les demandes d'approbation." });
  }
}

export async function decideApproval(id: string, status: "APPROVED" | "REJECTED", note?: string) {
  const companyId = await requirePdgCompanyId();
  if (status !== "APPROVED" && status !== "REJECTED") {
    return safeJSON({ success: false, error: "Décision invalide." });
  }

  try {
    const updated = await db.transaction(async (tx) => {
      const [request] = await tx.select({
        id: approvalRequests.id,
        type: approvalRequests.type,
        stationId: approvalRequests.stationId,
        requesterId: approvalRequests.requesterId,
        title: approvalRequests.title,
        description: approvalRequests.description,
        amount: approvalRequests.amount,
        relatedObjectId: approvalRequests.relatedObjectId,
      })
        .from(approvalRequests)
        .where(and(
          eq(approvalRequests.id, id),
          eq(approvalRequests.companyId, companyId),
          eq(approvalRequests.status, "PENDING"),
        ))
        .for("update")
        .limit(1);
      if (!request) return false;

      let relatedObjectId = request.relatedObjectId;
      if (request.type === "EXPENSE" && status === "APPROVED") {
        const categories = [
          "PETITES_DEPENSES",
          "ENTRETIEN",
          "FOURNITURES",
          "CONSOMMABLES",
          "REPARATION_URGENTE",
          "AUTRE",
        ];
        if (!categories.includes(request.title) || !request.amount) {
          return { success: false, error: "Les informations de la dépense en attente sont invalides." };
        }

        const [station] = await tx.select({ id: stations.id })
          .from(stations)
          .where(and(
            eq(stations.id, request.stationId),
            eq(stations.companyId, companyId),
          ))
          .limit(1);
        const [requester] = await tx.select({ id: users.id })
          .from(users)
          .where(and(
            eq(users.id, request.requesterId),
            eq(users.companyId, companyId),
            eq(users.role, "GERANT"),
          ))
          .limit(1);
        if (!station || !requester) {
          return { success: false, error: "La station ou le gérant de cette demande n'appartient plus à l'entreprise." };
        }

        const [expense] = await tx.insert(expenses).values({
          stationId: request.stationId,
          recordedById: request.requesterId,
          category: request.title,
          description: request.description,
          amount: request.amount,
          date: new Date(),
        }).returning({ id: expenses.id });
        relatedObjectId = expense.id;
      }

      await tx.update(approvalRequests)
        .set({
          status,
          decisionNote: note,
          decidedAt: new Date(),
          relatedObjectId,
        })
        .where(and(
          eq(approvalRequests.id, request.id),
          eq(approvalRequests.companyId, companyId),
          eq(approvalRequests.status, "PENDING"),
        ));
      return true;
    });

    if (!updated) {
      return safeJSON({ success: false, error: "Demande introuvable pour votre entreprise." });
    }

    revalidatePath("/pdg/approvals");
    revalidatePath("/pdg/expenses");
    revalidatePath("/controleur/expenses");
    revalidatePath("/gerant/expenses");
    return safeJSON({ success: true });
  } catch (error) {
    console.error("Error deciding approval:", error);
    return safeJSON({ success: false, error: "Erreur lors de la décision" });
  }
}

export async function getGlobalStockStatus() {
  try {
    const companyId = await requirePdgCompanyId();
    const stationIds = await getCompanyStationIds(companyId);

    const stockRes = await db.select({
      fuelType: tanks.fuelType,
      totalStock: sql<string>`sum(current_stock)`,
      totalCapacity: sql<string>`sum(capacity)`,
      stationCount: sql<number>`count(distinct station_id)`
    })
      .from(tanks)
      .innerJoin(stations, eq(tanks.stationId, stations.id))
      .where(eq(stations.companyId, companyId))
      .groupBy(tanks.fuelType);

    const recentDeliveriesRaw = stationIds.length
      ? await db
          .select({
            delivery: deliveries,
            station: stations,
            supplier: suppliers,
          })
          .from(deliveries)
          .leftJoin(stations, eq(deliveries.stationId, stations.id))
          .leftJoin(suppliers, eq(deliveries.supplierId, suppliers.id))
          .where(inArray(deliveries.stationId, stationIds))
          .orderBy(desc(deliveries.receivedAt))
          .limit(10)
      : [];

    const recentDeliveries = recentDeliveriesRaw.map((row) => ({
      ...row.delivery,
      receivedAt: row.delivery.receivedAt.toISOString(),
      station: row.station ? { ...row.station, createdAt: row.station.createdAt.toISOString() } : null,
      supplier: row.supplier ? { ...row.supplier } : null,
    }));

    const anomaliesResRaw = await db
      .select({
        anomaly: anomalies,
        station: stations,
      })
      .from(anomalies)
      .leftJoin(stations, eq(anomalies.stationId, stations.id))
      .where(and(
        eq(anomalies.companyId, companyId),
        eq(anomalies.status, "NEW"),
        sql`${anomalies.severity} IN ('HIGH', 'CRITICAL')`
      ))
      .orderBy(desc(anomalies.detectedAt))
      .limit(5);

    const criticalAnomalies = anomaliesResRaw.map((row) => ({
      ...row.anomaly,
      detectedAt: row.anomaly.detectedAt.toISOString(),
      resolvedAt: row.anomaly.resolvedAt?.toISOString() || null,
      station: row.station ? { ...row.station, createdAt: row.station.createdAt.toISOString() } : null,
    }));

    return safeJSON({
      success: true,
      data: {
        stockSummary: stockRes.map((s) => ({
          type: s.fuelType,
          total: parseFloat(s.totalStock),
          capacity: parseFloat(s.totalCapacity),
          stations: s.stationCount,
          status: parseFloat(s.totalStock) / parseFloat(s.totalCapacity) < 0.2 ? "LOW" : "OK",
        })),
        recentDeliveries,
        criticalAnomalies,
      }
    });
  } catch (error) {
    console.error("Error fetching global stock:", error);
    return safeJSON({ success: false, error: "Impossible de charger l'état des stocks." });
  }
}

export async function getFinancesData() {
  try {
    const companyId = await requirePdgCompanyId();
    const stationIds = await getCompanyStationIds(companyId);

    const allExpensesRaw = stationIds.length
      ? await db
          .select({
            expense: expenses,
            station: stations,
          })
          .from(expenses)
          .leftJoin(stations, eq(expenses.stationId, stations.id))
          .where(inArray(expenses.stationId, stationIds))
          .orderBy(desc(expenses.date))
      : [];

    const allExpenses = allExpensesRaw.map(row => ({
      ...row.expense,
      date: row.expense.date.toISOString(),
      station: row.station ? { ...row.station, createdAt: row.station.createdAt.toISOString() } : null,
    }));

    const totalExpenses = allExpenses.reduce((acc, exp) => acc + parseFloat(exp.amount), 0);

    // Récupérer les budgets
    const allBudgets = await db.select({
      totalPlanned: sql<string>`sum(amount_planned)`
    })
      .from(stationBudgets)
      .innerJoin(stations, eq(stationBudgets.stationId, stations.id))
      .where(eq(stations.companyId, companyId));

    const totalPlanned = parseFloat(allBudgets[0]?.totalPlanned || "0");

    return safeJSON({
      success: true,
      data: {
        expenses: allExpenses,
        stats: {
          totalExpenses,
          totalPlanned,
          remainingBudget: totalPlanned - totalExpenses,
          pendingAmount: 0,
        },
      }
    });
  } catch (error) {
    console.error("Error fetching finances:", error);
    return safeJSON({ success: false, error: "Impossible de charger les données financières." });
  }
}

export async function getSalesData() {
  try {
    const companyId = await requirePdgCompanyId();
    const salesByStation = await db.select({
      stationId: stations.id,
      stationName: stations.name,
      totalVolume: sql<string>`COALESCE(SUM(${meterReadings.litersSold}), 0)`,
      totalAmount: sql<string>`COALESCE(SUM(${meterReadings.amount}), 0)`,
    })
    .from(stations)
    .leftJoin(shifts, eq(stations.id, shifts.stationId))
    .leftJoin(meterReadings, eq(shifts.id, meterReadings.shiftId))
    .where(eq(stations.companyId, companyId))
    .groupBy(stations.id, stations.name);

    const globalStats = await db.select({
      totalVolume: sql<string>`COALESCE(SUM(liters_sold), 0)`,
      totalAmount: sql<string>`COALESCE(SUM(amount), 0)`,
    })
      .from(meterReadings)
      .innerJoin(shifts, eq(meterReadings.shiftId, shifts.id))
      .innerJoin(stations, eq(shifts.stationId, stations.id))
      .where(eq(stations.companyId, companyId));

    return safeJSON({
      success: true,
      data: {
        salesByStation: salesByStation.map(s => ({
          ...s,
          totalVolume: parseFloat(s.totalVolume),
          totalAmount: parseFloat(s.totalAmount)
        })),
        global: {
          totalVolume: parseFloat(globalStats[0]?.totalVolume || "0"),
          totalAmount: parseFloat(globalStats[0]?.totalAmount || "0"),
        }
      }
    });
  } catch (error) {
    console.error("Error fetching sales data:", error);
    return safeJSON({ success: false, error: "Impossible de charger les données de ventes." });
  }
}

export async function getGlobalTrends() {
  try {
    const companyId = await requirePdgCompanyId();
    // Agrégation par jour sur les 30 derniers jours
    const last30Days = await db.select({
      date: sql<string>`DATE_TRUNC('day', ${meterReadings.createdAt})`,
      amount: sql<string>`SUM(${meterReadings.amount})`,
      liters: sql<string>`SUM(${meterReadings.litersSold})`
    })
    .from(meterReadings)
    .innerJoin(shifts, eq(meterReadings.shiftId, shifts.id))
    .innerJoin(stations, eq(shifts.stationId, stations.id))
    .where(and(
      eq(stations.companyId, companyId),
      sql`${meterReadings.createdAt} > NOW() - INTERVAL '30 days'`,
    ))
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
    .where(and(
      eq(stations.companyId, companyId),
      sql`${meterReadings.createdAt} > NOW() - INTERVAL '7 days'`,
    ))
    .groupBy(stations.id, stations.name, sql`DATE_TRUNC('day', ${meterReadings.createdAt})`)
    .orderBy(sql`DATE_TRUNC('day', ${meterReadings.createdAt})`);

    return safeJSON({
      success: true,
      data: {
        daily: last30Days.map((d) => ({
          date: d.date instanceof Date ? d.date.toISOString() : d.date,
          amount: parseFloat(d.amount),
          liters: parseFloat(d.liters),
        })),
        byStation: stationTrends.map((s) => ({
          station: s.stationName,
          date: s.date instanceof Date ? s.date.toISOString() : s.date,
          amount: parseFloat(s.amount),
        })),
      }
    });
  } catch (error) {
    console.error("Error fetching global trends:", error);
    return safeJSON({ success: false, error: "Impossible de charger les tendances." });
  }
}

export async function getPdgNotifications() {
  try {
    const companyId = await requirePdgCompanyId();
    const currencyConfig = await getCompanyCurrencyConfig(companyId);
    const [companyPreferences] = await db.select({
      cashGapAlertThreshold: companySettings.cashGapAlertThreshold,
    })
      .from(companySettings)
      .where(eq(companySettings.companyId, companyId))
      .limit(1);
    const cashGapThreshold = companyPreferences?.cashGapAlertThreshold || DEFAULT_CASH_GAP_ALERT_THRESHOLD;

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
    .where(and(
      eq(stations.companyId, companyId),
      sql`CAST(${tanks.currentStock} AS NUMERIC) < CAST(${tanks.alertThreshold} AS NUMERIC)`,
    ));

    // 2. Anomalies critiques récentes
    const recentAnomaliesRaw = await db
      .select({
        anomaly: anomalies,
        station: stations,
      })
      .from(anomalies)
      .leftJoin(stations, eq(anomalies.stationId, stations.id))
      .where(and(
        eq(anomalies.companyId, companyId),
        eq(anomalies.status, "NEW"),
        sql`${anomalies.severity} IN ('HIGH', 'CRITICAL')`
      ))
      .orderBy(desc(anomalies.detectedAt))
      .limit(10);

    // 3. Écarts de cash importants
    const largeGaps = await db.select({
      id: cashReceipts.id,
      stationName: stations.name,
      gap: cashReceipts.gap,
      receivedAt: cashReceipts.receivedAt
    })
    .from(cashReceipts)
    .innerJoin(shifts, eq(cashReceipts.shiftId, shifts.id))
    .innerJoin(stations, eq(shifts.stationId, stations.id))
    .where(and(
      eq(stations.companyId, companyId),
      sql`ABS(CAST(${cashReceipts.gap} AS NUMERIC)) >= CAST(${cashGapThreshold} AS NUMERIC)`,
    ))
    .orderBy(desc(cashReceipts.receivedAt))
    .limit(5);

    const notifications = [
      ...lowStocks.map((s) => ({
        id: `stock-${s.stationName}-${s.fuelType}-${Date.now()}`,
        type: "STOCK_LOW",
        title: "Stock Critique",
        message: `Niveau bas à ${s.stationName} (${s.fuelType}): ${parseFloat(s.currentStock).toLocaleString()}L restants.`,
        severity: "CRITICAL",
        createdAt: new Date().toISOString(),
      })),
      ...recentAnomaliesRaw.map((row) => ({
        id: row.anomaly.id,
        type: "ANOMALY",
        title: `Anomalie ${row.anomaly.severity}`,
        message: `${row.station?.name || "Station inconnue"}: ${row.anomaly.description}`,
        severity: row.anomaly.severity,
        createdAt: row.anomaly.detectedAt.toISOString(),
      })),
      ...largeGaps.map((g) => ({
        id: g.id,
        type: "CASH_GAP",
        title: "Écart de Caisse Important",
        message: `${g.stationName}: Écart de ${formatCompanyCurrency(g.gap, currencyConfig.currency, currencyConfig.rates)} détecté.`,
        severity: "HIGH",
        createdAt: g.receivedAt.toISOString(),
      })),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return safeJSON({ success: true, data: notifications });
  } catch (error) {
    console.error("Error fetching PDG notifications:", error);
    return safeJSON({ success: false, error: "Impossible de charger les notifications." });
  }
}

export async function getReportsData() {
  try {
    const companyId = await requirePdgCompanyId();
    const reports = await db
      .select()
      .from(auditReports)
      .where(eq(auditReports.companyId, companyId))
      .orderBy(desc(auditReports.createdAt))
      .limit(10);

    // Calcul de rentabilité globale (simplifié)
    const totalSales = await db.select({
      value: sql<string>`sum(${meterReadings.amount})`
    })
      .from(meterReadings)
      .innerJoin(shifts, eq(meterReadings.shiftId, shifts.id))
      .innerJoin(stations, eq(shifts.stationId, stations.id))
      .where(eq(stations.companyId, companyId));
    const totalExp = await db.select({
      value: sql<string>`sum(${expenses.amount})`
    })
      .from(expenses)
      .innerJoin(stations, eq(expenses.stationId, stations.id))
      .where(eq(stations.companyId, companyId));

    return safeJSON({
      success: true,
      data: {
        archivedReports: reports.map((r) => ({
          ...r,
          periodStart: r.periodStart.toISOString(),
          periodEnd: r.periodEnd.toISOString(),
          createdAt: r.createdAt.toISOString(),
        })),
        globalPerformance: {
          sales: parseFloat(totalSales[0]?.value || "0"),
          expenses: parseFloat(totalExp[0]?.value || "0"),
          margin: parseFloat(totalSales[0]?.value || "0") - parseFloat(totalExp[0]?.value || "0"),
        },
      }
    });
  } catch (error) {
    console.error("Error fetching reports data:", error);
    return safeJSON({ success: false, error: "Impossible de charger les rapports." });
  }
}

export async function getPersonnelData() {
  try {
    const companyId = await requirePdgCompanyId();
    const allUsersRaw = await db
      .select({
        user: users,
        station: stations,
      })
      .from(users)
      .leftJoin(stations, eq(users.stationId, stations.id))
      .where(eq(users.companyId, companyId));

    const totalStationsRes = await db.select({ count: sql<number>`count(*)` })
      .from(stations)
      .where(eq(stations.companyId, companyId));
    const totalStations = Number(totalStationsRes[0]?.count || 0);

    const usersList = allUsersRaw.map(row => ({
      ...row.user,
      createdAt: row.user.createdAt.toISOString(),
      station: row.station ? { ...row.station, createdAt: row.station.createdAt.toISOString() } : null,
    }));

    const activeManagers = usersList.filter(u => u.role === "GERANT" && u.status === "ACTIVE").length;
    const controllers = usersList.filter(u => u.role === "CONTROLEUR").length;
    const pompistes = usersList.filter(u => u.role === "POMPISTE").length;

    return safeJSON({
      success: true,
      data: {
        users: usersList,
        stats: {
          activeManagers,
          totalStations,
          controllers,
          pompistes,
        },
      }
    });
  } catch (error) {
    console.error("Error fetching personnel data:", error);
    return safeJSON({ success: false, error: "Impossible de charger les données du personnel." });
  }
}

export async function getStationDetailsForPdg(stationId: string, periodDays: number = 30) {
  try {
    const companyId = await requirePdgCompanyId();
    // 1. Infos de base de la station
    const [station] = await db
      .select()
      .from(stations)
      .where(and(
        eq(stations.id, stationId),
        eq(stations.companyId, companyId),
      ))
      .limit(1);

    if (!station) return safeJSON({ success: false, error: "Station introuvable." });

    const periodInterval = `${periodDays} days`;

    // 2. Statistiques de ventes (CA et Volume)
    const salesRes = await db.select({
      totalAmount: sql<string>`sum(${meterReadings.amount})`,
      totalLiters: sql<string>`sum(${meterReadings.litersSold})`
    })
    .from(meterReadings)
    .innerJoin(shifts, eq(meterReadings.shiftId, shifts.id))
    .where(and(
      eq(shifts.stationId, stationId),
      sql`${meterReadings.createdAt} > NOW() - CAST(${periodInterval} AS INTERVAL)`
    ));

    // 3. Anomalies non résolues
    const unresolvedAnomalies = await db.select({
      count: sql<number>`count(*)`
    })
    .from(anomalies)
    .where(and(
      eq(anomalies.companyId, companyId),
      eq(anomalies.stationId, stationId),
      eq(anomalies.status, "NEW"),
    ));

    // 4. Effectif (Gérant et Pompistes)
    const staff = await db
      .select()
      .from(users)
      .where(and(
        eq(users.companyId, companyId),
        or(
          eq(users.stationId, stationId),
          eq(users.role, "GERANT"),
        ),
      ));

    // 5. État des Cuves
    const stationTanks = await db
      .select()
      .from(tanks)
      .where(eq(tanks.stationId, stationId));

    // 6. Performance Quotidienne
    const dailyPerformance = await db.select({
      date: sql<string>`DATE_TRUNC('day', ${meterReadings.createdAt})`,
      amount: sql<string>`SUM(${meterReadings.amount})`,
      liters: sql<string>`SUM(${meterReadings.litersSold})`
    })
    .from(meterReadings)
    .innerJoin(shifts, eq(meterReadings.shiftId, shifts.id))
    .where(and(
      eq(shifts.stationId, stationId),
      sql`${meterReadings.createdAt} > NOW() - CAST(${periodInterval} AS INTERVAL)`
    ))
    .groupBy(sql`DATE_TRUNC('day', ${meterReadings.createdAt})`)
    .orderBy(sql`DATE_TRUNC('day', ${meterReadings.createdAt})`);

    // 7. Dernières Activités
    const recentShiftsRaw = await db
      .select({
        shift: shifts,
        pompiste: users,
      })
      .from(shifts)
      .leftJoin(users, eq(shifts.pompisteId, users.id))
      .where(eq(shifts.stationId, stationId))
      .orderBy(desc(shifts.endTime))
      .limit(5);

    const recentDeliveriesRaw = await db
      .select({
        delivery: deliveries,
        tank: tanks,
      })
      .from(deliveries)
      .leftJoin(tanks, eq(deliveries.tankId, tanks.id))
      .where(eq(deliveries.stationId, stationId))
      .orderBy(desc(deliveries.receivedAt))
      .limit(5);

    const recentStationAnomalies = await db
      .select()
      .from(anomalies)
      .where(and(
        eq(anomalies.companyId, companyId),
        eq(anomalies.stationId, stationId),
      ))
      .orderBy(desc(anomalies.detectedAt))
      .limit(5);

    const activities = [
      ...recentShiftsRaw.map((row) => ({
        type: "SHIFT",
        title: `Clôture de shift - ${row.pompiste?.name || "Pompiste"}`,
        time: row.shift.endTime?.toISOString() || null,
        detail: `Montant: ${parseFloat(row.shift.totalAmountCalculated || "0").toLocaleString()} FCFA`,
        status: "success",
      })),
      ...recentDeliveriesRaw.map((row) => ({
        type: "DELIVERY",
        title: `Réception carburant (${row.tank?.fuelType || "?"})`,
        time: row.delivery.receivedAt.toISOString(),
        detail: `${row.delivery.quantityReceived}L dépotés`,
        status: "info",
      })),
      ...recentStationAnomalies.map((a) => ({
        type: "ANOMALY",
        title: `Anomalie ${a.type}`,
        time: a.detectedAt.toISOString(),
        detail: a.description,
        status: a.severity === "CRITICAL" || a.severity === "HIGH" ? "warning" : "info",
      })),
    ]
      .sort((a, b) => new Date(b.time || 0).getTime() - new Date(a.time || 0).getTime())
      .slice(0, 10);

    return safeJSON({
      success: true,
      data: {
        station: {
          ...station,
          createdAt: station.createdAt.toISOString(),
        },
        stats: {
          totalCA: parseFloat(salesRes[0]?.totalAmount || "0"),
          totalVolume: parseFloat(salesRes[0]?.totalLiters || "0"),
          unresolvedAnomalies: Number(unresolvedAnomalies[0]?.count || 0),
          staffCount: staff.length,
        },
        staff: staff.map((s) => ({
          ...s,
          createdAt: s.createdAt.toISOString(),
        })),
        tanks: stationTanks.map((t) => ({
          ...t,
          lastInventoryDate: t.lastInventoryDate?.toISOString() || null,
        })),
        performance: dailyPerformance.map((d) => ({
          date: d.date instanceof Date ? d.date.toISOString() : d.date,
          amount: parseFloat(d.amount),
          liters: parseFloat(d.liters),
        })),
        activities,
      }
    });
  } catch (error) {
    console.error("Error fetching station details:", error);
    return safeJSON({ success: false, error: "Impossible de charger les détails de la station." });
  }
}

export async function getGlobalPerformanceTrend() {
  try {
    const companyId = await requirePdgCompanyId();
    const now = new Date();
    const firstDayCurrentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const firstDayLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastDayLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    // Ventes mois en cours
    const currentMonthSales = await db.select({
      total: sql<string>`sum(${meterReadings.amount})`
    })
      .from(meterReadings)
      .innerJoin(shifts, eq(meterReadings.shiftId, shifts.id))
      .innerJoin(stations, eq(shifts.stationId, stations.id))
      .where(and(
        eq(stations.companyId, companyId),
        sql`${meterReadings.createdAt} >= ${firstDayCurrentMonth}`
      ));

    // Ventes mois précédent
    const lastMonthSales = await db.select({
      total: sql<string>`sum(${meterReadings.amount})`
    })
      .from(meterReadings)
      .innerJoin(shifts, eq(meterReadings.shiftId, shifts.id))
      .innerJoin(stations, eq(shifts.stationId, stations.id))
      .where(and(
        eq(stations.companyId, companyId),
        sql`${meterReadings.createdAt} >= ${firstDayLastMonth}`,
        sql`${meterReadings.createdAt} <= ${lastDayLastMonth}`
      ));

    const current = parseFloat(currentMonthSales[0]?.total || "0");
    const last = parseFloat(lastMonthSales[0]?.total || "0");

    if (last === 0) return safeJSON({ success: true, data: { trend: current > 0 ? "100" : "0", isUp: true } });

    const diff = ((current - last) / last) * 100;
    return safeJSON({
      success: true,
      data: {
        trend: Math.abs(diff).toFixed(1),
        isUp: diff >= 0
      }
    });
  } catch (error) {
    console.error("Error calculating performance trend:", error);
    return safeJSON({ success: false, error: "Impossible de calculer la tendance." });
  }
}

