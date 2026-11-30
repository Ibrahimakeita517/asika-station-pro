"use server";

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
} from "@/db/schema";
import { eq, sql, desc, count, sum, and, gte, lte } from "drizzle-orm";

export async function getSuperAdminStats() {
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

  // Fetch revenue history (last 6 months for simplicity)
  const revenueHistory = await db.select({
    month: sql<string>`TO_CHAR(${subscriptionPayments.paymentDate}, 'Mon')`,
    total: sum(subscriptionPayments.amount)
  })
  .from(subscriptionPayments)
  .where(eq(subscriptionPayments.status, "CONFIRMED"))
  .groupBy(sql`TO_CHAR(${subscriptionPayments.paymentDate}, 'Mon')`, sql`DATE_TRUNC('month', ${subscriptionPayments.paymentDate})`)
  .orderBy(sql`DATE_TRUNC('month', ${subscriptionPayments.paymentDate})`);

  return {
    totalCompanies: totalCompanies.value,
    activeCompanies: activeCompanies.value,
    trialCompanies: trialCompanies.value,
    totalStations: totalStations.value,
    totalUsers: totalUsers.value,
    activeSubscriptions: activeSubscriptions.value,
    totalRevenue: totalRevenueResult.value || "0",
    pendingPayments: pendingPaymentsCount.value,
    recentPayments,
    planDistribution: plans.map(p => ({
      label: p.name,
      count: Number(p.count),
      percent: totalCompanies.value > 0 ? (Number(p.count) / totalCompanies.value) * 100 : 0
    })),
    revenueHistory: revenueHistory.map(r => ({
      month: r.month.toUpperCase(),
      amount: parseFloat(r.total || "0")
    }))
  };
}

export async function getCompaniesList() {
  const data = await db.query.companies.findMany({
    orderBy: [desc(companies.createdAt)],
  });

  // Manually count stations and users for each company as Drizzle relations might not be fully configured for these counts in a simple query
  const results = await Promise.all(data.map(async (company) => {
    const [stationsCount] = await db.select({ value: count() }).from(stations).where(eq(stations.companyId, company.id));
    const [usersCount] = await db.select({ value: count() }).from(users).where(eq(users.companyId, company.id));

    // Get current subscription
    const currentSub = await db.query.subscriptions.findFirst({
      where: eq(subscriptions.companyId, company.id),
      orderBy: [desc(subscriptions.endDate)],
      with: {
        plan: true
      }
    });

    return {
      ...company,
      stationsCount: stationsCount.value,
      usersCount: usersCount.value,
      currentSubscription: currentSub
    };
  }));

  return results;
}

export async function createCompany(data: { name: string; email?: string; phone?: string; address?: string; nif?: string }) {
  const [newCompany] = await db.insert(companies).values({
    name: data.name,
    email: data.email,
    phone: data.phone,
    address: data.address,
    nif: data.nif,
    status: "TRIAL",
  }).returning();
  return newCompany;
}

export async function updateCompanyStatus(companyId: string, status: any) {
  return await db.update(companies)
    .set({ status })
    .where(eq(companies.id, companyId))
    .returning();
}

export async function getSubscriptionPlans() {
  return await db.query.subscriptionPlans.findMany({
    orderBy: [desc(subscriptionPlans.price)],
  });
}

export async function createSubscriptionPlan(data: any) {
  return await db.insert(subscriptionPlans).values(data).returning();
}

export async function getPayments(filter?: { status?: any }) {
  let query = db.query.subscriptionPayments.findMany({
    with: {
      company: true,
    },
    orderBy: [desc(subscriptionPayments.paymentDate)],
  });

  // Note: if filter is needed, would use db.select().from(subscriptionPayments)...
  return await query;
}

