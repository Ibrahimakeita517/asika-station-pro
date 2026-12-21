"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  companies,
  subscriptions,
  subscriptionPlans,
  subscriptionPayments,
  users,
  stations,
  pumps,
  invoices,
  supportTickets,
  platformAuditLogs,
  platformSecurityEvents,
  platformSettings,
} from "@/db/schema";
import { eq, sql, desc, count, sum, and, gte, lt, or, inArray } from "drizzle-orm";
import { hashPassword } from "@/lib/password";
import { requirePlatformAdmin as requirePlatformAdminContext } from "@/lib/tenant-security";
import { DEFAULT_TRIAL_PERIOD_DAYS } from "@/lib/subscription-policy";
import { isCompanyStatusAccessible } from "@/lib/tenant-policy";

const requirePlatformAdmin = requirePlatformAdminContext;

export async function createPlatformAdmin(data: {
  name: string;
  email: string;
  role: "ADMIN" | "SUPERADMIN";
  password: string;
  permissions: string[];
}) {
  const admin = await requirePlatformAdmin();

  // Seul un SUPERADMIN peut créer un autre SUPERADMIN
  if (data.role === "SUPERADMIN" && admin.role !== "SUPERADMIN") {
    throw new Error("Seul un Super Administrateur peut créer un autre Super Administrateur.");
  }

  const email = data.email.toLowerCase().trim();
  const existing = await db.query.users.findFirst({
    where: eq(users.email, email)
  });

  if (existing) {
    throw new Error("Cet email est déjà utilisé.");
  }

  const userId = `admin_${randomUUID()}`;
  await db.transaction(async (tx) => {
    await tx.insert(users).values({
      id: userId,
      name: data.name,
      email: email,
      password: hashPassword(data.password),
      role: data.role,
      permissions: JSON.stringify(data.permissions),
      status: "ACTIVE",
    });

    await tx.insert(platformAuditLogs).values({
      userId: admin.id,
      action: "PLATFORM_ADMIN_CREATED",
      entityType: "USER",
      entityId: userId,
      newValue: JSON.stringify({ name: data.name, email, role: data.role }),
    });
  });

  revalidatePath("/superadmin/admins");
  return { success: true };
}

export async function updatePlatformAdmin(userId: string, data: {
  name: string;
  email: string;
  role: "ADMIN" | "SUPERADMIN";
  password?: string;
  permissions: string[];
}) {
  const admin = await requirePlatformAdmin();

  // Seul un SUPERADMIN peut promouvoir/modifier un autre SUPERADMIN
  if (data.role === "SUPERADMIN" && admin.role !== "SUPERADMIN") {
    throw new Error("Seul un Super Administrateur peut gérer un autre Super Administrateur.");
  }

  const email = data.email.toLowerCase().trim();

  // Vérifier si l'email est déjà pris par un AUTRE utilisateur
  const existing = await db.query.users.findFirst({
    where: and(eq(users.email, email), sql`${users.id} != ${userId}`)
  });

  if (existing) {
    throw new Error("Cet email est déjà utilisé par un autre compte.");
  }

  const oldUser = await db.query.users.findFirst({
    where: eq(users.id, userId)
  });
  if (!oldUser) throw new Error("Utilisateur introuvable");

  const updateData: any = {
    name: data.name,
    email: email,
    role: data.role,
    permissions: JSON.stringify(data.permissions),
  };

  if (data.password && data.password.trim().length > 0) {
    updateData.password = hashPassword(data.password);
  }

  await db.transaction(async (tx) => {
    await tx.update(users)
      .set(updateData)
      .where(eq(users.id, userId));

    await tx.insert(platformAuditLogs).values({
      userId: admin.id,
      action: "PLATFORM_ADMIN_UPDATED",
      entityType: "USER",
      entityId: userId,
      oldValue: JSON.stringify({
        name: oldUser.name,
        email: oldUser.email,
        role: oldUser.role,
        permissions: oldUser.permissions
      }),
      newValue: JSON.stringify({
        name: data.name,
        email: email,
        role: data.role,
        permissions: updateData.permissions
      }),
    });
  });

  revalidatePath("/superadmin/admins");
  return { success: true };
}

export async function updateUserStatus(userId: string, status: "ACTIVE" | "INACTIVE") {
  const admin = await requirePlatformAdmin();
  if (!["ACTIVE", "INACTIVE"].includes(status)) throw new Error("Statut invalide");

  const oldUser = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { status: true }
  });

  await db.transaction(async (tx) => {
    await tx.update(users)
      .set({ status })
      .where(eq(users.id, userId));

    await tx.insert(platformAuditLogs).values({
      userId: admin.id,
      action: "PLATFORM_USER_STATUS_UPDATED",
      entityType: "USER",
      entityId: userId,
      oldValue: JSON.stringify({ status: oldUser?.status }),
      newValue: JSON.stringify({ status }),
    });
  });

  revalidatePath("/superadmin/admins");
  return { success: true };
}

export async function deleteUser(userId: string) {
  const admin = await requirePlatformAdmin();

  // Sécurité : Un admin ne peut pas se supprimer lui-même
  if (admin.id === userId) {
    throw new Error("Vous ne pouvez pas supprimer votre propre compte.");
  }

  const oldUser = await db.query.users.findFirst({
    where: eq(users.id, userId)
  });

  await db.transaction(async (tx) => {
    await tx.delete(users).where(eq(users.id, userId));

    await tx.insert(platformAuditLogs).values({
      userId: admin.id,
      action: "PLATFORM_USER_DELETED",
      entityType: "USER",
      entityId: userId,
      oldValue: JSON.stringify(oldUser ? { name: oldUser.name, email: oldUser.email, role: oldUser.role } : null),
    });
  });

  revalidatePath("/superadmin/admins");
  return { success: true };
}

