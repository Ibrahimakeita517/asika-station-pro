"use server";

import { db } from "@/db";
import { fuelPrices, users, approvalRequests, stations } from "@/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireTenantStation, requireTenantUser } from "@/lib/tenant-security";
import { sendPushNotification } from "@/lib/push/notifications";
import { convertToXof, getCompanyCurrencyConfig } from "@/lib/company-currency";
import { formatCompanyCurrency } from "@/lib/currency-shared";
import { safeJSON } from "@/lib/utils";

/**
 * Le Gérant propose un nouveau prix
 */
export async function requestPriceChange(fuelType: "ESSENCE" | "GASOIL" | "AUTRE", newPrice: number) {
  const { user, stationId, companyId } = await requireTenantStation(
    ["GERANT"],
    undefined,
    "Seul un gérant peut demander un changement de prix.",
  );
  if (!Number.isFinite(newPrice) || newPrice <= 0) {
    return safeJSON({ success: false, error: "Le prix ou l'entreprise est invalide." });
  }
  const currencyConfig = await getCompanyCurrencyConfig(companyId);
  const newPriceXof = convertToXof(newPrice, currencyConfig.currency, currencyConfig.rates);

  try {
    await db.transaction(async (tx) => {
      const [station] = await tx.select({ id: stations.id })
        .from(stations)
        .where(and(
          eq(stations.id, stationId),
          eq(stations.companyId, companyId),
        ))
        .limit(1);
      if (!station) throw new Error("La station n'appartient pas à votre entreprise.");

      // 1. Créer l'entrée dans fuel_prices (statut PENDING)
      const [newPriceRecord] = await tx.insert(fuelPrices).values({
        stationId,
        fuelType,
        price: newPriceXof.toString(),
        status: "PENDING",
        requestedById: user.id,
      }).returning();

      // 2. Créer la demande d'approbation pour le Centre d'Approbation
      await tx.insert(approvalRequests).values({
        companyId,
        stationId,
        requesterId: user.id,
        type: "FUEL_PRICE",
        title: `Changement de prix : ${fuelType}`,
        description: `Proposition d'un nouveau tarif pour le carburant ${fuelType}.`,
        amount: newPriceXof.toString(),
        relatedObjectId: newPriceRecord.id,
        status: "PENDING",
      });
    });
  } catch (error: any) {
    console.error("DÉTAIL ERREUR requestPriceChange:", error);
    return safeJSON({ success: false, error: error.message || "Erreur lors de la création de la demande" });
  }

  // Notification (on entoure par un try/catch pour ne pas bloquer l'action principale)
  try {
    const controllers = await db.query.users.findMany({
        where: and(
            eq(users.companyId, companyId),
            eq(users.role, "CONTROLEUR")
        )
      });

    for (const controller of controllers) {
      await sendPushNotification(controller.id, {
        title: "Demande de changement de prix",
        body: `La station demande un nouveau prix pour ${fuelType}: ${formatCompanyCurrency(newPriceXof, currencyConfig.currency, currencyConfig.rates)}`,
        url: "/controleur/approvals"
      });
    }
  } catch (notifyError) {
    console.warn("Échec de l'envoi de la notification push:", notifyError);
  }

  revalidatePath("/gerant/prices");
  return safeJSON({ success: true });
}

/**
 * Le Contrôleur approuve le prix
 */
export async function approvePriceChange(priceId: string) {
  const user = await requireTenantUser(
    ["CONTROLEUR", "PDG"],
    "Seul un contrôleur ou le PDG peut approuver un changement de prix.",
  );

  const [authorizedPrice] = await db.select({ id: fuelPrices.id })
    .from(fuelPrices)
    .innerJoin(stations, eq(fuelPrices.stationId, stations.id))
    .where(and(
      eq(fuelPrices.id, priceId),
      eq(fuelPrices.status, "PENDING"),
      eq(stations.companyId, user.companyId),
    ))
    .limit(1);
  if (!authorizedPrice) {
    return safeJSON({ success: false, error: "Cette demande de prix n'appartient pas à votre entreprise ou n'est plus en attente." });
  }

  await db.update(fuelPrices)
    .set({
      status: "APPROVED",
      approvedById: user.id,
      approvedAt: new Date(),
      activeFrom: new Date(),
    })
    .where(and(
      eq(fuelPrices.id, priceId),
      eq(fuelPrices.status, "PENDING"),
    ));

  revalidatePath("/gerant/prices");
  revalidatePath("/controleur/approvals");
  return safeJSON({ success: true });
}
