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
import { desc, asc, eq, and, sql, lt, ne, gte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth";

/**
 * Récupère les statistiques globales pour le tableau de bord contrôleur
 */
export async function getControllerDashboardStats(stationId?: string) {
  try {
    const user = await getSessionUser();
    if (!user || (user.role !== 'CONTROLEUR' && user.role !== 'ADMIN' && user.role !== 'PDG')) return null;

    const companyId = user.companyId;
    if (!companyId) return null;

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

    // 2. Ventes (Lutres vendus aujourd'hui)
    const salesData = await db.select({
      totalLiters: sql<number>`sum(${meterReadings.litersSold})`
    }).from(meterReadings)
      .innerJoin(shifts, eq(meterReadings.shiftId, shifts.id))
      .innerJoin(stations, eq(shifts.stationId, stations.id))
      .where(and(
        eq(stations.companyId, companyId),
        stationId ? eq(stations.id, stationId) : undefined,
        gte(meterReadings.createdAt, today)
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

    return {
      stats: {
        anomalies: {
          total: Number(statsAnomalies[0]?.total || 0),
          critical: Number(statsAnomalies[0]?.critical || 0)
        },
        sales: {
          totalLiters: Number(salesData[0]?.totalLiters || 0)
        },
        gaps: {
          total: Number(gapsData[0]?.totalGap || 0)
        },
        stocks: {
          alerts: Number(stockAlerts[0]?.count || 0)
        }
      },
      recentAnomalies: allAnomalies,
      stations: allStations
    };
  } catch (error) {
    console.error("Dashboard Stats Error:", error);
    return null;
  }
}

/**
 * Récupère les relevés d'index récents pour audit avec détection d'anomalies
 */
export async function getIndexAuditData(stationId?: string) {
  try {
    const readings = await db.query.meterReadings.findMany({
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

    return readings;
  } catch (error) {
    console.error("Erreur audit index:", error);
    return [];
  }
}

/**
 * Détecte les anomalies de continuité des compteurs
 */
export async function checkIndexContinuity(nozzleId: string) {
  // Récupère les deux derniers relevés pour ce pistolet
  const lastReadings = await db.select()
    .from(meterReadings)
    .where(eq(meterReadings.nozzleId, nozzleId))
    .orderBy(desc(meterReadings.createdAt))
    .limit(2);

  if (lastReadings.length < 2) return null;

  const current = lastReadings[0];
  const previous = lastReadings[1];

  // Si l'index de départ du service actuel ne correspond pas à l'index de fin du service précédent
  if (current.startIndex !== previous.endIndex) {
    return {
      type: "INDEX_GAP",
      expected: previous.endIndex,
      actual: current.startIndex,
      gap: Number(current.startIndex) - Number(previous.endIndex),
      readingId: current.id
    };
  }

  return null;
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
    const [newAnomaly] = await db.insert(anomalies).values({
      ...data,
      status: "NEW",
    }).returning();

    revalidatePath("/controleur/anomalies");
    return { success: true, anomaly: newAnomaly };
  } catch (error) {
    console.error("Erreur création anomalie:", error);
    return { success: false, error: "Erreur lors de la création de l'anomalie" };
  }
}

/**
 * Récupère les données de recettes pour audit
 */
export async function getCashAuditData() {
  try {
    const data = await db.query.cashReceipts.findMany({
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
    return data;
  } catch (error) {
    console.error("Erreur audit cash:", error);
    return [];
  }
}

/**
 * Récupère les livraisons pour audit
 */
export async function getDeliveryAuditData() {
  try {
    const data = await db.query.deliveries.findMany({
      with: {
        station: true,
        supplier: true,
        tank: true,
        receivedBy: true
      },
      orderBy: [desc(deliveries.receivedAt)],
      limit: 50
    });
    return data;
  } catch (error) {
    console.error("Erreur audit deliveries:", error);
    return [];
  }
}

/**
 * Récupère l'état des stocks pour audit
 */
export async function getStockAuditData() {
  try {
    const data = await db.query.tanks.findMany({
      with: {
        station: true
      },
      orderBy: [asc(tanks.name)]
    });
    return data;
  } catch (error) {
    console.error("Erreur audit stocks:", error);
    return [];
  }
}

/**
 * Récupère l'historique des audits de stock (Dips et Anomalies)
 */
export async function getTankAuditHistory(stationId?: string) {
  try {
    const history = await db.query.approvalRequests.findMany({
      where: and(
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
    return history;
  } catch (error) {
    console.error("Erreur historique stock:", error);
    return [];
  }
}

/**
 * Récupère les dépenses pour audit avec détection automatique d'anomalies
 */
export async function getExpenseAuditData() {
  try {
    const data = await db.query.expenses.findMany({
      with: {
        station: true,
        recordedBy: true
      },
      orderBy: [desc(expenses.date)],
      limit: 50
    });

    // Analyse automatique pour détection de risques
    // On pourrait ajouter ici une logique qui compare aux moyennes
    return data;
  } catch (error) {
    console.error("Erreur audit expenses:", error);
    return [];
  }
}

/**
 * Détecte les anomalies sur une dépense spécifique
 */
export async function analyzeExpense(expenseId: string) {
  try {
    const expense = await db.query.expenses.findFirst({
      where: eq(expenses.id, expenseId),
      with: { station: true }
    });

    if (!expense) return null;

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
      return true;
    }

    return false;
  } catch (error) {
    console.error("Erreur analyse dépense:", error);
    return false;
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
    const [report] = await db.insert(auditReports).values({
      ...data,
      content: JSON.stringify({
        generatedAt: new Date().toISOString(),
        sections: [
          { title: "Ventes", status: "OK" },
          { title: "Stocks", status: "WARNING" },
          { title: "Anomalies", count: 5 }
        ]
      }),
      pdfUrl: `/reports/download/${Math.random().toString(36).substring(7)}.pdf` // URL fictive pour l'instant
    }).returning();

    revalidatePath("/controleur/reports");
    return { success: true, report };
  } catch (error) {
    console.error("Erreur génération rapport:", error);
    return { success: false, error: "Échec de la génération du rapport" };
  }
}

/**
 * Met à jour une mission de contrôle (Checklist terrain)
 */
export async function updateMissionChecklist(missionId: string, checklist: any) {
  try {
    await db.update(auditMissions)
      .set({
        notes: JSON.stringify(checklist),
        status: "IN_PROGRESS"
      })
      .where(eq(auditMissions.id, missionId));

    revalidatePath(`/controleur/missions/${missionId}`);
    return { success: true };
  } catch (error) {
    console.error("Erreur mise à jour checklist:", error);
    return { success: false };
  }
}

/**
 * Lance un audit automatique sur toutes les dépenses non encore vérifiées
 */
export async function runGlobalExpenseAudit() {
  try {
    const allExpenses = await db.select().from(expenses);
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
    return { success: true, count: anomalyCount };
  } catch (error) {
    console.error("Erreur audit global:", error);
    return { success: false };
  }
}

/**
 * Récupère une mission par son ID
 */
export async function getMissionById(id: string) {
  try {
    return await db.query.auditMissions.findFirst({
      where: eq(auditMissions.id, id),
      with: {
        station: true,
      }
    });
  } catch (error) {
    return null;
  }
}

/**
 * Met à jour le statut d'une anomalie
 */
export async function updateAnomalyStatus(anomalyId: string, status: any, note?: string) {
  try {
    const updateData: any = { status };
    if (status === "RESOLVED") {
      updateData.resolvedAt = new Date();
      if (note) updateData.resolutionNote = note;
    }

    await db.update(anomalies)
      .set(updateData)
      .where(eq(anomalies.id, anomalyId));

    revalidatePath("/controleur/anomalies");
    revalidatePath("/controleur/dashboard");
    return { success: true };
  } catch (error) {
    console.error("Erreur mise à jour anomalie:", error);
    return { success: false, error: "Erreur lors de la mise à jour" };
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
    await db.transaction(async (tx) => {
      // 1. Créer la demande
      await tx.insert(explanationRequests).values(data);

      // 2. Mettre à jour le statut de l'anomalie
      await tx.update(anomalies)
        .set({ status: "EXPLANATION_REQUESTED" })
        .where(eq(anomalies.id, data.anomalyId));
    });

    revalidatePath("/controleur/anomalies");
    revalidatePath("/controleur/explanations");
    return { success: true };
  } catch (error) {
    console.error("Erreur demande explication:", error);
    return { success: false, error: "Erreur lors de l'envoi de la demande" };
  }
}

/**
 * Récupère les demandes d'explication
 */
export async function getExplanationRequests() {
  try {
    return await db.query.explanationRequests.findMany({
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
  } catch (error) {
    console.error("Erreur récupération demandes:", error);
    return [];
  }
}

/**
 * Récupère une anomalie par son ID avec tout son historique
 */
export async function getAnomalyById(id: string) {
  try {
    const anomaly = await db.query.anomalies.findFirst({
      where: eq(anomalies.id, id),
      with: {
        station: true,
        detectedBy: true,
        relatedUser: true,
        explanations: {
          with: {
            responses: {
              with: {
                user: true
              }
            },
            fromUser: true,
            toUser: true
          }
        }
      }
    });

    return anomaly;
  } catch (error) {
    console.error("Erreur récupération détail anomalie:", error);
    return null;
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
    await db.transaction(async (tx) => {
      // 1. Créer la réponse
      await tx.insert(explanationResponses).values(data);

      // 2. Récupérer la demande pour trouver l'anomalie
      const request = await tx.query.explanationRequests.findFirst({
        where: eq(explanationRequests.id, data.requestId)
      });

      if (request) {
        // 3. Mettre à jour le statut de l'anomalie
        await tx.update(anomalies)
          .set({ status: "WAITING_RESPONSE" }) // Ou un autre statut approprié
          .where(eq(anomalies.id, request.anomalyId));
      }
    });

    revalidatePath("/controleur/anomalies");
    return { success: true };
  } catch (error) {
    console.error("Erreur réponse explication:", error);
    return { success: false, error: "Erreur lors de l'envoi de la réponse" };
  }
}

/**
 * Récupère toutes les anomalies (pour le dashboard et la liste)
 */
export async function getAnomalies(filters?: { stationId?: string; status?: string; severity?: string }) {
  try {
    const whereConditions = [];
    if (filters?.stationId) whereConditions.push(eq(anomalies.stationId, filters.stationId));
    if (filters?.status) whereConditions.push(eq(anomalies.status, filters.status as any));
    if (filters?.severity) whereConditions.push(eq(anomalies.severity, filters.severity as any));

    return await db.query.anomalies.findMany({
      where: whereConditions.length > 0 ? and(...whereConditions) : undefined,
      with: {
        station: true,
        detectedBy: true
      },
      orderBy: [desc(anomalies.detectedAt)]
    });
  } catch (error) {
    console.error("Erreur récupération anomalies:", error);
    return [];
  }
}

/**
 * Récupère les demandes d'approbation en attente (TANK_DIP, etc.)
 */
export async function getPendingApprovalRequests(stationId?: string) {
  try {
    const user = await getSessionUser();
    if (!user) return [];

    const whereConditions = [eq(approvalRequests.status, "PENDING")];
    if (user.companyId) whereConditions.push(eq(approvalRequests.companyId, user.companyId));
    if (stationId) whereConditions.push(eq(approvalRequests.stationId, stationId));

    return await db.query.approvalRequests.findMany({
      where: and(...whereConditions),
      with: {
        station: true,
        requester: true
      },
      orderBy: [desc(approvalRequests.createdAt)]
    });
  } catch (error) {
    console.error("Erreur récupération approbations:", error);
    return [];
  }
}

/**
 * Décide d'une approbation (Approuver/Rejeter)
 */
export async function decideApprovalRequest(id: string, status: "APPROVED" | "REJECTED", note?: string) {
  try {
    const user = await getSessionUser();
    if (!user || (user.role !== 'CONTROLEUR' && user.role !== 'ADMIN' && user.role !== 'PDG')) {
      return { success: false, error: "Non autorisé" };
    }

    const result = await db.transaction(async (tx) => {
      // 1. Récupérer la demande
      const request = await tx.query.approvalRequests.findFirst({
        where: eq(approvalRequests.id, id)
      });

      if (!request) throw new Error("Demande non trouvée");

      // 2. Mettre à jour le statut de la demande
      await tx.update(approvalRequests)
        .set({
          status,
          decisionNote: note,
          decidedAt: new Date()
        })
        .where(eq(approvalRequests.id, id));

      // 3. Si c'est un TANK_DIP et que c'est approuvé, mettre à jour le stock
      if (request.type === "TANK_DIP" && status === "APPROVED" && request.relatedObjectId) {
        await tx.update(tanks)
          .set({
            currentStock: request.amount || "0",
            lastInventoryDate: new Date()
          })
          .where(eq(tanks.id, request.relatedObjectId));
      }

      // 4. Si c'est un FUEL_PRICE (Changement de tarif)
      if (request.type === "FUEL_PRICE" && request.relatedObjectId) {
        await tx.update(fuelPrices)
          .set({
            status: status === "APPROVED" ? "APPROVED" : "REJECTED",
            approvedById: user.id,
            approvedAt: new Date(),
          })
          .where(eq(fuelPrices.id, request.relatedObjectId));
      }

      return { success: true };
    });

    revalidatePath("/controleur/approvals");
    return result;
  } catch (error: any) {
    console.error("Erreur décision approbation:", error);
    return { success: false, error: error.message || "Erreur lors de la décision" };
  }
}
