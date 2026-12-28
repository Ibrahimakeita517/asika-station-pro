"use server";

import { randomUUID } from "node:crypto";
import { db } from "@/db";
import { companies, stations, subscriptionPlans, subscriptions, users } from "@/db/schema";
import { eq, and, count, desc, gte, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { hashPassword } from "@/lib/password";
import { getTenantUser, requireTenantUser, requireTenantStation } from "@/lib/tenant-security";
import { canControllerCreateCompanyRole } from "@/lib/tenant-policy";
import { safeJSON } from "@/lib/utils";

export async function getPompistes(stationId: string) {
  try {
    const { companyId } = await requireTenantStation(
      ["GERANT"],
      stationId,
      "Vous n'êtes pas autorisé à consulter cette station.",
    );

    const pompistes = await db.query.users.findMany({
      where: and(
        eq(users.companyId, companyId),
        eq(users.stationId, stationId),
        eq(users.role, "POMPISTE")
      ),
      orderBy: (users, { desc }) => [desc(users.createdAt)],
    });

    // Sérialisation des dates pour Next.js 16
    const serializedPompistes = pompistes.map(p => ({
      ...p,
      createdAt: p.createdAt.toISOString()
    }));

    return safeJSON({ success: true, data: serializedPompistes });
  } catch (error) {
    console.error("Error fetching pompistes:", error);
    return safeJSON({ success: false, error: "Erreur lors de la récupération des pompistes" });
  }
}

export async function createPompiste(formData: FormData) {
  const name = formData.get("name") as string;
  const email = formData.get("email") as string;
  const phone = formData.get("phone") as string;
  const password = String(formData.get("password") || "");
  const photoUrl = formData.get("photoUrl") as string;
  const stationId = formData.get("stationId") as string;
  const requestedCompanyId = formData.get("companyId") as string;
  const normalizedPhone = phone.replace(/\D/g, "");

  if (!name || !email || !stationId || !requestedCompanyId || normalizedPhone.length < 8 || normalizedPhone.length > 15 || !password) {
    return safeJSON({ success: false, error: "Tous les champs (Nom, Email, Téléphone, Mot de passe) sont obligatoires" });
  }
  if (password.length < 8) {
    return safeJSON({ success: false, error: "Le mot de passe doit contenir au moins 8 caractères." });
  }

  const { companyId } = await requireTenantStation(
    ["GERANT"],
    stationId,
    "Vous n'êtes pas autorisé à créer un compte pour cette station.",
  );
  if (requestedCompanyId !== companyId) {
    return safeJSON({ success: false, error: "Vous n'êtes pas autorisé à créer un compte pour cette station." });
  }

  try {
    const result = await db.transaction(async (tx) => {
      await tx.select({ id: companies.id })
        .from(companies)
        .where(eq(companies.id, companyId))
        .for("update");

      const currentSubscription = await tx.query.subscriptions.findFirst({
        where: and(
          eq(subscriptions.companyId, companyId),
          inArray(subscriptions.status, ["ACTIVE", "PENDING"]),
          gte(subscriptions.endDate, new Date()),
        ),
        with: { plan: true },
        orderBy: [desc(subscriptions.createdAt)],
      });
      if (!currentSubscription) {
        return { success: false, error: "Aucun abonnement valide n'est associé à cette entreprise." };
      }

      const existingPhone = await tx.query.users.findFirst({
        where: eq(users.phone, normalizedPhone),
        columns: { id: true },
      });
      if (existingPhone) {
        return { success: false, error: "Ce numéro est déjà associé à un compte." };
      }

      const [userCount] = await tx.select({ value: count() }).from(users).where(eq(users.companyId, companyId));
      if (userCount.value >= currentSubscription.plan.maxUsers) {
        return { success: false, error: "La limite d'utilisateurs du forfait est atteinte." };
      }

      await tx.insert(users).values({
        id: `pompiste_${randomUUID()}`,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: normalizedPhone,
        password: hashPassword(password),
        photoUrl,
        stationId,
        companyId,
        role: "POMPISTE",
        status: "ACTIVE",
      });

      return { success: true };
    });

    if (!result.success) return safeJSON(result);
    revalidatePath("/gerant/pompistes");
    return safeJSON({ success: true });
  } catch (error) {
    console.error("Error creating pompiste:", error);
    return safeJSON({ success: false, error: error instanceof Error ? error.message : "Erreur lors de la création du pompiste" });
  }
}

export async function getControllerAccountSummary() {
  const controller = await getTenantUser(["CONTROLEUR"]);
  if (!controller) {
    return safeJSON({ success: false as const, error: "Accès réservé au contrôleur de l'entreprise." });
  }

  const [currentSubscription, companyUsers, companyStations] = await Promise.all([
    db.query.subscriptions.findFirst({
      where: and(
        eq(subscriptions.companyId, controller.companyId),
        inArray(subscriptions.status, ["ACTIVE", "PENDING"]),
        gte(subscriptions.endDate, new Date()),
      ),
      with: { plan: true },
      orderBy: [desc(subscriptions.createdAt)],
    }),
    db.query.users.findMany({
      where: eq(users.companyId, controller.companyId),
      columns: {
        id: true,
        name: true,
        phone: true,
        role: true,
        status: true,
        createdAt: true,
      },
      orderBy: [desc(users.createdAt)],
    }),
    db.query.stations.findMany({
      where: eq(stations.companyId, controller.companyId),
      columns: { id: true, name: true },
      orderBy: [stations.createdAt],
    }),
  ]);

  return safeJSON({
    success: true as const,
    plan: currentSubscription?.plan ? {
      ...currentSubscription.plan,
      createdAt: currentSubscription.plan.createdAt.toISOString()
    } : null,
    usedUsers: companyUsers.length,
    users: companyUsers.map(u => ({
      ...u,
      createdAt: u.createdAt.toISOString()
    })),
    stations: companyStations,
  });
}

export async function createCompanyUser(input: {
  name: string;
  phone: string;
  password: string;
  role: string;
  stationId?: string;
}) {
  const controller = await getTenantUser(["CONTROLEUR"]);
  if (!controller) {
    return safeJSON({ success: false, error: "Accès réservé au contrôleur de l'entreprise." });
  }

  const name = String(input?.name || "").trim();
  const phone = String(input?.phone || "").replace(/\D/g, "");
  const password = String(input?.password || "");
  const role = String(input?.role || "");
  if (role === "PDG") {
    return safeJSON({ success: false, error: "Un contrôleur ne peut pas créer un compte PDG. Cette création doit passer par la procédure d'administration de l'entreprise." });
  }
  if (!canControllerCreateCompanyRole(role)) {
    return safeJSON({ success: false, error: "Le rôle sélectionné n'est pas autorisé pour un contrôleur. Seuls les rôles gérant et pompiste peuvent être créés ici." });
  }
  if (!name || phone.length < 8 || phone.length > 15 || password.length < 8) {
    return safeJSON({ success: false, error: "Vérifiez les informations, le rôle et le mot de passe (8 caractères minimum)." });
  }

  const stationId = input.stationId;
  if (!stationId) {
    return safeJSON({ success: false, error: "Sélectionnez une station pour ce rôle." });
  }

  try {
    const result = await db.transaction(async (tx) => {
      await tx.select({ id: companies.id })
        .from(companies)
        .where(eq(companies.id, controller.companyId!))
        .for("update");

      if (stationId) {
        const station = await tx.query.stations.findFirst({
          where: and(
            eq(stations.id, stationId),
            eq(stations.companyId, controller.companyId!),
          ),
          columns: { id: true },
        });
        if (!station) return { success: false, error: "La station sélectionnée n'appartient pas à votre entreprise." };
      }

      const duplicatePhone = await tx.query.users.findFirst({
        where: eq(users.phone, phone),
        columns: { id: true },
      });
      if (duplicatePhone) return { success: false, error: "Ce numéro est déjà associé à un compte." };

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

      const [userCount] = await tx.select({ value: count() })
        .from(users)
        .where(eq(users.companyId, controller.companyId!));
      if (userCount.value >= currentSubscription.plan.maxUsers) {
        return { success: false, error: `Limite atteinte : ${currentSubscription.plan.maxUsers} utilisateurs maximum pour votre forfait.` };
      }

      await tx.insert(users).values({
        id: `company_user_${randomUUID()}`,
        companyId: controller.companyId!,
        stationId,
        name,
        email: `account.${phone}@stationpro.invalid`,
        phone,
        password: hashPassword(password),
        role,
        status: "ACTIVE",
      });

      return { success: true };
    });

    if (result.success) {
      revalidatePath("/controleur/users");
      revalidatePath("/controleur/dashboard");
    }
    return safeJSON(result);
  } catch (error) {
    console.error("Error creating company user:", error);
    return safeJSON({ success: false, error: error instanceof Error ? error.message : "Erreur lors de la création du compte." });
  }
}

export async function toggleUserStatus(userId: string, _currentStatus: string) {
  const { companyId, stationId } = await requireTenantStation(
    ["GERANT"],
    undefined,
    "Action réservée au gérant de l'entreprise.",
  );

  try {
    const updated = await db.transaction(async (tx) => {
      const target = await tx.query.users.findFirst({
        where: and(
          eq(users.id, userId),
          eq(users.companyId, companyId),
          eq(users.stationId, stationId),
          eq(users.role, "POMPISTE"),
        ),
        columns: { status: true },
      });
      if (!target) return false;
      await tx.update(users)
        .set({ status: target.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" })
        .where(and(
          eq(users.id, userId),
          eq(users.companyId, companyId),
          eq(users.stationId, stationId),
          eq(users.role, "POMPISTE"),
        ));
      return true;
    });
    if (!updated) {
      return safeJSON({ success: false, error: "Pompiste introuvable dans votre station." });
    }

    revalidatePath("/gerant/pompistes");
    return safeJSON({ success: true });
  } catch (error) {
    console.error("Error toggling user status:", error);
    return safeJSON({ success: false, error: "Erreur lors de la modification du statut" });
  }
}
