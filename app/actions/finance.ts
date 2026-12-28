"use server";

import { db } from "@/db";
import { cashReceipts, shifts, pompisteDebts, expenses, deliveries, tanks, suppliers, approvalRequests, stations, users, companySettings, subscriptions, companies } from "@/db/schema";
import { eq, and, sql, desc, gte, lte } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getTenantUser, requireTenantStation, type TenantStationContext } from "@/lib/tenant-security";
import { convertToXof, getCompanyCurrencyConfig } from "@/lib/company-currency";
import { sendPushNotification } from "@/lib/push/notifications";
import { safeJSON } from "@/lib/utils";

type ManagerContextUser = TenantStationContext["user"];

async function requireManagerContext(): Promise<ManagerContextUser> {
  return (await requireTenantStation(
    ["GERANT"],
    undefined,
    "Accès réservé au gérant de l'entreprise.",
  )).user;
}

export async function recordExpense(formData: FormData) {
  try {
    const user = await requireManagerContext();
    const requestedStationId = formData.get("stationId") as string;
    const recordedById = formData.get("recordedById") as string;
    const category = formData.get("category") as string;
    const description = String(formData.get("description") || "").trim();
    const amountValue = String(formData.get("amount") || "").trim();
    const amount = Number(amountValue);
    const categories = [
      "PETITES_DEPENSES",
      "ENTRETIEN",
      "FOURNITURES",
      "CONSOMMABLES",
      "REPARATION_URGENTE",
      "AUTRE",
    ];

    if (requestedStationId !== user.stationId || recordedById !== user.id) {
      return safeJSON({ success: false, error: "Vous ne pouvez enregistrer une dépense que pour votre station." });
    }
    if (
      !categories.includes(category) ||
      !description ||
      description.length > 1000 ||
      !/^\d+(?:\.\d{1,2})?$/.test(amountValue) ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      return safeJSON({ success: false, error: "Vérifiez la catégorie, la description et le montant de la dépense." });
    }

    const currencyConfig = await getCompanyCurrencyConfig(user.companyId);
    const amountXof = convertToXof(amount, currencyConfig.currency, currencyConfig.rates);
    const pendingApproval = await db.transaction(async (tx) => {
      const [settings] = await tx.select({
        expenseApprovalThreshold: companySettings.expenseApprovalThreshold,
      })
        .from(companySettings)
        .where(eq(companySettings.companyId, user.companyId))
        .limit(1);
      const approvalThreshold = Number(settings?.expenseApprovalThreshold ?? "500000");
      if (!Number.isFinite(approvalThreshold) || approvalThreshold < 0) {
        return { success: false, error: "Le seuil d'approbation configuré pour l'entreprise est invalide." };
      }

      if (amountXof >= approvalThreshold) {
        await tx.insert(approvalRequests).values({
          companyId: user.companyId,
          stationId: user.stationId,
          requesterId: user.id,
          type: "EXPENSE",
          title: category,
          description,
          amount: String(amountXof),
          status: "PENDING",
        });
        return true;
      }

      await tx.insert(expenses).values({
        stationId: user.stationId,
        recordedById: user.id,
        category,
        description,
        amount: String(amountXof),
        date: new Date(),
      });
      return false;
    });

    revalidatePath("/gerant/expenses");
    if (pendingApproval) {
      revalidatePath("/pdg/approvals");

      // Notify PDG
      const pdgUsers = await db.select({ id: users.id })
        .from(users)
        .where(and(eq(users.companyId, user.companyId), eq(users.role, "PDG")));

      for (const pdg of pdgUsers) {
        await sendPushNotification(pdg.id, {
          title: "Nouvelle demande d'approbation",
          body: `Une dépense de ${amountXof} FCFA nécessite votre validation (${category}).`,
          data: { url: "/pdg/approvals" }
        });
      }

      return safeJSON({
        success: true,
        pendingApproval: true,
        message: "La dépense a été envoyée au PDG et sera enregistrée après son approbation.",
        date: new Date().toISOString()
      });
    }
    return safeJSON({ success: true, pendingApproval: false, date: new Date().toISOString() });
  } catch (error) {
    console.error("Error recording expense:", error);
    return safeJSON({ success: false, error: "Erreur lors de l'enregistrement de la dépense" });
  }
}