export async function getSuperAdminStats(year = new Date().getFullYear()) {
  await requirePlatformAdmin();

  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    throw new Error("Année de rapport invalide.");
  }

  const [totalCompanies] = await db.select({ value: count() }).from(companies);
  const [activeCompanies] = await db
    .select({ value: count() })
    .from(companies)
    .where(eq(companies.status, "ACTIVE"));
  const [trialCompanies] = await db
    .select({ value: count() })
    .from(companies)
    .where(eq(companies.status, "TRIAL"));
  const [totalStations] = await db.select({ value: count() }).from(stations);
  const [totalUsers] = await db.select({ value: count() }).from(users);

  const [activeSubscriptions] = await db
    .select({ value: count() })
    .from(subscriptions)
    .where(eq(subscriptions.status, "ACTIVE"));

  const [totalRevenueResult] = await db
    .select({ value: sum(subscriptionPayments.amount) })
    .from(subscriptionPayments)
    .where(eq(subscriptionPayments.status, "CONFIRMED"));

  const [pendingPaymentsCount] = await db
    .select({ value: count() })
    .from(subscriptionPayments)
    .where(eq(subscriptionPayments.status, "PENDING"));

  // Fetch recent payments
  const recentPayments = await db.query.subscriptionPayments.findMany({
    with: {
      company: true,
    },
    orderBy: [desc(subscriptionPayments.paymentDate)],
    limit: 5,
  });

  // Fetch plan distribution
  const plans = await db.select({
    name: subscriptionPlans.name,
    count: count(subscriptions.id)
  })
  .from(subscriptionPlans)
  .leftJoin(subscriptions, eq(subscriptionPlans.id, subscriptions.planId))
  .groupBy(subscriptionPlans.name);

  // Fetch confirmed revenue for the selected year.
  const monthlyRevenue = await db.select({
    month: sql<string>`TO_CHAR(${subscriptionPayments.paymentDate}, 'MM')`,
    total: sum(subscriptionPayments.amount),
  })
    .from(subscriptionPayments)
    .where(and(
      eq(subscriptionPayments.status, "CONFIRMED"),
      gte(subscriptionPayments.paymentDate, new Date(year, 0, 1)),
      lt(subscriptionPayments.paymentDate, new Date(year + 1, 0, 1)),
    ))
    .groupBy(
      sql`TO_CHAR(${subscriptionPayments.paymentDate}, 'MM')`,
      sql`DATE_TRUNC('month', ${subscriptionPayments.paymentDate})`,
    )
    .orderBy(sql`DATE_TRUNC('month', ${subscriptionPayments.paymentDate})`);

  const revenueByMonth = new Map(
    monthlyRevenue.map((row) => [Number(row.month), Number(row.total || 0)]),
  );
  const revenueHistory = Array.from({ length: 12 }, (_, index) => ({
    month: new Date(year, index, 1).toLocaleString("fr-FR", { month: "short" }).replace(".", "").toUpperCase(),
    amount: revenueByMonth.get(index + 1) || 0,
  }));

  return {
    totalCompanies: totalCompanies.value,
    activeCompanies: activeCompanies.value,
    trialCompanies: trialCompanies.value,
    totalStations: totalStations.value,
    totalUsers: totalUsers.value,
    activeSubscriptions: activeSubscriptions.value,
    totalRevenue: totalRevenueResult.value || "0",
    pendingPayments: pendingPaymentsCount.value,
    recentPayments: recentPayments.map(p => ({
      ...p,
      paymentDate: p.paymentDate.toISOString(),
      verifiedAt: p.verifiedAt?.toISOString() || null,
      company: p.company ? {
        ...p.company,
        createdAt: p.company.createdAt.toISOString()
      } : null
    })),
    planDistribution: plans.map(p => ({
      label: p.name,
      count: Number(p.count),
      percent: totalCompanies.value > 0 ? (Number(p.count) / totalCompanies.value) * 100 : 0
    })),
    revenueHistory,
  };
}

export async function getPlatformHealth() {
  await requirePlatformAdmin();

  const startedAt = Date.now();
  await db.execute(sql`SELECT 1`);
  const databaseLatencyMs = Date.now() - startedAt;
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const [blockedLogins] = await db
    .select({ value: count() })
    .from(platformSecurityEvents)
    .where(and(
      eq(platformSecurityEvents.eventType, "LOGIN_BLOCKED"),
      gte(platformSecurityEvents.createdAt, since),
    ));

  const latestBackup = await db.query.platformAuditLogs.findFirst({
    where: and(
      eq(platformAuditLogs.entityType, "BACKUP"),
      eq(platformAuditLogs.action, "BACKUP_COMPLETED"),
    ),
    orderBy: [desc(platformAuditLogs.createdAt)],
    columns: { createdAt: true },
  });

  return {
    databaseLatencyMs,
    blockedLoginsLast24Hours: blockedLogins.value,
    latestBackupAt: latestBackup?.createdAt?.toISOString() ?? null,
  };
}

export async function getCompanyById(id: string) {
  await requirePlatformAdmin();
  if (!isValidCompanyId(id)) throw new Error("ID invalide");

  const company = await db.query.companies.findFirst({
    where: eq(companies.id, id),
    with: {
      subscriptions: {
        with: { plan: true },
        orderBy: [desc(subscriptions.createdAt)],
      },
      stations: true,
      users: true
    }
  });

  if (!company) throw new Error("Entreprise introuvable");

  const currentSubscription = company.subscriptions[0] || null;

  return {
    ...company,
    createdAt: company.createdAt.toISOString(),
    subscriptions: company.subscriptions.map(s => ({
      ...s,
      startDate: s.startDate.toISOString(),
      endDate: s.endDate.toISOString(),
      createdAt: s.createdAt.toISOString()
    })),
    stations: company.stations.map(s => ({ ...s, createdAt: s.createdAt.toISOString() })),
    users: company.users.map(u => ({ ...u, createdAt: u.createdAt.toISOString() })),
    currentSubscription: currentSubscription ? {
      ...currentSubscription,
      startDate: currentSubscription.startDate.toISOString(),
      endDate: currentSubscription.endDate.toISOString(),
      createdAt: currentSubscription.createdAt.toISOString()
    } : null
  };
}