export async function confirmPayment(paymentId: string, adminId: string, notes?: string) {
  try {
    const [payment] = await db.select().from(subscriptionPayments).where(eq(subscriptionPayments.id, paymentId));

    if (!payment) throw new Error("Paiement non trouvé");

    // On vérifie si l'admin existe
    let verifiedBy = adminId;
    const adminExists = await db.query.users.findFirst({ where: eq(users.id, adminId) });
    if (!adminExists) {
      const fallbackAdmin = await db.query.users.findFirst({ where: eq(users.role, "SUPERADMIN") });
      verifiedBy = fallbackAdmin?.id || adminId;
    }

    // Update payment status
    await db.update(subscriptionPayments)
      .set({
        status: "CONFIRMED",
        verifiedById: verifiedBy,
        verifiedAt: new Date(),
        notes: notes || payment.notes
      })
      .where(eq(subscriptionPayments.id, paymentId));

    // Si le paiement est lié à un abonnement, on l'active
    if (payment.subscriptionId) {
       await db.update(subscriptions)
        .set({ status: "ACTIVE" })
        .where(eq(subscriptions.id, payment.subscriptionId));

       // On active aussi l'entreprise
       await db.update(companies)
        .set({ status: "ACTIVE" })
        .where(eq(companies.id, payment.companyId));
    }

    return { success: true };
  } catch (error) {
    console.error("Error confirming payment:", error);
    throw error;
  }
}

export async function rejectPayment(paymentId: string, adminId: string, notes: string) {
  try {
    await db.update(subscriptionPayments)
      .set({
        status: "REFUSED",
        verifiedById: adminId,
        verifiedAt: new Date(),
        notes
      })
      .where(eq(subscriptionPayments.id, paymentId));
    return { success: true };
  } catch (error) {
    console.error("Error rejecting payment:", error);
    throw error;
  }
}

export async function onboardCompany(data: {
  company: { name: string; email: string; phone?: string; address?: string; nif?: string };
  station: { name: string; location?: string };
  admin: { name: string; email: string; phone?: string };
}) {
  try {
    return await db.transaction(async (tx) => {
      // 1. Create Company
      const [company] = await tx.insert(companies).values({
        ...data.company,
        status: "TRIAL",
      }).returning();

      // 2. Create Station
      const [station] = await tx.insert(stations).values({
        companyId: company.id,
        name: data.station.name,
        location: data.station.location,
      }).returning();

      // 3. Create Admin User (PDG)
      const userId = `user_${Math.random().toString(36).substring(2, 11)}`;
      const [user] = await tx.insert(users).values({
        id: userId,
        companyId: company.id,
        name: data.admin.name,
        email: data.admin.email,
        phone: data.admin.phone,
        role: "PDG",
        status: "ACTIVE",
      }).returning();

      return { success: true, companyId: company.id, userId: user.id };
    });
  } catch (error) {
    console.error("Onboarding error:", error);
    return { success: false, error: "Erreur lors de l'onboarding" };
  }
}

export async function getSupportTickets() {
  return await db.query.supportTickets.findMany({
    with: {
      company: true,
      user: true,
    },
    orderBy: [desc(supportTickets.createdAt)],
  });
}

export async function updateTicketStatus(ticketId: string, status: any) {
  return await db.update(supportTickets)
    .set({ status, updatedAt: new Date() })
    .where(eq(supportTickets.id, ticketId))
    .returning();
}

export async function getInvoices() {
  return await db.query.invoices.findMany({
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
}

export async function getAuditLogs() {
  return await db.query.platformAuditLogs.findMany({
    with: {
      user: true,
    },
    orderBy: [desc(platformAuditLogs.createdAt)],
    limit: 100,
  });
}

export async function getAllPlatformUsers() {
  try {
    const allUsers = await db.query.users.findMany({
      with: {
        company: true,
        station: true
      },
      orderBy: [desc(users.createdAt)]
    });
    return allUsers;
  } catch (error) {
    console.error("Error fetching all platform users:", error);
    return [];
  }
}

export async function getStationsList() {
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
  return await db.insert(platformAuditLogs).values(data).returning();
}