export async function recordDelivery(formData: FormData) {
  try {
    const user = await requireManagerContext();
    const requestedStationId = formData.get("stationId") as string;
    const supplierId = formData.get("supplierId") as string;
    const tankId = formData.get("tankId") as string;
    const receivedById = formData.get("receivedById") as string;
    const quantityReceived = formData.get("quantityReceived") as string;
    const unitPrice = formData.get("unitPrice") as string;
    const deliveryNoteRef = formData.get("deliveryNoteRef") as string;
    const quantity = Number(quantityReceived);
    const inputUnitPrice = Number(unitPrice);

    if (requestedStationId !== user.stationId || receivedById !== user.id) {
      return safeJSON({ success: false, error: "Vous ne pouvez enregistrer une livraison que pour votre station." });
    }

    if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(inputUnitPrice) || inputUnitPrice <= 0) {
      return safeJSON({ success: false, error: "Vérifiez la quantité reçue et le prix unitaire." });
    }
    const currencyConfig = await getCompanyCurrencyConfig(user.companyId);
    const unitPriceXof = convertToXof(inputUnitPrice, currencyConfig.currency, currencyConfig.rates);
    const totalAmount = quantity * unitPriceXof;

    await db.transaction(async (tx) => {
      const [tank] = await tx.select({ id: tanks.id })
        .from(tanks)
        .where(and(eq(tanks.id, tankId), eq(tanks.stationId, user.stationId)))
        .limit(1);
      const [supplier] = await tx.select({ id: suppliers.id })
        .from(suppliers)
        .where(and(eq(suppliers.id, supplierId), eq(suppliers.companyId, user.companyId)))
        .limit(1);
    if (!tank || !supplier) {
        return { success: false, error: "La cuve ou le fournisseur n'appartient pas à votre entreprise." };
      }

      await tx.insert(deliveries).values({
        stationId: user.stationId,
        supplierId,
        tankId,
        receivedById: user.id,
        quantityOrdered: quantityReceived,
        quantityReceived,
        unitPrice: unitPriceXof.toString(),
        totalAmount: totalAmount.toString(),
        deliveryNoteRef,
        receivedAt: new Date(),
      });

      const [currentTank] = await tx.select().from(tanks)
        .where(and(eq(tanks.id, tankId), eq(tanks.stationId, user.stationId)));
      const newStock = Number(currentTank.currentStock) + Number(quantityReceived);
      await tx.update(tanks)
        .set({ currentStock: newStock.toString() })
        .where(and(eq(tanks.id, tankId), eq(tanks.stationId, user.stationId)));
    });

    revalidatePath("/gerant/tanks");
    return safeJSON({ success: true, receivedAt: new Date().toISOString() });
  } catch (error) {
    console.error("Error recording delivery:", error);
    return safeJSON({ success: false, error: "Erreur lors de l'enregistrement de la livraison" });
  }
}

export async function recordCashReceipt(shiftId: string, managerId: string, amountReceived: number, amountExpected: number, notes?: string) {
  try {
    const user = await requireManagerContext();
    if (managerId !== user.id) {
      return safeJSON({ success: false, error: "Vous n'êtes pas autorisé à enregistrer cet encaissement." });
    }
    if (!Number.isFinite(amountReceived) || !Number.isFinite(amountExpected)) {
      return safeJSON({ success: false, error: "Le montant reçu ou attendu est invalide." });
    }
    const currencyConfig = await getCompanyCurrencyConfig(user.companyId);
    const amountReceivedXof = convertToXof(amountReceived, currencyConfig.currency, currencyConfig.rates);
    const gap = amountReceivedXof - amountExpected;
    const status = gap === 0 ? "COMPLETED" : "HAS_GAP";
    const result = await db.transaction(async (tx) => {
      const shiftResults = await tx.select().from(shifts)
        .where(and(eq(shifts.id, shiftId), eq(shifts.stationId, user.stationId)))
        .limit(1);
      const shift = shiftResults[0];
      if (!shift) return { success: false, error: "Le service n'appartient pas à votre station." };

      const [receipt] = await tx.insert(cashReceipts).values({
        shiftId,
        managerId: user.id,
        amountExpected: amountExpected.toString(),
        amountReceived: amountReceivedXof.toString(),
        gap: gap.toString(),
        status,
        notes,
      }).returning();

      // Si un écart négatif est constaté (le pompiste a moins d'argent que prévu), on crée une dette automatique
      if (gap < 0) {
        await tx.insert(pompisteDebts).values({
          pompisteId: shift.pompisteId,
          shiftId: shift.id,
          receiptId: receipt.id,
          amount: Math.abs(gap).toString(),
          status: "UNPAID",
          reason: `Écart de caisse constaté lors de l'encaissement du service du ${new Date(shift.startTime).toLocaleDateString()}`,
        });
      }

      if (shift?.status === "HANDOVER_PENDING") {
        await tx.update(shifts)
          .set({ status: "CLOSED" })
          .where(eq(shifts.id, shiftId));
      }

      return receipt;
    });

    revalidatePath("/gerant/cash-reception");
    return safeJSON({
      success: true,
      receipt: {
        ...result,
        receivedAt: result.receivedAt.toISOString()
      }
    });
  } catch (error) {
    console.error("Error recording cash receipt:", error);
    return safeJSON({ success: false, error: "Erreur lors de l'encaissement" });
  }
}

