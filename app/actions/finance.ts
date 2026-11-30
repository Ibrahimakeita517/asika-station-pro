"use server";

import { db } from "@/db";
import { cashReceipts, shifts, pompisteDebts, expenses, deliveries, tanks, suppliers, approvalRequests } from "@/db/schema";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth";

export async function recordExpense(formData: FormData) {
  const stationId = formData.get("stationId") as string;
  const recordedById = formData.get("recordedById") as string;
  const category = formData.get("category") as string;
  const description = formData.get("description") as string;
  const amount = formData.get("amount") as string;

  try {
    await db.insert(expenses).values({
      stationId,
      recordedById,
      category,
      description,
      amount,
      date: new Date(),
    });

    revalidatePath("/gerant/expenses");
    return { success: true };
  } catch (error) {
    console.error("Error recording expense:", error);
    return { success: false, error: "Erreur lors de l'enregistrement de la dépense" };
  }
}

export async function recordDelivery(formData: FormData) {
  const stationId = formData.get("stationId") as string;
  const supplierId = formData.get("supplierId") as string;
  const tankId = formData.get("tankId") as string;
  const receivedById = formData.get("receivedById") as string;
  const quantityReceived = formData.get("quantityReceived") as string;
  const unitPrice = formData.get("unitPrice") as string;
  const deliveryNoteRef = formData.get("deliveryNoteRef") as string;

  const totalAmount = Number(quantityReceived) * Number(unitPrice);

  try {
    await db.transaction(async (tx) => {
      await tx.insert(deliveries).values({
        stationId,
        supplierId,
        tankId,
        receivedById,
        quantityOrdered: quantityReceived,
        quantityReceived,
        unitPrice,
        totalAmount: totalAmount.toString(),
        deliveryNoteRef,
        receivedAt: new Date(),
      });

      const [tank] = await tx.select().from(tanks).where(eq(tanks.id, tankId));
      if (tank) {
        const newStock = Number(tank.currentStock) + Number(quantityReceived);
        await tx.update(tanks)
          .set({ currentStock: newStock.toString() })
          .where(eq(tanks.id, tankId));
      }
    });

    revalidatePath("/gerant/tanks");
    return { success: true };
  } catch (error) {
    console.error("Error recording delivery:", error);
    return { success: false, error: "Erreur lors de l'enregistrement de la livraison" };
  }
}

export async function recordCashReceipt(shiftId: string, managerId: string, amountReceived: number, amountExpected: number, notes?: string) {
  const gap = amountReceived - amountExpected;
  const status = gap === 0 ? "COMPLETED" : "HAS_GAP";

  try {
    const result = await db.transaction(async (tx) => {
      const [receipt] = await tx.insert(cashReceipts).values({
        shiftId,
        managerId,
        amountExpected: amountExpected.toString(),
        amountReceived: amountReceived.toString(),
        gap: gap.toString(),
        status,
        notes,
      }).returning();

      const shift = await tx.query.shifts.findFirst({
        where: eq(shifts.id, shiftId)
      });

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
    return { success: false, error: "Erreur lors de l'encaissement" };
  }
}

export async function createPompisteDebt(pompisteId: string, shiftId: string, receiptId: string, amount: number) {
  try {
    await db.insert(pompisteDebts).values({
      pompisteId,
      shiftId,
      receiptId,
      amount: Math.abs(amount).toString(),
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
  const user = await getSessionUser();
  if (!user || (user.role !== 'CONTROLEUR' && user.role !== 'ADMIN' && user.role !== 'PDG')) {
    return { success: false, error: "Seul un contrôleur ou un administrateur peut modifier directement le stock physique." };
  }

  const tankId = formData.get("tankId") as string;
  const currentStock = formData.get("currentStock") as string;

  try {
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
  const user = await getSessionUser();
  if (!user) return { success: false, error: "Non authentifié" };

  const tankId = formData.get("tankId") as string;
  const currentStockValue = formData.get("currentStock") as string;
  const reason = formData.get("reason") as string || "Jaugeage manuel quotidien";

  try {
    const [tank] = await db.select().from(tanks).where(eq(tanks.id, tankId));

    await db.insert(approvalRequests).values({
      companyId: user.companyId!,
      stationId: user.stationId!,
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
  const user = await getSessionUser();
  if (!user || user.role !== 'GERANT') {
    return { success: false, error: "Action réservée au gérant" };
  }

  const tankId = formData.get("tankId") as string;
  const amountToAdd = Number(formData.get("amountToAdd"));

  try {
    const [tank] = await db.select().from(tanks).where(eq(tanks.id, tankId));
    const newStock = Number(tank.currentStock) + amountToAdd;

    await db.update(tanks)
      .set({
        currentStock: newStock.toString(),
        lastInventoryDate: new Date()
      })
      .where(eq(tanks.id, tankId));

    revalidatePath("/gerant/tanks");
    return { success: true };
  } catch (error) {
    return { success: false, error: "Erreur lors du ravitaillement" };
  }
}

export async function addSupplier(formData: FormData) {
  const companyId = formData.get("companyId") as string;
  const name = formData.get("name") as string;
  const phone = formData.get("phone") as string;
  const email = formData.get("email") as string;

  try {
    await db.insert(suppliers).values({
      companyId,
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
