import { createNeonAuth } from "@neon/auth/next/server";
import { cookies } from "next/headers";
import { db } from "@/db";
import { companies, platformSettings, stations, subscriptions, users } from "@/db/schema";
import { and, desc, eq, inArray } from "drizzle-orm";
import { APP_SESSION_COOKIE, verifySessionToken } from "@/lib/session";
import { canCompanyAccess } from "@/lib/subscription-policy";

const neonAuthCookieSecret = process.env.NEON_AUTH_COOKIE_SECRET;
if (!neonAuthCookieSecret || Buffer.byteLength(neonAuthCookieSecret) < 32) {
  throw new Error("NEON_AUTH_COOKIE_SECRET must be configured with at least 32 bytes.");
}

export const auth = createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL || "https://ep-snowy-term-zanugcqv.neonauth.c-2.eu-west-2.aws.neon.tech/neondb/auth",
    cookies: {
        secret: neonAuthCookieSecret,
    },
});

export type SessionUser = Omit<typeof users.$inferSelect, "password">;

export async function getSessionUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const appSession = verifySessionToken(cookieStore.get(APP_SESSION_COOKIE)?.value);
  let userId = appSession?.userId;

  if (!userId && !cookieStore.has(APP_SESSION_COOKIE)) {
    const { data } = await auth.getSession();
    userId = data?.user?.id;
  }
  if (!userId) return null;

  const user = await db.query.users.findFirst({
    where: eq(users.id, userId),
    columns: { password: false },
  });
  if (!user || user.status !== "ACTIVE") return null;
  if (appSession && user.sessionVersion !== appSession.sessionVersion) return null;

  if (user.role !== "ADMIN" && user.role !== "SUPERADMIN") {
    if (!user.companyId) return null;
    const [company] = await db.select({
      status: companies.status,
      createdAt: companies.createdAt,
    })
      .from(companies)
      .where(eq(companies.id, user.companyId))
      .limit(1);
    if (!company) return null;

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
          eq(subscriptions.companyId, user.companyId),
          inArray(subscriptions.status, ["ACTIVE", "PENDING"]),
        )),
    ]);

    if (!canCompanyAccess(
      company,
      activeSubscriptions,
      settings?.gracePeriodDays ?? 3,
      new Date(),
    )) {
      return null;
    }

    if (user.stationId) {
      const [station] = await db.select({ companyId: stations.companyId })
        .from(stations)
        .where(eq(stations.id, user.stationId))
        .limit(1);
      if (!station || station.companyId !== user.companyId) return null;
    }
  }

  return user;
}
