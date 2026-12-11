import { db } from "@/db";
import { companies, platformSettings, subscriptions } from "@/db/schema";
import { and, desc, eq, inArray } from "drizzle-orm";
import { canCompanyAccess } from "./subscription-policy";

export async function getCompanySubscriptionStatus(companyId: string) {
  const [company] = await db.select({
    id: companies.id,
    name: companies.name,
    status: companies.status,
    createdAt: companies.createdAt,
  })
    .from(companies)
    .where(eq(companies.id, companyId))
    .limit(1);

  if (!company) {
    return { isValid: false, company: null };
  }

  const [[settings], activeSubscriptions] = await Promise.all([
    db.select({ gracePeriodDays: platformSettings.gracePeriodDays })
      .from(platformSettings)
      .orderBy(desc(platformSettings.updatedAt))
      .limit(1),
    db.select({
      status: subscriptions.status,
      startDate: subscriptions.startDate,
      endDate: subscriptions.endDate,
    })
      .from(subscriptions)
      .where(and(
        eq(subscriptions.companyId, companyId),
        inArray(subscriptions.status, ["ACTIVE", "PENDING"]),
      )),
  ]);

  const isValid = canCompanyAccess(
    company,
    activeSubscriptions,
    settings?.gracePeriodDays ?? 3,
    new Date(),
  );

  return {
    isValid,
    company,
  };
}