export async function createPompisteDebt(pompisteId: string, shiftId: string, receiptId: string, amount: number) {
  try {
    const user = await requireManagerContext();
    if (!Number.isFinite(amount)) return safeJSON({ success: false, error: "Le montant de la dette est invalide." });
    const currencyConfig = await getCompanyCurrencyConfig(user.companyId);
    const amountXof = convertToXof(Math.abs(amount), currencyConfig.currency, currencyConfig.rates);
    const [pompiste] = await db.select({ id: users.id })
      .from(users)
      .where(and(
        eq(users.id, pompisteId),
        eq(users.companyId, user.companyId),
        eq(users.stationId, user.stationId),
        eq(users.role, "POMPISTE"),
      ))
      .limit(1);

    const shiftResults = await db.select().from(shifts)
      .where(and(eq(shifts.id, shiftId), eq(shifts.stationId, user.stationId)))
      .limit(1);
    const shift = shiftResults[0];

    const receiptResults = await db.select().from(cashReceipts)
      .where(and(eq(cashReceipts.id, receiptId), eq(cashReceipts.shiftId, shiftId)))
      .limit(1);
    const receipt = receiptResults[0];

    if (!pompiste || !shift || !receipt) {
      return safeJSON({ success: false, error: "Les références de cette dette ne sont pas dans votre station." });
    }

    await db.insert(pompisteDebts).values({
      pompisteId,
      shiftId,
      receiptId,
      amount: amountXof.toString(),
      status: "UNPAID",
      reason: "Écart de caisse en fin de service",
    });

    revalidatePath("/gerant/debts");
    return safeJSON({ success: true, createdAt: new Date().toISOString() });
  } catch (error) {
    return safeJSON({ success: false, error: "Erreur lors de la création de la dette" });
  }
}

export async function payPompisteDebt(debtId: string, amountPaid: number, method: "CASH" | "SALARY_DEDUCTION") {
  try {
    const user = await requireManagerContext();
    const result = await db.transaction(async (tx) => {
      // Remplacement de db.query par db.select explicite pour éviter les bugs Turbopack
      const [debt] = await tx
        .select({
          id: pompisteDebts.id,
          amount: pompisteDebts.amount,
          status: pompisteDebts.status,
          notes: pompisteDebts.notes,
          stationId: users.stationId,
        })
        .from(pompisteDebts)
        .innerJoin(users, eq(pompisteDebts.pompisteId, users.id))
        .where(eq(pompisteDebts.id, debtId))
        .limit(1);

      if (!debt || debt.stationId !== user.stationId) {
        return { success: false, error: "Dette introuvable ou hors de votre station." };
      }

      if (debt.status === "PAID") {
        return { success: false, error: "Cette dette est déjà réglée." };
      }

      const currentDebtAmount = Number(debt.amount);
      const paidAmount = Number(amountPaid);

      if (paidAmount <= 0 || paidAmount > currentDebtAmount) {
        return { success: false, error: "Montant de paiement invalide." };
      }

      const newAmount = currentDebtAmount - paidAmount;
      const newStatus = newAmount <= 0 ? "PAID" : "PARTIAL";

      await tx.update(pompisteDebts)
        .set({
          amount: newAmount.toString(),
          status: newStatus,
          paidAt: new Date(),
          notes: (debt.notes || "") + `\nPayé ${paidAmount} FCFA par ${method} le ${new Date().toISOString()}.`
        })
        .where(eq(pompisteDebts.id, debtId));

      return { success: true, newStatus };
    });

    revalidatePath("/gerant/debts");
    revalidatePath("/(pompiste)/dashboard", "page");
    return safeJSON(result);
  } catch (error: any) {
    console.error("Erreur paiement dette:", error);
    return safeJSON({ success: false, error: error.message || "Erreur lors du paiement" });
  }
}

