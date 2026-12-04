"use server";

import { db } from "@/db";
import { cashReceipts, shifts, pompisteDebts, expenses, deliveries, tanks, suppliers, approvalRequests, stations, users, companySettings } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getTenantUser, requireTenantStation, type TenantStationContext } from "@/lib/tenant-security";
import { convertToXof, getCompanyCurrencyConfig } from "@/lib/company-currency";

type ManagerContextUser = TenantStationContext["user"];

async function requireManagerContext(): Promise<ManagerContextUser> {
  return (await requireTenantStation(
    ["GERANT"],
    undefined,
    "Accès réservé au gérant de l'entreprise.",
  )).user;
}

export async function recordExpense(formData: FormData) {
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
    return { success: false, error: "Vous ne pouvez enregistrer une dépense que pour votre station." };
  }
  if (
    !categories.includes(category) ||
    !description ||
    description.length > 1000 ||
    !/^\d+(?:\.\d{1,2})?$/.test(amountValue) ||
    !Number.isFinite(amount) ||
    amount <= 0
  ) {
    return { success: false, error: "Vérifiez la catégorie, la description et le montant de la dépense." };
  }

  try {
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
        throw new Error("Le seuil d'approbation configuré pour l'entreprise est invalide.");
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
      return {
        success: true,
        pendingApproval: true,
        message: "La dépense a été envoyée au PDG et sera enregistrée après son approbation.",
      };
    }
    return { success: true, pendingApproval: false };
  } catch (error) {
    console.error("Error recording expense:", error);
    return { success: false, error: "Erreur lors de l'enregistrement de la dépense" };
  }
}

export async function recordDelivery(formData: FormData) {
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
    return { success: false, error: "Vous ne pouvez enregistrer une livraison que pour votre station." };
  }

  try {
    if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(inputUnitPrice) || inputUnitPrice <= 0) {
      return { success: false, error: "Vérifiez la quantité reçue et le prix unitaire." };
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
        throw new Error("La cuve ou le fournisseur n'appartient pas à votre entreprise.");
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
    return { success: true };
  } catch (error) {
    console.error("Error recording delivery:", error);
    return { success: false, error: "Erreur lors de l'enregistrement de la livraison" };
  }
}

export async function recordCashReceipt(shiftId: string, managerId: string, amountReceived: number, amountExpected: number, notes?: string) {
  const user = await requireManagerContext();
  if (managerId !== user.id) {
    return { success: false, error: "Vous n'êtes pas autorisé à enregistrer cet encaissement." };
  }
  try {
    if (!Number.isFinite(amountReceived) || !Number.isFinite(amountExpected)) {
      return { success: false, error: "Le montant reçu ou attendu est invalide." };
    }
    const currencyConfig = await getCompanyCurrencyConfig(user.companyId);
    const amountReceivedXof = convertToXof(amountReceived, currencyConfig.currency, currencyConfig.rates);
    const gap = amountReceivedXof - amountExpected;
    const status = gap === 0 ? "COMPLETED" : "HAS_GAP";
    const result = await db.transaction(async (tx) => {
      const shift = await tx.query.shifts.findFirst({
        where: and(eq(shifts.id, shiftId), eq(shifts.stationId, user.stationId)),
      });
      if (!shift) throw new Error("Le service n'appartient pas à votre station.");

      const [receipt] = await tx.insert(cashReceipts).values({
        shiftId,
        managerId: user.id,
        amountExpected: amountExpected.toString(),
        amountReceived: amountReceivedXof.toString(),
        gap: gap.toString(),
        status,
        notes,
      }).returning();

      if (shift?.status === "HANDOVER_PENDING") {
        await tx.update(shifts)
          .set({ status: "CLOSED" })
          .where(eq(shifts.id, shiftId));
      }

      return receipt;
    });

    revalidatePath("/gerant/cash-reception");
    return { success: true, receipt: result };
  } catch (error) {
    console.error("Error recording cash receipt:", error);
    return { success: false, error: "Erreur lors de l'encaissement" };
  }
}

