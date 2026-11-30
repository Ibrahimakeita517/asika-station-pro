"use server";

import { db } from "@/db";
import { users } from "@/db/schema";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function getPompistes(stationId: string) {
  try {
    const pompistes = await db.query.users.findMany({
      where: and(
        eq(users.stationId, stationId),
        eq(users.role, "POMPISTE")
      ),
      orderBy: (users, { desc }) => [desc(users.createdAt)],
    });
    return { success: true, data: pompistes };
  } catch (error) {
    console.error("Error fetching pompistes:", error);
    return { success: false, error: "Erreur lors de la récupération des pompistes" };
  }
}

export async function createPompiste(formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const phone = formData.get("phone") as string;
  const password = formData.get("password") as string;
  const photoUrl = formData.get("photoUrl") as string;
  const stationId = formData.get("stationId") as string;
  const companyId = formData.get("companyId") as string;

  if (!name || !email || !stationId || !companyId || !phone || !password) {
    return { success: false, error: "Tous les champs (Nom, Email, Téléphone, Mot de passe) sont obligatoires" };
  }

  try {
    // Generate a simple ID for dev bypass
    const id = `pompiste_${Date.now()}`;

    await db.insert(users).values({
      id,
      name,
      email,
      phone,
      password,
      photoUrl,
      stationId,
      companyId,
      role: "POMPISTE",
      status: "ACTIVE",
    });

    revalidatePath("/gerant/pompistes");
    return { success: true };
  } catch (error) {
    console.error("Error creating pompiste:", error);
    return { success: false, error: "Erreur lors de la création du pompiste" };
  }
}

export async function toggleUserStatus(userId: string, currentStatus: string) {
  const newStatus = currentStatus === "ACTIVE" ? "INACTIVE" : "ACTIVE";

  try {
    await db.update(users)
      .set({ status: newStatus as any })
      .where(eq(users.id, userId));

    revalidatePath("/gerant/pompistes");
    return { success: true };
  } catch (error) {
    console.error("Error toggling user status:", error);
    return { success: false, error: "Erreur lors de la modification du statut" };
  }
}