export async function getCompanyPaymentHistory(companyId: string) {
  await requirePlatformAdmin();
  if (!isValidCompanyId(companyId)) throw new Error("ID invalide");

  const payments = await db.query.subscriptionPayments.findMany({
    where: eq(subscriptionPayments.companyId, companyId),
    orderBy: [desc(subscriptionPayments.paymentDate)],
    limit: 24
  });

  // Calculate monthly stats for the chart
  const monthlyStats = await db.select({
    month: sql<string>`TO_CHAR(${subscriptionPayments.paymentDate}, 'MM/YY')`,
    total: sum(subscriptionPayments.amount),
    count: count(subscriptionPayments.id)
  })
  .from(subscriptionPayments)
  .where(and(
    eq(subscriptionPayments.companyId, companyId),
    eq(subscriptionPayments.status, "CONFIRMED")
  ))
  .groupBy(sql`TO_CHAR(${subscriptionPayments.paymentDate}, 'MM/YY')`)
  .orderBy(sql`MIN(${subscriptionPayments.paymentDate})`);

  return {
    payments: payments.map(p => ({
      ...p,
      paymentDate: p.paymentDate.toISOString(),
      verifiedAt: p.verifiedAt?.toISOString() || null,
    })),
    chartData: monthlyStats.map(s => ({
      month: s.month,
      amount: Number(s.total || 0),
      count: Number(s.count || 0)
    }))
  };
}

export async function setCompanyTrial(companyId: string, days: number) {
  await requirePlatformAdmin();
  if (days <= 0) throw new Error("Le nombre de jours doit être supérieur à 0");

  const endDate = new Date();
  endDate.setDate(endDate.getDate() + days);

  // On cherche un plan "BASIC" ou le premier disponible pour l'essai
  const plans = await db.select().from(subscriptionPlans).limit(1);
  if (plans.length === 0) throw new Error("Aucun plan disponible pour créer l'essai");

  await db.transaction(async (tx) => {
    await tx.update(companies).set({ status: "TRIAL" }).where(eq(companies.id, companyId));

    // Annuler les anciens abonnements
    await tx.update(subscriptions).set({ status: "CANCELLED" }).where(eq(subscriptions.companyId, companyId));

    await tx.insert(subscriptions).values({
      companyId,
      planId: plans[0].id,
      startDate: new Date(),
      endDate: endDate,
      status: "ACTIVE",
      billingIntervalMonths: 0 // Spécial pour essai
    });
  });

  revalidatePath("/superadmin/companies");
  return { success: true };
}

export async function getCompaniesList() {
  await requirePlatformAdmin();
  const data = await db.query.companies.findMany({
    orderBy: [desc(companies.createdAt)],
  });

  // Manually count stations and users for each company
  const results = await Promise.all(data.map(async (company) => {
    const [stationsCount] = await db.select({ value: count() }).from(stations).where(eq(stations.companyId, company.id));
    const [usersCount] = await db.select({ value: count() }).from(users).where(eq(users.companyId, company.id));

    // Get current subscription
    const currentSub = await db.query.subscriptions.findFirst({
      where: eq(subscriptions.companyId, company.id),
      orderBy: [desc(subscriptions.createdAt)],
      with: {
        plan: true
      }
    });

    return {
      ...company,
      createdAt: company.createdAt.toISOString(),
      stationsCount: stationsCount.value,
      usersCount: usersCount.value,
      currentSubscription: currentSub ? {
        ...currentSub,
        startDate: currentSub.startDate.toISOString(),
        endDate: currentSub.endDate.toISOString(),
        createdAt: currentSub.createdAt.toISOString(),
      } : null
    };
  }));

  return results;
}

function isValidCompanyId(companyId: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(companyId);
}

export async function getCompanyPdgUsers(companyId: string) {
  await requirePlatformAdmin();
  if (typeof companyId !== "string" || !isValidCompanyId(companyId)) {
    throw new Error("Identifiant d'entreprise invalide.");
  }

  const [company] = await db.select({ id: companies.id })
    .from(companies)
    .where(eq(companies.id, companyId))
    .limit(1);
  if (!company) throw new Error("Entreprise introuvable.");

  const pdgUsers = await db.query.users.findMany({
    where: and(
      eq(users.companyId, companyId),
      eq(users.role, "PDG"),
    ),
    columns: {
      id: true,
      name: true,
      phone: true,
      status: true,
      createdAt: true,
    },
    orderBy: [desc(users.createdAt)],
  });

  return pdgUsers.map(u => ({
    ...u,
    createdAt: u.createdAt.toISOString()
  }));
}

