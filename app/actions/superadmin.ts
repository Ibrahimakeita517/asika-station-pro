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
  notifications,
} from "@/db/schema";
import { eq, sql, desc, count, sum, and, gte, lt, or, inArray } from "drizzle-orm";
import { hashPassword } from "@/lib/password";
import { requirePlatformAdmin as requirePlatformAdminContext } from "@/lib/tenant-security";
import { DEFAULT_TRIAL_PERIOD_DAYS, canCompanyAccess } from "@/lib/subscription-policy";
import { isCompanyStatusAccessible } from "@/lib/tenant-policy";
import { safeJSON } from "@/lib/utils";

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
    return safeJSON({ success: false, error: "Seul un Super Administrateur peut créer un autre Super Administrateur." });
  }

  const email = data.email.toLowerCase().trim();
  const existing = await db.query.users.findFirst({
    where: eq(users.email, email)
  });

  if (existing) {
    return safeJSON({ success: false, error: "Cet email est déjà utilisé." });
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
  return safeJSON({ success: true });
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
    return safeJSON({ success: false, error: "Seul un Super Administrateur peut gérer un autre Super Administrateur." });
  }

  const email = data.email.toLowerCase().trim();

  // Vérifier si l'email est déjà pris par un AUTRE utilisateur
  const existing = await db.query.users.findFirst({
    where: and(eq(users.email, email), sql`${users.id} != ${userId}`)
  });

  if (existing) {
    return safeJSON({ success: false, error: "Cet email est déjà utilisé par un autre compte." });
  }

  const oldUser = await db.query.users.findFirst({
    where: eq(users.id, userId)
  });
  if (!oldUser) return safeJSON({ success: false, error: "Utilisateur introuvable" });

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
  return safeJSON({ success: true });
}

export async function updateUserStatus(userId: string, status: "ACTIVE" | "INACTIVE") {
  const admin = await requirePlatformAdmin();
  if (!["ACTIVE", "INACTIVE"].includes(status)) return safeJSON({ success: false, error: "Statut invalide" });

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
  return safeJSON({ success: true });
}

