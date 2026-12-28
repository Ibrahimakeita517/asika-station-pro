import { db } from "@/db";
import { companies, platformSettings, subscriptions } from "@/db/schema";
import { and, desc, eq, inArray } from "drizzle-orm";
import { canCompanyAccess } from "./subscription-policy";

export async function getCompanySubscriptionStatus(companyId: string) {
  const companyResults = await db.select({
    id: companies.id,
    name: companies.name,
    status: companies.status,
    createdAt: companies.createdAt,
  })
    .from(companies)
    .where(eq(companies.id, companyId))
    .limit(1);

  const company = companyResults[0];

  if (!company) {
    return { isValid: false, company: null };
  }

  const [settingsResults, activeSubscriptions] = await Promise.all([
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

  const settings = settingsResults[0];

  const isValid = canCompanyAccess(
    company,
    activeSubscriptions,
    settings?.gracePeriodDays ?? 3,
    new Date(),
  );

  let reason: "EXPIRED" | "SUSPENDED" | null = null;
  let isGracePeriod = false;

  if (!isValid) {
    reason = company.status === "SUSPENDED" ? "SUSPENDED" : "EXPIRED";
  } else if (company.status === "ACTIVE" && activeSubscriptions.length > 0) {
    // Si c'est valide mais que la date de fin la plus lointaine est dépassée, on est en période de grâce
    const maxEndDate = Math.max(...activeSubscriptions.map(s => s.endDate.getTime()));
    if (new Date().getTime() > maxEndDate) {
      isGracePeriod = true;
    }
  }

  return {
    isValid,
    company,
    reason,
    isGracePeriod,
  };
}