export async function createCompanyPdgAccount(data: {
  companyId: string;
  name: string;
  phone: string;
  password: string;
}) {
  const admin = await requirePlatformAdmin();
  if (!data || typeof data !== "object") {
    throw new Error("Les informations du compte PDG sont invalides.");
  }

  const companyId = typeof data.companyId === "string" ? data.companyId.trim() : "";
  const name = typeof data.name === "string" ? data.name.trim() : "";
  const phone = typeof data.phone === "string" ? data.phone.replace(/\D/g, "") : "";
  const password = typeof data.password === "string" ? data.password : "";
  if (!isValidCompanyId(companyId)) {
    return { success: false as const, error: "Identifiant d'entreprise invalide." };
  }

  if (!name || name.length > 120 || phone.length < 8 || phone.length > 15 || password.length < 8) {
    return { success: false as const, error: "Vérifiez le nom, le téléphone (8 à 15 chiffres) et le mot de passe (8 caractères minimum)." };
  }

  try {
    const result = await db.transaction(async (tx) => {
      const [company] = await tx.select({
        id: companies.id,
        status: companies.status,
      })
        .from(companies)
        .where(eq(companies.id, companyId))
        .for("update")
        .limit(1);
      if (!company) return { success: false as const, error: "Entreprise introuvable." };
      if (!isCompanyStatusAccessible(company.status)) {
        return { success: false as const, error: "Réactivez l'entreprise avant de créer son compte PDG." };
      }

      const email = `pdg.${phone}@stationpro.invalid`;
      const existingAccount = await tx.query.users.findFirst({
        where: or(eq(users.phone, phone), eq(users.email, email)),
        columns: { id: true },
      });
      if (existingAccount) {
        return { success: false as const, error: "Ce numéro est déjà associé à un compte." };
      }

      const currentSubscription = await tx.query.subscriptions.findFirst({
        where: and(
          eq(subscriptions.companyId, company.id),
          inArray(subscriptions.status, ["ACTIVE", "PENDING"]),
          gte(subscriptions.endDate, new Date()),
        ),
        with: { plan: true },
        orderBy: [desc(subscriptions.createdAt)],
      });
      if (!currentSubscription) {
        return { success: false as const, error: "Aucun abonnement valide n'est associé à cette entreprise." };
      }

      const [userCount] = await tx.select({ value: count() })
        .from(users)
        .where(eq(users.companyId, company.id));
      if (userCount.value >= currentSubscription.plan.maxUsers) {
        return {
          success: false as const,
          error: `Limite atteinte : ${currentSubscription.plan.maxUsers} utilisateurs maximum pour le forfait de cette entreprise.`,
        };
      }

      const userId = `pdg_${randomUUID()}`;
      await tx.insert(users).values({
        id: userId,
        companyId: company.id,
        stationId: null,
        name,
        email,
        phone,
        password: hashPassword(password),
        role: "PDG",
        status: "ACTIVE",
      });

      await tx.insert(platformAuditLogs).values({
        userId: admin.id,
        action: "COMPANY_PDG_CREATED",
        entityType: "USER",
        entityId: userId,
        newValue: JSON.stringify({ companyId: company.id, name, phone, role: "PDG" }),
      });

      return { success: true as const, user: { id: userId, name, phone, status: "ACTIVE" as const } };
    });

    if (result.success) revalidatePath("/superadmin/companies");
    return {
      ...result,
      user: result.user ? {
        ...result.user,
        createdAt: new Date().toISOString() // Or fetch if needed, but it's a new user
      } : undefined
    };
  } catch (error) {
    console.error("Error creating company PDG account:", error);
    return { success: false as const, error: "Une erreur est survenue pendant la création du compte PDG." };
  }
}

export async function createCompany(data: { name: string; email?: string; phone?: string; address?: string; nif?: string }) {
  const admin = await requirePlatformAdmin();
  const name = data?.name?.trim();
  if (!name) throw new Error("Le nom de l'entreprise est obligatoire.");

  const result = await db.transaction(async (tx) => {
    const [newCompany] = await tx.insert(companies).values({
      name,
      email: data.email,
      phone: data.phone,
      address: data.address,
      nif: data.nif,
      status: "TRIAL",
    }).returning();

    await tx.insert(platformAuditLogs).values({
      userId: admin.id,
      action: "COMPANY_CREATED",
      entityType: "COMPANY",
      entityId: newCompany.id,
      newValue: JSON.stringify(newCompany),
    });

    return newCompany;
  });

  revalidatePath("/superadmin/companies");
  return {
    ...result,
    createdAt: result.createdAt.toISOString()
  };
}

export async function updateCompanyStatus(
  companyId: string,
  status: "TRIAL" | "ACTIVE" | "SUSPENDED" | "EXPIRED" | "ARCHIVED",
) {
  const admin = await requirePlatformAdmin();
  if (!["TRIAL", "ACTIVE", "SUSPENDED", "EXPIRED", "ARCHIVED"].includes(status)) {
    throw new Error("Statut d'entreprise invalide.");
  }

  const oldCompany = await db.query.companies.findFirst({
    where: eq(companies.id, companyId),
    columns: { status: true }
  });

  const result = await db.transaction(async (tx) => {
    const updated = await tx.update(companies)
      .set({ status })
      .where(eq(companies.id, companyId))
      .returning();

    await tx.insert(platformAuditLogs).values({
      userId: admin.id,
      action: "COMPANY_STATUS_UPDATED",
      entityType: "COMPANY",
      entityId: companyId,
      oldValue: JSON.stringify({ status: oldCompany?.status }),
      newValue: JSON.stringify({ status }),
    });

    return updated;
  });

  revalidatePath("/superadmin/companies");
  revalidatePath(`/superadmin/companies/${companyId}`);

  return result.map(c => ({
    ...c,
    createdAt: c.createdAt.toISOString()
  }));
}

export async function getSubscriptionPlans() {
  await requirePlatformAdmin();
  const plans = await db.query.subscriptionPlans.findMany({
    orderBy: [desc(subscriptionPlans.price)],
  });
  return plans.map(p => ({ ...p, createdAt: p.createdAt.toISOString() }));
}

export async function getActiveSubscriptionPlans() {
  await requirePlatformAdmin();
  const plans = await db.query.subscriptionPlans.findMany({
    where: eq(subscriptionPlans.status, "ACTIVE"),
    orderBy: [desc(subscriptionPlans.price)],
  });
  return plans.map(p => ({ ...p, createdAt: p.createdAt.toISOString() }));
}

type SubscriptionPlanInput = {
  name: string;
  description: string;
  price: number;
  durationDays: number;
  maxStations: number;
  maxUsers: number;
  features: string;
  status: "ACTIVE" | "INACTIVE";
};

