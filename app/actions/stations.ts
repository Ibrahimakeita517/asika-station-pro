"use server";

import { db } from "@/db";
import { companies, stations, subscriptions } from "@/db/schema";
import { and, count, desc, eq, gte, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { getTenantUser } from "@/lib/tenant-security";
import { safeJSON } from "@/lib/utils";

const controllerStationPlanNames = ["STANDARD", "PREMIUM"];

type CreateControllerStationResult =
  | { success: true; stationId: string }
  | { success: false; error: string };

export async function getControllerStationsSummary() {
  const controller = await getTenantUser(["CONTROLEUR"]);
  if (!controller) {
    return safeJSON({ success: false as const, error: "Accès réservé au contrôleur de l'entreprise." });
  }

  const [currentSubscription, companyStations] = await Promise.all([
    db.query.subscriptions.findFirst({
      where: and(
        eq(subscriptions.companyId, controller.companyId),
        inArray(subscriptions.status, ["ACTIVE", "PENDING"]),
        gte(subscriptions.endDate, new Date()),
      ),
      with: { plan: true },
      orderBy: [desc(subscriptions.createdAt)],
    }),
    db.query.stations.findMany({
      where: eq(stations.companyId, controller.companyId),
      columns: { id: true, name: true, location: true },
      orderBy: [stations.createdAt],
    }),
  ]);

  return safeJSON({
    success: true as const,
    plan: currentSubscription?.plan
      ? {
          name: currentSubscription.plan.name,
          maxStations: currentSubscription.plan.maxStations,
        }
      : null,
    stations: companyStations,
  });
}

export async function createControllerStation(input: { name: string; location: string }): Promise<CreateControllerStationResult> {
  const controller = await getTenantUser(["CONTROLEUR"]);
  if (!controller) {
    return safeJSON({ success: false, error: "Accès réservé au contrôleur de l'entreprise." });
  }

  const name = String(input?.name || "").trim();
  const location = String(input?.location || "").trim();
  if (!name) {
    return safeJSON({ success: false, error: "Le nom de la station est obligatoire." });
  }

  try {
    const result = await db.transaction(async (tx): Promise<CreateControllerStationResult> => {
      await tx.select({ id: companies.id })
        .from(companies)
        .where(eq(companies.id, controller.companyId!))
        .for("update");

      const currentSubscription = await tx.query.subscriptions.findFirst({
        where: and(
          eq(subscriptions.companyId, controller.companyId!),
          inArray(subscriptions.status, ["ACTIVE", "PENDING"]),
          gte(subscriptions.endDate, new Date()),
        ),
        with: { plan: true },
        orderBy: [desc(subscriptions.createdAt)],
      });

      if (!currentSubscription) {
        return { success: false, error: "Aucun abonnement valide n'est associé à votre entreprise." };
      }

      const plan = currentSubscription.plan;
      if (!controllerStationPlanNames.includes(plan.name.trim().toUpperCase())) {
        return { success: false, error: "La création de stations est disponible avec les forfaits STANDARD et PREMIUM." };
      }

      const [stationCount] = await tx.select({ value: count() })
        .from(stations)
        .where(eq(stations.companyId, controller.companyId!));
      if (stationCount.value >= plan.maxStations) {
        return { success: false, error: `Limite atteinte : ${plan.maxStations} stations maximum pour votre forfait.` };
      }

      const [station] = await tx.insert(stations).values({
        companyId: controller.companyId!,
        name,
        location: location || null,
      }).returning({ id: stations.id });

      return { success: true, stationId: station.id };
    });

    if (result.success) {
      revalidatePath("/controleur/stations");
      revalidatePath("/controleur/dashboard");
      revalidatePath("/controleur/users");
      revalidatePath("/pdg/stations");
    }

    return safeJSON(result);
  } catch (error) {
    console.error("Error creating controller station:", error);
    return safeJSON({ success: false, error: error instanceof Error ? error.message : "Erreur lors de la création de la station." });
  }
}
