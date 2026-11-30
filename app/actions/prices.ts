"use server";

import { db } from "@/db";
import { fuelPrices, users, approvalRequests } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getSessionUser } from "@/lib/auth";
import { sendPushNotification } from "@/lib/push/notifications";

/**
 * Le Gérant propose un nouveau prix
 */
export async function requestPriceChange(fuelType: "ESSENCE" | "GASOIL" | "AUTRE", newPrice: number) {
  const user = await getSessionUser();
  if (!user || user.role !== "GERANT") {
    throw new Error("Seul un gérant peut demander un changement de prix");
  }

  if (!user.stationId) throw new Error("Gérant non assigné à une station");

  try {
    await db.transaction(async (tx) => {
      // 1. Créer l'entrée dans fuel_prices (statut PENDING)
      const [newPriceRecord] = await tx.insert(fuelPrices).values({
        stationId: user.stationId!,
        fuelType,
        price: newPrice.toString(),
        status: "PENDING",
        requestedById: user.id,
      }).returning();

      // 2. Créer la demande d'approbation pour le Centre d'Approbation
      await tx.insert(approvalRequests).values({
        companyId: user.companyId!,
        stationId: user.stationId!,
        requesterId: user.id,
        type: "FUEL_PRICE",
        title: `Changement de prix : ${fuelType}`,
        description: `Proposition d'un nouveau tarif pour le carburant ${fuelType}. Ancien prix -> Nouveau prix : ${newPrice} FCFA`,
        amount: newPrice.toString(),
        relatedObjectId: newPriceRecord.id,
        status: "PENDING",
      });
    });
  } catch (error: any) {
    console.error("DÉTAIL ERREUR requestPriceChange:", error);
    throw new Error(error.message || "Erreur lors de la création de la demande");
  }

  // Notification (on entoure par un try/catch pour ne pas bloquer l'action principale)
  try {
    if (user.companyId) {
      const controllers = await db.query.users.findMany({
        where: and(
            eq(users.companyId, user.companyId),
            eq(users.role, "CONTROLEUR")
        )
      });

      for (const controller of controllers) {
        await sendPushNotification(controller.id, {
            title: "Demande de changement de prix",
            body: `La station demande un nouveau prix pour ${fuelType}: ${newPrice} FCFA`,
            url: "/controleur/approvals"
        });
      }
    }
  } catch (notifyError) {
    console.warn("Échec de l'envoi de la notification push:", notifyError);
  }

  revalidatePath("/gerant/prices");
  return { success: true };
}

/**
 * Le Contrôleur approuve le prix
 */
export async function approvePriceChange(priceId: string) {
  const user = await getSessionUser();
  if (!user || (user.role !== "CONTROLEUR" && user.role !== "PDG")) {
    throw new Error("Seul un contrôleur ou le PDG peut approuver un changement de prix");
  }

  await db.update(fuelPrices)
    .set({
      status: "APPROVED",
      approvedById: user.id,
      approvedAt: new Date(),
      activeFrom: new Date(),
    })
    .where(eq(fuelPrices.id, priceId));

  revalidatePath("/gerant/prices");
  revalidatePath("/controleur/approvals");
  return { success: true };
}