function validateSubscriptionPlanInput(value: unknown): SubscriptionPlanInput {
  if (typeof value !== "object" || value === null) {
    throw new Error("Les informations de la formule sont invalides.");
  }

  const plan = value as Record<string, unknown>;
  if (
    typeof plan.name !== "string" ||
    typeof plan.description !== "string" ||
    typeof plan.price !== "number" ||
    typeof plan.durationDays !== "number" ||
    typeof plan.maxStations !== "number" ||
    typeof plan.maxUsers !== "number" ||
    typeof plan.features !== "string" ||
    (plan.status !== "ACTIVE" && plan.status !== "INACTIVE")
  ) {
    throw new Error("Les informations de la formule sont invalides.");
  }

  const name = plan.name.trim();
  if (!name || name.length > 120) {
    throw new Error("Le nom de la formule doit contenir entre 1 et 120 caractères.");
  }
  if (!Number.isFinite(plan.price) || plan.price <= 0) {
    throw new Error("Le tarif doit être un nombre supérieur à zéro.");
  }
  if (!Number.isInteger(plan.durationDays) || plan.durationDays <= 0) {
    throw new Error("La durée doit être un nombre entier supérieur à zéro.");
  }
  if (!Number.isInteger(plan.maxStations) || plan.maxStations < 1) {
    throw new Error("Le nombre de stations doit être un entier supérieur à zéro.");
  }
  if (!Number.isInteger(plan.maxUsers) || plan.maxUsers < 1) {
    throw new Error("Le nombre d'utilisateurs doit être un entier supérieur à zéro.");
  }
  if (plan.description.length > 1000 || plan.features.length > 1000) {
    throw new Error("La description et les fonctionnalités ne peuvent pas dépasser 1000 caractères.");
  }

  return {
    name,
    description: plan.description.trim(),
    price: plan.price,
    durationDays: plan.durationDays,
    maxStations: plan.maxStations,
    maxUsers: plan.maxUsers,
    features: plan.features.trim(),
    status: plan.status,
  };
}

function validateSubscriptionPlanId(planId: string) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(planId)) {
    throw new Error("Identifiant de formule invalide.");
  }
}

export async function createSubscriptionPlan(data: SubscriptionPlanInput) {
  const admin = await requirePlatformAdmin();
  const plan = validateSubscriptionPlanInput(data);

  const result = await db.transaction(async (tx) => {
    const [newPlan] = await tx.insert(subscriptionPlans).values({
      ...plan,
      price: String(plan.price),
      description: plan.description || null,
      features: plan.features || null,
    }).returning();

    await tx.insert(platformAuditLogs).values({
      userId: admin.id,
      action: "SUBSCRIPTION_PLAN_CREATED",
      entityType: "SUBSCRIPTION_PLAN",
      entityId: newPlan.id,
      newValue: JSON.stringify(newPlan),
    });

    return newPlan;
  });

  revalidatePath("/superadmin/plans");
  return {
    ...result,
    createdAt: result.createdAt.toISOString()
  };
}

export async function updateSubscriptionPlan(planId: string, data: SubscriptionPlanInput) {
  const admin = await requirePlatformAdmin();
  validateSubscriptionPlanId(planId);
  const plan = validateSubscriptionPlanInput(data);

  const oldPlan = await db.query.subscriptionPlans.findFirst({
    where: eq(subscriptionPlans.id, planId)
  });

  const result = await db.transaction(async (tx) => {
    const updatedPlans = await tx.update(subscriptionPlans)
      .set({
        ...plan,
        price: String(plan.price),
        description: plan.description || null,
        features: plan.features || null,
      })
      .where(eq(subscriptionPlans.id, planId))
      .returning();

    if (updatedPlans.length === 0) {
      throw new Error("Cette formule n'existe plus.");
    }

    await tx.insert(platformAuditLogs).values({
      userId: admin.id,
      action: "SUBSCRIPTION_PLAN_UPDATED",
      entityType: "SUBSCRIPTION_PLAN",
      entityId: planId,
      oldValue: JSON.stringify(oldPlan),
      newValue: JSON.stringify(updatedPlans[0]),
    });

    return updatedPlans[0];
  });

  revalidatePath("/superadmin/plans");
  return {
    ...result,
    createdAt: result.createdAt.toISOString()
  };
}

export async function deleteSubscriptionPlan(planId: string) {
  const admin = await requirePlatformAdmin();
  validateSubscriptionPlanId(planId);

  const oldPlan = await db.query.subscriptionPlans.findFirst({
    where: eq(subscriptionPlans.id, planId)
  });

  const [existingSubscription] = await db.select({ id: subscriptions.id })
    .from(subscriptions)
    .where(eq(subscriptions.planId, planId))
    .limit(1);
  if (existingSubscription) {
    throw new Error("Cette formule est utilisée par un abonnement. Désactivez-la depuis Modifier pour conserver l'historique.");
  }

  await db.transaction(async (tx) => {
    const deletedPlans = await tx.delete(subscriptionPlans)
      .where(eq(subscriptionPlans.id, planId))
      .returning({ id: subscriptionPlans.id });

    if (deletedPlans.length === 0) {
      throw new Error("Cette formule n'existe plus.");
    }

    await tx.insert(platformAuditLogs).values({
      userId: admin.id,
      action: "SUBSCRIPTION_PLAN_DELETED",
      entityType: "SUBSCRIPTION_PLAN",
      entityId: planId,
      oldValue: JSON.stringify(oldPlan),
    });
  });

  revalidatePath("/superadmin/plans");
  return { success: true };
}

export async function getPayments(filter?: {
  status?: "PENDING" | "CONFIRMED" | "REFUSED" | "CANCELLED" | "REFUNDED";
}) {
  await requirePlatformAdmin();
  const allowedStatuses = ["PENDING", "CONFIRMED", "REFUSED", "CANCELLED", "REFUNDED"];
  if (filter?.status !== undefined && !allowedStatuses.includes(filter.status)) {
    throw new Error("Filtre de paiement invalide.");
  }

  const payments = await db.query.subscriptionPayments.findMany({
    where: filter?.status
      ? eq(subscriptionPayments.status, filter.status)
      : undefined,
    with: {
      company: true,
    },
    orderBy: [desc(subscriptionPayments.paymentDate)],
  });

  return payments.map(p => ({
    ...p,
    paymentDate: p.paymentDate.toISOString(),
    verifiedAt: p.verifiedAt?.toISOString() || null,
    company: p.company ? { ...p.company, createdAt: p.company.createdAt.toISOString() } : null
  }));
}