export async function updateTankStock(formData: FormData) {
  try {
    const user = await getTenantUser(["CONTROLEUR", "ADMIN", "PDG"]);
    if (!user) {
      return safeJSON({ success: false, error: "Seul un contrôleur ou un administrateur peut modifier directement le stock physique." });
    }

    const tankId = formData.get("tankId") as string;
    const currentStock = formData.get("currentStock") as string;

    const [authorizedTank] = await db.select({ id: tanks.id })
      .from(tanks)
      .innerJoin(stations, eq(tanks.stationId, stations.id))
      .where(and(
        eq(tanks.id, tankId),
        eq(stations.companyId, user.companyId),
      ))
      .limit(1);

    if (!authorizedTank) {
      return safeJSON({ success: false, error: "Cette cuve n'appartient pas à votre entreprise." });
    }

    await db.update(tanks)
      .set({
        currentStock,
        lastInventoryDate: new Date()
      })
      .where(eq(tanks.id, tankId));

    revalidatePath("/gerant/tanks");
    return safeJSON({ success: true, data: { receivedAt: new Date().toISOString() } });
  } catch (error) {
    console.error("Error updating tank stock:", error);
    return safeJSON({ success: false, error: "Erreur lors de la mise à jour du stock" });
  }
}

export async function requestTankDip(formData: FormData) {
  const user = await requireManagerContext();

  const tankId = formData.get("tankId") as string;
  const currentStockValue = formData.get("currentStock") as string;
  const reason = formData.get("reason") as string || "Jaugeage manuel quotidien";

  try {
    const [tank] = await db.select().from(tanks)
      .where(and(eq(tanks.id, tankId), eq(tanks.stationId, user.stationId)));
    if (!tank) return safeJSON({ success: false, error: "Cette cuve n'appartient pas à votre station." });

    await db.insert(approvalRequests).values({
      companyId: user.companyId,
      stationId: user.stationId,
      requesterId: user.id,
      type: "TANK_DIP",
      title: `Correction de jauge : ${tank.name}`,
      description: `Stock relevé : ${currentStockValue} L (Stock actuel système : ${tank.currentStock} L). Motif : ${reason}`,
      amount: currentStockValue,
      relatedObjectId: tankId, // Ajout du lien vers la cuve
      status: "PENDING",
    });

    revalidatePath("/gerant/tanks");
    return safeJSON({ success: true, message: "Demande de correction envoyée au contrôleur", createdAt: new Date().toISOString() });
  } catch (error) {
    console.error("Error requesting tank dip:", error);
    return safeJSON({ success: false, error: "Erreur lors de l'envoi de la demande" });
  }
}

export async function performRefuel(formData: FormData) {
  try {
    const user = await requireManagerContext();
    const tankId = formData.get("tankId") as string;
    const amountToAddValue = formData.get("amountToAdd");
    const amountToAdd = Number(amountToAddValue);

    if (!tankId || isNaN(amountToAdd) || amountToAdd <= 0) {
      return safeJSON({ success: false, error: "Montant de ravitaillement invalide." });
    }

    const [tank] = await db.select().from(tanks)
      .where(and(eq(tanks.id, tankId), eq(tanks.stationId, user.stationId)))
      .limit(1);

    if (!tank) return safeJSON({ success: false, error: "Cette cuve n'appartient pas à votre station." });

    const newStock = Number(tank.currentStock) + amountToAdd;

    await db.update(tanks)
      .set({
        currentStock: newStock.toString(),
        lastInventoryDate: new Date()
      })
      .where(and(eq(tanks.id, tankId), eq(tanks.stationId, user.stationId)));

    revalidatePath("/gerant/tanks");
    return safeJSON({ success: true, data: { receivedAt: new Date().toISOString() } });
  } catch (error) {
    console.error("Error performing refuel:", error);
    return safeJSON({ success: false, error: "Erreur lors du ravitaillement" });
  }
}

