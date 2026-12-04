"use server";

import { db } from "@/db";
import { pumps, tanks, nozzles, stations } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireTenantStation } from "@/lib/tenant-security";

async function requireManagerStation(stationId: string) {
  await requireTenantStation(
    ["GERANT"],
    stationId,
    "Accès réservé au gérant de cette station.",
  );
}

export async function createPump(formData: FormData) {
  const name = formData.get("name") as string;
  const stationId = formData.get("stationId") as string;
  const nozzleTypes = formData.getAll("nozzleTypes") as string[];

  if (!name || !stationId) {
    return { success: false, error: "Le nom de la pompe est requis" };
  }
  await requireManagerStation(stationId);

  try {
    await db.transaction(async (tx) => {
      const [newPump] = await tx.insert(pumps).values({
        name,
        stationId,
        status: "ACTIVE",
      }).returning();

      if (nozzleTypes && nozzleTypes.length > 0) {
        for (const fuelType of nozzleTypes) {
          await tx.insert(nozzles).values({
            pumpId: newPump.id,
            fuelType: fuelType as any,
            lastIndex: "0",
            status: "ACTIVE",
          });
        }
      }
    });

    revalidatePath("/gerant/equipments");
    return { success: true };
  } catch (error) {
    console.error("Error creating pump:", error);
    return { success: false, error: "Erreur lors de la création de la pompe" };
  }
}

export async function createTank(formData: FormData) {
  const name = formData.get("name") as string;
  const stationId = formData.get("stationId") as string;
  const fuelType = formData.get("fuelType") as string;
  const capacity = formData.get("capacity") as string;
  const currentStock = formData.get("currentStock") as string;
  const alertThreshold = formData.get("alertThreshold") as string;

  if (!name || !stationId || !fuelType || !capacity) {
    return { success: false, error: "Tous les champs obligatoires doivent être remplis" };
  }
  await requireManagerStation(stationId);

  try {
    await db.insert(tanks).values({
      name,
      stationId,
      fuelType: fuelType as any,
      capacity,
      currentStock: currentStock || "0",
      alertThreshold: alertThreshold || "500",
      lastInventoryDate: new Date(),
    });

    revalidatePath("/gerant/equipments");
    return { success: true };
  } catch (error) {
    console.error("Error creating tank:", error);
    return { success: false, error: "Erreur lors de la création de la cuve" };
  }
}