export async function confirmPayment(paymentId: string, _adminId: string, notes?: string) {
  const admin = await requirePlatformAdmin();
  try {
    return await db.transaction(async (tx) => {
      const payment = await tx.query.subscriptionPayments.findFirst({
        where: and(
          eq(subscriptionPayments.id, paymentId),
          eq(subscriptionPayments.status, "PENDING"),
        ),
      });
      if (!payment) throw new Error("Paiement en attente introuvable.");

      const [updatedPayment] = await tx.update(subscriptionPayments)
        .set({
          status: "CONFIRMED",
          verifiedById: admin.id,
          verifiedAt: new Date(),
          notes: notes || payment.notes,
        })
        .where(and(
          eq(subscriptionPayments.id, paymentId),
          eq(subscriptionPayments.status, "PENDING"),
        ))
        .returning({ id: subscriptionPayments.id });
      if (!updatedPayment) throw new Error("Le paiement a déjà été traité.");

      if (payment.subscriptionId) {
        const now = new Date();
        const [subscription] = await tx.select({
          id: subscriptions.id,
          startDate: subscriptions.startDate,
          endDate: subscriptions.endDate,
        })
          .from(subscriptions)
          .where(and(
            eq(subscriptions.id, payment.subscriptionId),
            eq(subscriptions.companyId, payment.companyId),
            eq(subscriptions.status, "PENDING"),
          ))
          .limit(1);
        if (!subscription) {
          throw new Error("L'abonnement lié au paiement n'est plus en attente.");
        }
        const [settings] = await tx.select({
          gracePeriodDays: platformSettings.gracePeriodDays,
        })
          .from(platformSettings)
          .orderBy(desc(platformSettings.updatedAt))
          .limit(1);
        const gracePeriodDays = settings?.gracePeriodDays ?? 3;
        if (!Number.isInteger(gracePeriodDays) || gracePeriodDays < 0) {
          throw new Error("La période de grâce configurée est invalide.");
        }
        if (
          subscription.endDate.getTime() +
            gracePeriodDays * 24 * 60 * 60 * 1000 <= now.getTime()
        ) {
          throw new Error("Cet abonnement a expiré. Définissez une nouvelle date d'expiration avant de confirmer le paiement.");
        }

        const [updatedSubscription] = await tx.update(subscriptions)
          .set({ status: "ACTIVE" })
          .where(and(
            eq(subscriptions.id, payment.subscriptionId),
            eq(subscriptions.companyId, payment.companyId),
            eq(subscriptions.status, "PENDING"),
          ))
          .returning({ id: subscriptions.id });
        if (!updatedSubscription) {
          throw new Error("L'abonnement lié au paiement ne correspond pas à l'entreprise.");
        }

        const [company] = await tx.select({ status: companies.status })
          .from(companies)
          .where(eq(companies.id, payment.companyId));
        if (!company) throw new Error("Entreprise associée au paiement introuvable.");

        if (company.status !== "SUSPENDED" && company.status !== "ARCHIVED") {
          await tx.update(companies)
            .set({ status: subscription.startDate.getTime() <= now.getTime() ? "ACTIVE" : "TRIAL" })
            .where(eq(companies.id, payment.companyId));
        }
      }

      return { success: true };
    });
  } catch (error) {
    console.error("Error confirming payment:", error);
    throw error;
  }
}

export async function rejectPayment(paymentId: string, _adminId: string, notes: string) {
  const admin = await requirePlatformAdmin();
  try {
    const [updatedPayment] = await db.update(subscriptionPayments)
      .set({
        status: "REFUSED",
        verifiedById: admin.id,
        verifiedAt: new Date(),
        notes
      })
      .where(and(
        eq(subscriptionPayments.id, paymentId),
        eq(subscriptionPayments.status, "PENDING"),
      ))
      .returning({ id: subscriptionPayments.id });
    if (!updatedPayment) throw new Error("Paiement en attente introuvable.");
    return { success: true };
  } catch (error) {
    console.error("Error rejecting payment:", error);
    throw error;
  }
}

function addMonths(date: Date, months: number) {
  const result = new Date(date);
  const dayOfMonth = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDayOfMonth = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(dayOfMonth, lastDayOfMonth));
  return result;
}