export async function addSupplier(formData: FormData) {
  try {
    const user = await requireManagerContext();
    const name = String(formData.get("name") || "").trim();
    const phone = String(formData.get("phone") || "").trim();
    const email = String(formData.get("email") || "").trim();

    if (!name) return safeJSON({ success: false, error: "Le nom du fournisseur est requis." });

    await db.insert(suppliers).values({
      companyId: user.companyId,
      name,
      phone,
      email,
    });

    revalidatePath("/gerant/suppliers");
    return safeJSON({ success: true, data: { createdAt: new Date().toISOString() } });
  } catch (error) {
    console.error("Error adding supplier:", error);
    return safeJSON({ success: false, error: "Erreur lors de l'ajout du fournisseur" });
  }
}

/**
 * Agrégation financière pour le dashboard PDG
 */
export async function getCompanyFinancialSummary(companyId: string, startDateISO: string, endDateISO: string) {
  const startDate = new Date(startDateISO);
  const endDate = new Date(endDateISO);
  const user = await getTenantUser(["PDG", "ADMIN"]);
  if (!user || (user.role === "PDG" && user.companyId !== companyId)) {
    return safeJSON({ revenue: 0, expenses: 0, purchases: 0, net: 0, error: "Accès non autorisé aux données financières." });
  }

  try {
    const expensesTotal = await db.select({
      total: sql<string>`SUM(CAST(${expenses.amount} AS NUMERIC))`
    })
      .from(expenses)
      .innerJoin(stations, eq(expenses.stationId, stations.id))
      .where(and(
        eq(stations.companyId, companyId),
        gte(expenses.date, startDate),
        lte(expenses.date, endDate)
      ));

    const revenueTotal = await db.select({
      total: sql<string>`SUM(CAST(${cashReceipts.amountReceived} AS NUMERIC))`
    })
      .from(cashReceipts)
      .innerJoin(shifts, eq(cashReceipts.shiftId, shifts.id))
      .innerJoin(stations, eq(shifts.stationId, stations.id))
      .where(and(
        eq(stations.companyId, companyId),
        gte(cashReceipts.receivedAt, startDate),
        lte(cashReceipts.receivedAt, endDate)
      ));

    const deliveriesTotal = await db.select({
      total: sql<string>`SUM(CAST(${deliveries.totalAmount} AS NUMERIC))`
    })
      .from(deliveries)
      .innerJoin(stations, eq(deliveries.stationId, stations.id))
      .where(and(
        eq(stations.companyId, companyId),
        gte(deliveries.receivedAt, startDate),
        lte(deliveries.receivedAt, endDate)
      ));

    return safeJSON({
      success: true,
      data: {
        revenue: Number(revenueTotal[0]?.total || 0),
        expenses: Number(expensesTotal[0]?.total || 0),
        purchases: Number(deliveriesTotal[0]?.total || 0),
        net: Number(revenueTotal[0]?.total || 0) - Number(expensesTotal[0]?.total || 0) - Number(deliveriesTotal[0]?.total || 0)
      }
    });
  } catch (error) {
    console.error("Error fetching financial summary:", error);
    return safeJSON({ success: false, error: "Impossible de récupérer les données financières" });
  }
}

export async function checkSubscriptionWarnings() {
  // Cette fonction serait normalement appelée par un CRON job,
  // mais on peut aussi la déclencher lors de la connexion d'un admin.
  try {
    const user = await getTenantUser(["ADMIN"]);
    if (!user) return safeJSON(null);

    const soonExpiring = await db.select({
      id: subscriptions.id,
      companyId: subscriptions.companyId,
      endDate: subscriptions.endDate,
      companyName: companies.name
    })
      .from(subscriptions)
      .innerJoin(companies, eq(subscriptions.companyId, companies.id))
      .where(and(
        eq(subscriptions.status, "ACTIVE"),
        sql`${subscriptions.endDate} <= NOW() + INTERVAL '7 days'`,
        sql`${subscriptions.endDate} > NOW()`
      ));

    for (const sub of soonExpiring) {
      const pdgUsers = await db.select({ id: users.id })
        .from(users)
        .where(and(eq(users.companyId, sub.companyId), eq(users.role, "PDG")));

      for (const pdg of pdgUsers) {
        await sendPushNotification(pdg.id, {
          title: "Abonnement bientôt expiré",
          body: `Votre abonnement pour ${sub.companyName} se termine prochainement.`,
          data: { url: "/pdg/subscription" }
        });
      }
    }
    return safeJSON({ success: true });
  } catch (error) {
    console.error("Error checking subscriptions:", error);
    return safeJSON({ success: false, error: "Failed to check subscriptions" });
  }
}