export async function createPompisteDebt(pompisteId: string, shiftId: string, receiptId: string, amount: number) {
  const user = await requireManagerContext();
  try {
    if (!Number.isFinite(amount)) return { success: false, error: "Le montant de la dette est invalide." };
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
    const shift = await db.query.shifts.findFirst({
      where: and(eq(shifts.id, shiftId), eq(shifts.stationId, user.stationId)),
    });
    const receipt = await db.query.cashReceipts.findFirst({
      where: and(eq(cashReceipts.id, receiptId), eq(cashReceipts.shiftId, shiftId)),
    });
    if (!pompiste || !shift || !receipt) {
      return { success: false, error: "Les références de cette dette ne sont pas dans votre station." };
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
    return { success: true };
  } catch (error) {
    return { success: false, error: "Erreur lors de la création de la dette" };
  }
}

export async function updateTankStock(formData: FormData) {
  const user = await getTenantUser(["CONTROLEUR", "ADMIN", "PDG"]);
  if (!user) {
    return { success: false, error: "Seul un contrôleur ou un administrateur peut modifier directement le stock physique." };
  }

  const tankId = formData.get("tankId") as string;
  const currentStock = formData.get("currentStock") as string;

  try {
    const [authorizedTank] = await db.select({ id: tanks.id })
      .from(tanks)
      .innerJoin(stations, eq(tanks.stationId, stations.id))
      .where(and(
        eq(tanks.id, tankId),
        eq(stations.companyId, user.companyId),
      ))
      .limit(1);
    if (!authorizedTank) {
      return { success: false, error: "Cette cuve n'appartient pas à votre entreprise." };
    }

    await db.update(tanks)
      .set({
        currentStock,
        lastInventoryDate: new Date()
      })
      .where(eq(tanks.id, tankId));

    revalidatePath("/gerant/tanks");
    return { success: true };
  } catch (error) {
    console.error("Error updating tank stock:", error);
    return { success: false, error: "Erreur lors de la mise à jour du stock" };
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
    if (!tank) return { success: false, error: "Cette cuve n'appartient pas à votre station." };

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
    return { success: true, message: "Demande de correction envoyée au contrôleur" };
  } catch (error) {
    console.error("Error requesting tank dip:", error);
    return { success: false, error: "Erreur lors de l'envoi de la demande" };
  }
}

export async function performRefuel(formData: FormData) {
  const user = await requireManagerContext();

  const tankId = formData.get("tankId") as string;
  const amountToAdd = Number(formData.get("amountToAdd"));

  try {
    const [tank] = await db.select().from(tanks)
      .where(and(eq(tanks.id, tankId), eq(tanks.stationId, user.stationId)));
    if (!tank) return { success: false, error: "Cette cuve n'appartient pas à votre station." };
    const newStock = Number(tank.currentStock) + amountToAdd;

    await db.update(tanks)
      .set({
        currentStock: newStock.toString(),
        lastInventoryDate: new Date()
      })
      .where(and(eq(tanks.id, tankId), eq(tanks.stationId, user.stationId)));

    revalidatePath("/gerant/tanks");
    return { success: true };
  } catch (error) {
    return { success: false, error: "Erreur lors du ravitaillement" };
  }
}

export async function addSupplier(formData: FormData) {
  const user = await requireManagerContext();
  const name = formData.get("name") as string;
  const phone = formData.get("phone") as string;
  const email = formData.get("email") as string;

  try {
    await db.insert(suppliers).values({
      companyId: user.companyId,
      name,
      phone,
      email,
    });

    revalidatePath("/gerant/suppliers");
    return { success: true };
  } catch (error) {
    console.error("Error adding supplier:", error);
    return { success: false, error: "Erreur lors de l'ajout du fournisseur" };
  }
}