export async function manageCompanySubscription(data: {
  companyId: string;
  planId: string;
  expiresOn: string;
  billingIntervalMonths: number;
}) {
  try {
    const admin = await requirePlatformAdmin();

    if (!data || typeof data !== "object") {
      throw new Error("Les informations d'abonnement sont invalides.");
    }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.companyId)) {
      throw new Error("Identifiant d'entreprise invalide.");
    }
    validateSubscriptionPlanId(data.planId);
    if (![1, 5, 12].includes(data.billingIntervalMonths)) {
      throw new Error("La fréquence de facturation sélectionnée est invalide.");
    }
    if (typeof data.expiresOn !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(data.expiresOn)) {
      throw new Error("La date d'expiration est invalide.");
    }

    const endDate = new Date(`${data.expiresOn}T23:59:59.999Z`);
    if (
      Number.isNaN(endDate.getTime()) ||
      endDate.toISOString().slice(0, 10) !== data.expiresOn
    ) {
      throw new Error("La date d'expiration est invalide.");
    }

    const result = await db.transaction(async (tx) => {
      const [company] = await tx.select({
        id: companies.id,
        status: companies.status,
      })
        .from(companies)
        .where(eq(companies.id, data.companyId))
        .for("update")
        .limit(1);
      if (!company) throw new Error("Entreprise introuvable.");
      if (company.status === "SUSPENDED" || company.status === "ARCHIVED") {
        throw new Error("Réactivez l'entreprise avant de gérer son abonnement.");
      }

      const [plan] = await tx.select({
        id: subscriptionPlans.id,
        maxStations: subscriptionPlans.maxStations,
        maxUsers: subscriptionPlans.maxUsers,
      })
        .from(subscriptionPlans)
        .where(and(
          eq(subscriptionPlans.id, data.planId),
          eq(subscriptionPlans.status, "ACTIVE"),
        ))
        .limit(1);
      if (!plan) throw new Error("Cette formule n'est plus disponible.");

      const [stationCount] = await tx.select({ value: count() })
        .from(stations)
        .where(eq(stations.companyId, company.id));
      const [userCount] = await tx.select({ value: count() })
        .from(users)
        .where(eq(users.companyId, company.id));
      if (stationCount.value > plan.maxStations || userCount.value > plan.maxUsers) {
        throw new Error("Cette formule ne couvre pas le nombre actuel de stations ou d'utilisateurs de l'entreprise.");
      }

      const previousSubscriptions = await tx.select({
        id: subscriptions.id,
        planId: subscriptions.planId,
        status: subscriptions.status,
        endDate: subscriptions.endDate,
      })
        .from(subscriptions)
        .where(and(
          eq(subscriptions.companyId, company.id),
          inArray(subscriptions.status, ["ACTIVE", "PENDING", "EXPIRED"]),
        ))
        .for("update");

      if (previousSubscriptions.length > 0) {
        const previousIds = previousSubscriptions.map((subscription) => subscription.id);
        await tx.update(subscriptions)
          .set({ status: "CANCELLED" })
          .where(inArray(subscriptions.id, previousIds));
        await tx.update(subscriptionPayments)
          .set({ status: "CANCELLED" })
          .where(and(
            inArray(subscriptionPayments.subscriptionId, previousIds),
            eq(subscriptionPayments.status, "PENDING"),
          ));
      }

      const now = new Date();
      const isPast = endDate.getTime() < now.getTime();

      const insertedSubscriptions = await tx.insert(subscriptions).values({
        companyId: company.id,
        planId: plan.id,
        startDate: now,
        endDate,
        billingIntervalMonths: data.billingIntervalMonths,
        status: isPast ? "EXPIRED" : "ACTIVE",
      }).returning({ id: subscriptions.id });

      const newSub = insertedSubscriptions[0];
      if (!newSub) throw new Error("Échec de la création de l'abonnement en base de données.");

      await tx.update(companies)
        .set({ status: isPast ? "EXPIRED" : "ACTIVE" })
        .where(eq(companies.id, company.id));

      await tx.insert(platformAuditLogs).values({
        userId: admin.id,
        action: "COMPANY_SUBSCRIPTION_MANAGED",
        entityType: "SUBSCRIPTION",
        entityId: newSub.id,
        oldValue: JSON.stringify(previousSubscriptions),
        newValue: JSON.stringify({
          planId: plan.id,
          endDate: endDate.toISOString(),
          billingIntervalMonths: data.billingIntervalMonths,
        }),
      });

      return { success: true, subscriptionId: newSub.id };
    });

    revalidatePath("/superadmin/companies");
    revalidatePath(`/superadmin/companies/${data.companyId}`);
    revalidatePath("/superadmin/payments");

    return result;
  } catch (error: any) {
    console.error("Erreur manageCompanySubscription:", error);
    return { success: false, error: error.message || "Une erreur imprévue est survenue." };
  }
}

export async function onboardCompany(data: {
  company: { name: string; phone: string; address: string; nif: string; email?: string };
  planId: string;
  billingIntervalMonths: number;
  controller: { name: string; phone: string; password: string };
}) {
  await requirePlatformAdmin();

  const name = data.company.name.trim();
  const companyPhone = data.company.phone.replace(/\D/g, "");
  const address = data.company.address.trim();
  const nif = data.company.nif.trim();
  const controllerName = data.controller.name.trim();
  const controllerPhone = data.controller.phone.replace(/\D/g, "");
  const password = data.controller.password;
  const billingIntervals = [1, 5, 12];

  if (!name || !companyPhone || !address || !nif || !controllerName || !controllerPhone || !data.planId) {
    return { success: false, error: "Tous les champs obligatoires doivent être renseignés." };
  }
  if (companyPhone.length < 8 || companyPhone.length > 15 || controllerPhone.length < 8 || controllerPhone.length > 15) {
    return { success: false, error: "Les numéros de téléphone doivent contenir entre 8 et 15 chiffres." };
  }
  if (!password || password.length < 8) {
    return { success: false, error: "Le mot de passe du contrôleur doit contenir au moins 8 caractères." };
  }
  if (!billingIntervals.includes(data.billingIntervalMonths)) {
    return { success: false, error: "La fréquence de facturation sélectionnée est invalide." };
  }

  const plan = await db.query.subscriptionPlans.findFirst({
    where: and(
      eq(subscriptionPlans.id, data.planId),
      eq(subscriptionPlans.status, "ACTIVE"),
    ),
  });

  if (!plan) return { success: false, error: "Cette formule n'est plus disponible." };
  if (plan.maxStations < 1 || plan.maxUsers < 1 || plan.durationDays <= 0) {
    return { success: false, error: "Cette formule ne permet pas de créer une entreprise avec un contrôleur." };
  }

  const monthlyPrice = Number(plan.price) * 30 / plan.durationDays;
  if (!Number.isFinite(monthlyPrice) || monthlyPrice <= 0) {
    return { success: false, error: "Le tarif de cette formule est invalide." };
  }

  const controllerEmail = `controller.${controllerPhone}@stationpro.invalid`;
  const controllerPassword = hashPassword(password);
  const trialEndsAt = new Date(
    Date.now() + DEFAULT_TRIAL_PERIOD_DAYS * 24 * 60 * 60 * 1000,
  );
  const startDate = trialEndsAt;
  const endDate = addMonths(startDate, data.billingIntervalMonths);
  const amount = String(Math.round(monthlyPrice * data.billingIntervalMonths));

  try {
    return await db.transaction(async (tx) => {
      const existingPhone = await tx.query.users.findFirst({
        where: or(eq(users.phone, controllerPhone), eq(users.email, controllerEmail)),
        columns: { id: true },
      });
      if (existingPhone) {
        return { success: false, error: "Ce numéro de téléphone est déjà associé à un compte." };
      }

      const [company] = await tx.insert(companies).values({
        name,
        email: data.company.email?.trim() || null,
        phone: companyPhone,
        address,
        nif,
        status: "TRIAL",
      }).returning();

      await tx.insert(stations).values({
        companyId: company.id,
        name: `${name} - Station 1`,
        location: address,
      }).returning();

      const [subscription] = await tx.insert(subscriptions).values({
        companyId: company.id,
        planId: plan.id,
        startDate,
        endDate,
        billingIntervalMonths: data.billingIntervalMonths,
        status: "PENDING",
      }).returning();

      await tx.insert(subscriptionPayments).values({
        companyId: company.id,
        subscriptionId: subscription.id,
        amount,
        method: "OTHER",
        status: "PENDING",
        notes: `Facturation tous les ${data.billingIntervalMonths} mois`,
      });

      await tx.insert(users).values({
        id: `controller_${randomUUID()}`,
        companyId: company.id,
        name: controllerName,
        email: controllerEmail,
        phone: controllerPhone,
        password: controllerPassword,
        role: "CONTROLEUR",
        status: "ACTIVE",
      });

      return { success: true, companyId: company.id, controllerPhone };
    });
  } catch (error) {
    console.error("Onboarding error:", error);
    return { success: false, error: "Erreur lors de l'onboarding" };
  }
}