export async function deleteUser(userId: string) {
  const admin = await requirePlatformAdmin();

  // Sécurité : Un admin ne peut pas se supprimer lui-même
  if (admin.id === userId) {
    return safeJSON({ success: false, error: "Vous ne pouvez pas supprimer votre propre compte." });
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
  return safeJSON({ success: true });
}

export async function getSuperAdminStats(year = new Date().getFullYear(), days = 30) {
  await requirePlatformAdmin();

  if (!Number.isInteger(year) || year < 2000 || year > 2100) {
    return safeJSON({ error: "Année de rapport invalide." });
  }

  const now = new Date();
  const since = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const lastPeriodSince = new Date(since.getTime() - days * 24 * 60 * 60 * 1000);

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

  // Stats for growth (last 30 days vs previous 30 days)
  const [newCompaniesCurrent] = await db.select({ value: count() }).from(companies).where(gte(companies.createdAt, since));
  const [newCompaniesPrevious] = await db.select({ value: count() }).from(companies).where(and(gte(companies.createdAt, lastPeriodSince), lt(companies.createdAt, since)));

  const growth = newCompaniesPrevious.value > 0
    ? ((newCompaniesCurrent.value - newCompaniesPrevious.value) / newCompaniesPrevious.value) * 100
    : newCompaniesCurrent.value * 100;

  const [activeSubscriptions] = await db
    .select({ value: count() })
    .from(subscriptions)
    .where(eq(subscriptions.status, "ACTIVE"));

  const [totalRevenueResult] = await db
    .select({ value: sum(subscriptionPayments.amount) })
    .from(subscriptionPayments)
    .where(eq(subscriptionPayments.status, "CONFIRMED"));

  const [revenueCurrentPeriod] = await db
    .select({ value: sum(subscriptionPayments.amount) })
    .from(subscriptionPayments)
    .where(and(eq(subscriptionPayments.status, "CONFIRMED"), gte(subscriptionPayments.paymentDate, since)));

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

  const conversionRate = totalCompanies.value > 0 ? (activeCompanies.value / totalCompanies.value) * 100 : 0;
  const avgRevenuePerClient = activeCompanies.value > 0 ? Number(totalRevenueResult.value || 0) / activeCompanies.value : 0;

  return safeJSON({
    totalCompanies: totalCompanies.value,
    activeCompanies: activeCompanies.value,
    trialCompanies: trialCompanies.value,
    totalStations: totalStations.value,
    totalUsers: totalUsers.value,
    activeSubscriptions: activeSubscriptions.value,
    totalRevenue: totalRevenueResult.value || "0",
    revenueCurrentPeriod: revenueCurrentPeriod.value || "0",
    pendingPayments: pendingPaymentsCount.value,
    growth: growth.toFixed(1),
    conversionRate: conversionRate.toFixed(1),
    avgRevenuePerClient: Math.round(avgRevenuePerClient),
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
  });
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

  return safeJSON({
    databaseLatencyMs,
    blockedLoginsLast24Hours: blockedLogins.value,
    latestBackupAt: latestBackup?.createdAt?.toISOString() ?? null,
  });
}

export async function getCompanyById(id: string) {
  await requirePlatformAdmin();
  if (!isValidCompanyId(id)) return safeJSON({ error: "ID invalide" });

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

  if (!company) return safeJSON({ error: "Entreprise introuvable" });

  const currentSubscription = company.subscriptions[0] || null;

  return safeJSON({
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
  });
}

export async function getCompanyPaymentHistory(companyId: string) {
  await requirePlatformAdmin();
  if (!isValidCompanyId(companyId)) return safeJSON({ error: "ID invalide" });

  const payments = await db.query.subscriptionPayments.findMany({
    where: eq(subscriptionPayments.companyId, companyId),
    with: {
      company: true
    },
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

  return safeJSON({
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
  });
}

export async function setCompanyTrial(companyId: string, days: number) {
  await requirePlatformAdmin();
  if (days <= 0) return safeJSON({ success: false, error: "Le nombre de jours doit être supérieur à 0" });

  const endDate = new Date();
  endDate.setDate(endDate.getDate() + days);

  // On cherche un plan "BASIC" ou le premier disponible pour l'essai
  const plans = await db.select().from(subscriptionPlans).limit(1);
  if (plans.length === 0) return safeJSON({ success: false, error: "Aucun plan disponible pour créer l'essai" });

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
  return safeJSON({ success: true });
}

export async function getCompaniesList() {
  try {
    await requirePlatformAdmin();

    const [settings] = await db
      .select({ gracePeriodDays: platformSettings.gracePeriodDays })
      .from(platformSettings)
      .orderBy(desc(platformSettings.updatedAt))
      .limit(1);
    const gracePeriodDays = settings?.gracePeriodDays ?? 3;

    const data = await db
      .select()
      .from(companies)
      .orderBy(desc(companies.createdAt));

    const now = new Date();

    // Manually count stations and users for each company
    const results = await Promise.all(data.map(async (company) => {
      const [stationsCount] = await db.select({ value: count() }).from(stations).where(eq(stations.companyId, company.id));
      const [usersCount] = await db.select({ value: count() }).from(users).where(eq(users.companyId, company.id));

      // Get all relevant subscriptions for access check
      const activeAndPendingSubs = await db.select({
        status: subscriptions.status,
      startDate: subscriptions.startDate,
      endDate: subscriptions.endDate,
    })
      .from(subscriptions)
      .where(and(
        eq(subscriptions.companyId, company.id),
        inArray(subscriptions.status, ["ACTIVE", "PENDING"]),
      ));

    // Get current subscription for UI display
    const currentSub = await db
      .select({
        id: subscriptions.id,
        status: subscriptions.status,
        startDate: subscriptions.startDate,
        endDate: subscriptions.endDate,
        createdAt: subscriptions.createdAt,
        planName: subscriptionPlans.name,
      })
      .from(subscriptions)
      .leftJoin(subscriptionPlans, eq(subscriptions.planId, subscriptionPlans.id))
      .where(eq(subscriptions.companyId, company.id))
      .orderBy(desc(subscriptions.createdAt))
      .limit(1);

    const subData = currentSub[0] ? {
      ...currentSub[0],
      plan: { name: currentSub[0].planName }
    } : null;

    const hasAccess = canCompanyAccess(
      { status: company.status, createdAt: company.createdAt },
      activeAndPendingSubs,
      gracePeriodDays,
      now
    );

    // Dynamic status: If DB says ACTIVE/TRIAL but check fails -> EXPIRED
    let displayStatus = company.status;
    if (!hasAccess && (company.status === "ACTIVE" || company.status === "TRIAL")) {
      displayStatus = "EXPIRED";
    }

    return {
      ...company,
      status: displayStatus,
      dbStatus: company.status, // Keep original status just in case
      createdAt: company.createdAt.toISOString(),
      stationsCount: stationsCount.value,
      usersCount: usersCount.value,
      currentSubscription: subData ? {
        ...subData,
        startDate: subData.startDate.toISOString(),
        endDate: subData.endDate.toISOString(),
        createdAt: subData.createdAt.toISOString(),
      } : null
    };
  }));

    return safeJSON({ success: true, data: results });
  } catch (error: any) {
    console.error("Error fetching companies list:", error);
    return safeJSON({
      success: false,
      error: error.message || "Erreur lors de la récupération des entreprises"
    });
  }
}

function isValidCompanyId(companyId: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(companyId);
}

export async function getCompanyPdgUsers(companyId: string) {
  try {
    await requirePlatformAdmin();
    if (typeof companyId !== "string" || !isValidCompanyId(companyId)) {
      return safeJSON({ success: false, error: "Identifiant d'entreprise invalide." });
    }

    const pdgs = await db
      .select()
      .from(users)
      .where(and(eq(users.companyId, companyId), eq(users.role, "PDG")));

    return safeJSON(pdgs.map(u => ({
      ...u,
      createdAt: u.createdAt.toISOString(),
    })));
  } catch (error: any) {
    console.error("Error fetching PDG users:", error);
    return safeJSON({
      success: false,
      error: error.message || "Erreur lors de la récupération des utilisateurs"
    });
  }
}


export async function createCompanyPdgAccount(data: {
  companyId: string;
  name: string;
  phone: string;
  password: string;
}) {
  const admin = await requirePlatformAdmin();
  if (!data || typeof data !== "object") {
    return safeJSON({ success: false, error: "Les informations du compte PDG sont invalides." });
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
    return safeJSON({
      ...result,
      user: result.user ? {
        ...result.user,
        createdAt: new Date().toISOString() // Or fetch if needed, but it's a new user
      } : undefined
    });
  } catch (error) {
    console.error("Error creating company PDG account:", error);
    return safeJSON({ success: false as const, error: "Une erreur est survenue pendant la création du compte PDG." });
  }
}

export async function createCompany(data: { name: string; email?: string; phone?: string; address?: string; nif?: string }) {
  const admin = await requirePlatformAdmin();
  const name = data?.name?.trim();
  if (!name) return safeJSON({ success: false, error: "Le nom de l'entreprise est obligatoire." });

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
  return safeJSON({
    ...result,
    createdAt: result.createdAt.toISOString()
  });
}

export async function updateCompanyStatus(
  companyId: string,
  status: "TRIAL" | "ACTIVE" | "SUSPENDED" | "EXPIRED" | "ARCHIVED",
) {
  const admin = await requirePlatformAdmin();
  if (!["TRIAL", "ACTIVE", "SUSPENDED", "EXPIRED", "ARCHIVED"].includes(status)) {
    return safeJSON({ success: false, error: "Statut d'entreprise invalide." });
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

  return safeJSON(result.map(c => ({
    ...c,
    createdAt: c.createdAt.toISOString()
  })));
}

export async function getSubscriptionPlans() {
  await requirePlatformAdmin();
  const plans = await db.query.subscriptionPlans.findMany({
    orderBy: [desc(subscriptionPlans.price)],
  });
  return safeJSON(plans.map(p => ({ ...p, createdAt: p.createdAt.toISOString() })));
}

export async function getActiveSubscriptionPlans() {
  await requirePlatformAdmin();
  const plans = await db.query.subscriptionPlans.findMany({
    where: eq(subscriptionPlans.status, "ACTIVE"),
    orderBy: [desc(subscriptionPlans.price)],
  });
  return safeJSON(plans.map(p => ({ ...p, createdAt: p.createdAt.toISOString() })));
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
    return { success: false, error: "Les informations de la formule sont invalides." } as any;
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
    return { success: false, error: "Les informations de la formule sont invalides." } as any;
  }

  const name = plan.name.trim();
  if (!name || name.length > 120) {
    return { success: false, error: "Le nom de la formule doit contenir entre 1 et 120 caractères." } as any;
  }
  if (!Number.isFinite(plan.price) || plan.price <= 0) {
    return { success: false, error: "Le tarif doit être un nombre supérieur à zéro." } as any;
  }
  if (!Number.isInteger(plan.durationDays) || plan.durationDays <= 0) {
    return { success: false, error: "La durée doit être un nombre entier supérieur à zéro." } as any;
  }
  if (!Number.isInteger(plan.maxStations) || plan.maxStations < 1) {
    return { success: false, error: "Le nombre de stations doit être un entier supérieur à zéro." } as any;
  }
  if (!Number.isInteger(plan.maxUsers) || plan.maxUsers < 1) {
    return { success: false, error: "Le nombre d'utilisateurs doit être un entier supérieur à zéro." } as any;
  }
  if (plan.description.length > 1000 || plan.features.length > 1000) {
    return { success: false, error: "La description et les fonctionnalités ne peuvent pas dépasser 1000 caractères." } as any;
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
    return { success: false, error: "Identifiant de formule invalide." } as any;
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
  return safeJSON({
    ...result,
    createdAt: result.createdAt.toISOString()
  });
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
      return { success: false, error: "Cette formule n'existe plus." };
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
  return safeJSON({
    ...result,
    createdAt: result.createdAt.toISOString()
  });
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
    return safeJSON({ success: false, error: "Cette formule est utilisée par un abonnement. Désactivez-la depuis Modifier pour conserver l'historique." });
  }

  await db.transaction(async (tx) => {
    const deletedPlans = await tx.delete(subscriptionPlans)
      .where(eq(subscriptionPlans.id, planId))
      .returning({ id: subscriptionPlans.id });

    if (deletedPlans.length === 0) {
      return { success: false, error: "Cette formule n'existe plus." };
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
    return safeJSON({ error: "Filtre de paiement invalide." });
  }

  const payments = await db.query.subscriptionPayments.findMany({
    where: filter?.status
      ? eq(subscriptionPayments.status, filter.status)
      : undefined,
    with: {
      company: true,
      subscription: {
        with: {
          plan: true
        }
      }
    },
    orderBy: [desc(subscriptionPayments.paymentDate)],
  });

  return safeJSON(payments.map(p => ({
    ...p,
    paymentDate: p.paymentDate.toISOString(),
    verifiedAt: p.verifiedAt?.toISOString() || null,
    company: p.company ? { ...p.company, createdAt: p.company.createdAt.toISOString() } : null,
    subscription: p.subscription ? {
      ...p.subscription,
      startDate: p.subscription.startDate.toISOString(),
      endDate: p.subscription.endDate.toISOString(),
      createdAt: p.subscription.createdAt.toISOString(),
    } : null
  })));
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
      if (!payment) return { success: false, error: "Paiement en attente introuvable." };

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
      if (!updatedPayment) return { success: false, error: "Le paiement a déjà été traité." };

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
          return { success: false, error: "L'abonnement lié au paiement n'est plus en attente." };
        }
        const [settings] = await tx.select({
          gracePeriodDays: platformSettings.gracePeriodDays,
        })
          .from(platformSettings)
          .orderBy(desc(platformSettings.updatedAt))
          .limit(1);
        const gracePeriodDays = settings?.gracePeriodDays ?? 3;
        if (!Number.isInteger(gracePeriodDays) || gracePeriodDays < 0) {
          return { success: false, error: "La période de grâce configurée est invalide." };
        }
        if (
          subscription.endDate.getTime() +
            gracePeriodDays * 24 * 60 * 60 * 1000 <= now.getTime()
        ) {
          return { success: false, error: "Cet abonnement a expiré. Définissez une nouvelle date d'expiration avant de confirmer le paiement." };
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
          return { success: false, error: "L'abonnement lié au paiement ne correspond pas à l'entreprise." };
        }

        const [company] = await tx.select({ status: companies.status })
          .from(companies)
          .where(eq(companies.id, payment.companyId));
        if (!company) return { success: false, error: "Entreprise associée au paiement introuvable." };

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
    return safeJSON({ success: false, error: error.message || "Erreur lors de la confirmation du paiement" });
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
    if (!updatedPayment) return safeJSON({ success: false, error: "Paiement en attente introuvable." });
    return { success: true };
  } catch (error) {
    console.error("Error rejecting payment:", error);
    return safeJSON({ success: false, error: error.message || "Erreur lors du rejet du paiement" });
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
      return safeJSON({ success: false, error: "Les informations d'abonnement sont invalides." });
    }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(data.companyId)) {
      return safeJSON({ success: false, error: "Identifiant d'entreprise invalide." });
    }
    validateSubscriptionPlanId(data.planId);
    if (![1, 5, 12].includes(data.billingIntervalMonths)) {
      return safeJSON({ success: false, error: "La fréquence de facturation sélectionnée est invalide." });
    }
    if (typeof data.expiresOn !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(data.expiresOn)) {
      return safeJSON({ success: false, error: "La date d'expiration est invalide." });
    }

    const endDate = new Date(`${data.expiresOn}T23:59:59.999Z`);
    if (
      Number.isNaN(endDate.getTime()) ||
      endDate.toISOString().slice(0, 10) !== data.expiresOn
    ) {
      return safeJSON({ success: false, error: "La date d'expiration est invalide." });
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
      if (!company) return { success: false, error: "Entreprise introuvable." };
      if (company.status === "SUSPENDED" || company.status === "ARCHIVED") {
        return { success: false, error: "Réactivez l'entreprise avant de gérer son abonnement." };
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
      if (!plan) return { success: false, error: "Cette formule n'est plus disponible." };

      const [stationCount] = await tx.select({ value: count() })
        .from(stations)
        .where(eq(stations.companyId, company.id));
      const [userCount] = await tx.select({ value: count() })
        .from(users)
        .where(eq(users.companyId, company.id));
      if (stationCount.value > plan.maxStations || userCount.value > plan.maxUsers) {
        return { success: false, error: "Cette formule ne couvre pas le nombre actuel de stations ou d'utilisateurs de l'entreprise." };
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
      if (!newSub) return { success: false, error: "Échec de la création de l'abonnement en base de données." };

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

    return safeJSON(result);
  } catch (error: any) {
    console.error("Erreur manageCompanySubscription:", error);
    return safeJSON({ success: false, error: error.message || "Une erreur imprévue est survenue." });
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

  return safeJSON(tickets.map(t => ({
    ...t,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
    company: t.company ? { ...t.company, createdAt: t.company.createdAt.toISOString() } : null,
    user: t.user ? { ...t.user, createdAt: t.user.createdAt.toISOString() } : null
  })));
}

export async function updateTicketStatus(ticketId: string, status: any) {
  const admin = await requirePlatformAdmin();
  if (!["NEW", "IN_PROGRESS", "WAITING_RESPONSE", "RESOLVED", "CLOSED"].includes(status)) {
    return safeJSON({ success: false, error: "Statut de ticket invalide." });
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
  return safeJSON(result.map(t => ({
    ...t,
    createdAt: t.createdAt.toISOString(),
    updatedAt: t.updatedAt.toISOString(),
  })));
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

  return safeJSON(data.map(inv => ({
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
  })));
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

  const logs = [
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

  return safeJSON(logs);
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
    return safeJSON(allUsers.map(u => ({
      ...u,
      createdAt: u.createdAt.toISOString(),
      company: u.company ? { ...u.company, createdAt: u.company.createdAt.toISOString() } : null,
      station: u.station ? { ...u.station, createdAt: u.station.createdAt.toISOString() } : null
    })));
  } catch (error) {
    console.error("Error fetching all platform users:", error);
    return safeJSON([]);
  }
}

export async function getStationsList() {
  try {
    await requirePlatformAdmin();
    const data = await db
      .select({
        station: stations,
        company: companies,
      })
      .from(stations)
      .leftJoin(companies, eq(stations.companyId, companies.id))
      .orderBy(desc(stations.createdAt));

    const results = await Promise.all(data.map(async (row) => {
      const station = row.station;
      const company = row.company;

      const [pumpsCount] = await db.select({ value: count() }).from(pumps).where(eq(pumps.stationId, station.id));
      const [usersCount] = await db.select({ value: count() }).from(users).where(eq(users.stationId, station.id));

      return {
        ...station,
        createdAt: station.createdAt.toISOString(),
        company: company ? {
          ...company,
          createdAt: company.createdAt.toISOString()
        } : null,
        pumpsCount: pumpsCount.value,
        usersCount: usersCount.value,
      };
    }));

    return safeJSON({ success: true, data: results });
  } catch (error: any) {
    console.error("Error fetching stations list:", error);
    return safeJSON({
      success: false,
      error: error.message || "Erreur lors de la récupération des stations"
    });
  }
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

  return safeJSON({
    ...log,
    createdAt: log.createdAt.toISOString()
  });
}

export async function broadcastNotification(data: {
  title: string;
  content: string;
  targetType: "ALL" | "COMPANIES" | "ROLES";
  targetIds?: string[];
  channels: ("PUSH" | "EMAIL")[];
  type: "info" | "alert" | "system";
}) {
  const admin = await requirePlatformAdmin();

  try {
    const result = await db.insert(notifications).values({
      title: data.title,
      content: data.content,
      targetType: data.targetType,
      targetIds: data.targetIds ? JSON.stringify(data.targetIds) : null,
      channels: JSON.stringify(data.channels),
      type: data.type,
      senderId: admin.id,
      status: "SENT",
    }).returning();

    // Log the action
    await db.insert(platformAuditLogs).values({
      userId: admin.id,
      action: "NOTIFICATION_BROADCASTED",
      entityType: "NOTIFICATION",
      entityId: result[0].id,
      newValue: JSON.stringify(data),
    });

    revalidatePath("/superadmin/notifications");
    return safeJSON({ success: true, notification: result[0] });
  } catch (error: any) {
    console.error("Broadcast notification error:", error);
    return safeJSON({ success: false, error: error.message || "Erreur lors de l'envoi de la notification" });
  }
}

export async function getNotificationHistory() {
  try {
    await requirePlatformAdmin();
    const history = await db
      .select()
      .from(notifications)
      .orderBy(desc(notifications.createdAt))
      .limit(50);

    return safeJSON(history.map(n => ({
      ...n,
      createdAt: n.createdAt.toISOString(),
    })));
  } catch (error: any) {
    console.error("Error fetching notification history:", error);
    return safeJSON({
      success: false,
      error: error.message || "Erreur lors de la récupération de l'historique"
    });
  }
}