export async function getSupportTickets() {
  await requirePlatformAdmin();
  const tickets = await db.query.supportTickets.findMany({
    with: {
      company: true,
      user: true,
    },
    orderBy: [desc(supportTickets.createdAt)],
  });

  return tickets.map(t => ({
    ...t,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
    company: t.company ? { ...t.company, createdAt: t.company.createdAt.toISOString() } : null,
    user: t.user ? { ...t.user, createdAt: t.user.createdAt.toISOString() } : null
  }));
}

export async function updateTicketStatus(ticketId: string, status: any) {
  const admin = await requirePlatformAdmin();
  if (!["NEW", "IN_PROGRESS", "WAITING_RESPONSE", "RESOLVED", "CLOSED"].includes(status)) {
    throw new Error("Statut de ticket invalide.");
  }

  const result = await db.transaction(async (tx) => {
    const updated = await tx.update(supportTickets)
      .set({ status, updatedAt: new Date() })
      .where(eq(supportTickets.id, ticketId))
      .returning();

    await tx.insert(platformAuditLogs).values({
      userId: admin.id,
      action: "SUPPORT_TICKET_STATUS_UPDATED",
      entityType: "SUPPORT_TICKET",
      entityId: ticketId,
      newValue: JSON.stringify({ status }),
    });

    return updated;
  });

  revalidatePath("/superadmin/support");
  return result.map(t => ({
    ...t,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  }));
}

export async function getInvoices() {
  await requirePlatformAdmin();
  const data = await db.query.invoices.findMany({
    with: {
      company: true,
      subscription: {
        with: {
          plan: true
        }
      }
    },
    orderBy: [desc(invoices.issueDate)],
  });

  return data.map(inv => ({
    ...inv,
    issueDate: inv.issueDate.toISOString(),
    dueDate: inv.dueDate?.toISOString() || null,
    company: inv.company ? { ...inv.company, createdAt: inv.company.createdAt.toISOString() } : null,
    subscription: inv.subscription ? {
      ...inv.subscription,
      startDate: inv.subscription.startDate.toISOString(),
      endDate: inv.subscription.endDate.toISOString(),
      createdAt: inv.subscription.createdAt.toISOString(),
    } : null
  }));
}

export async function getAuditLogs() {
  await requirePlatformAdmin();

  const auditLogs = await db.query.platformAuditLogs.findMany({
    with: {
      user: true,
    },
    orderBy: [desc(platformAuditLogs.createdAt)],
    limit: 100,
  });

  const securityEvents = await db.query.platformSecurityEvents.findMany({
    orderBy: [desc(platformSecurityEvents.createdAt)],
    limit: 100,
  });

  return [
    ...auditLogs.map((log) => ({
      ...log,
      createdAt: log.createdAt.toISOString(),
      user: log.user ? { name: log.user.name } : null,
    })),
    ...securityEvents.map((event) => ({
      ...event,
      createdAt: event.createdAt.toISOString(),
      action: event.eventType,
      entityType: "AUTHENTICATION",
      entityId: null,
      oldValue: null,
      newValue: null,
      user: { name: event.identifier || "Identifiant non fourni" },
    })),
  ]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 100);
}

export async function getAllPlatformUsers() {
  await requirePlatformAdmin();
  try {
    const allUsers = await db.query.users.findMany({
      columns: { password: false },
      with: {
        company: true,
        station: true
      },
      orderBy: [desc(users.createdAt)]
    });
    return allUsers.map(u => ({
      ...u,
      createdAt: u.createdAt.toISOString(),
      company: u.company ? { ...u.company, createdAt: u.company.createdAt.toISOString() } : null,
      station: u.station ? { ...u.station, createdAt: u.station.createdAt.toISOString() } : null
    }));
  } catch (error) {
    console.error("Error fetching all platform users:", error);
    return [];
  }
}

export async function getStationsList() {
  await requirePlatformAdmin();
  const data = await db.query.stations.findMany({
    with: {
      company: true,
    },
    orderBy: [desc(stations.createdAt)],
  });

  const results = await Promise.all(data.map(async (station) => {
    const [pumpsCount] = await db.select({ value: count() }).from(pumps).where(eq(pumps.stationId, station.id));
    const [usersCount] = await db.select({ value: count() }).from(users).where(eq(users.stationId, station.id));

    return {
      ...station,
      createdAt: station.createdAt.toISOString(),
      company: station.company ? { ...station.company, createdAt: station.company.createdAt.toISOString() } : null,
      pumpsCount: pumpsCount.value,
      usersCount: usersCount.value,
    };
  }));

  return results;
}

export async function logPlatformAction(data: {
  userId: string;
  action: string;
  entityType?: string;
  entityId?: string;
  oldValue?: string;
  newValue?: string;
}) {
  const admin = await requirePlatformAdmin();
  const [log] = await db.insert(platformAuditLogs).values({
    ...data,
    userId: admin.id,
  }).returning();

  return {
    ...log,
    createdAt: log.createdAt.toISOString()
  };
}
