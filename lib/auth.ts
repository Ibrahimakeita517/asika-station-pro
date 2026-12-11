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

export type SessionUser = Omit<typeof users.$inferSelect, "password"> & {
  subscriptionExpired?: boolean;
};

export async function getSessionUser(options: { checkSubscription?: boolean } = { checkSubscription: true }): Promise<SessionUser | null> {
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

  // Initialisation par défaut (valide pour les admins)
  const resultUser: SessionUser = { ...user, subscriptionExpired: false };

  if (user.role !== "ADMIN" && user.role !== "SUPERADMIN" && options.checkSubscription) {
    if (!user.companyId) return null;

    const { getCompanySubscriptionStatus } = await import("./subscription");
    const { isValid } = await getCompanySubscriptionStatus(user.companyId);

    if (!isValid) {
      resultUser.subscriptionExpired = true;
      // Note: On ne retourne pas null ici pour permettre au layout de rediriger vers /expired
    }

    if (user.stationId) {
      const [station] = await db.select({ companyId: stations.companyId })
        .from(stations)
        .where(eq(stations.id, user.stationId))
        .limit(1);
      if (!station || station.companyId !== user.companyId) return null;
    }
  }

  return resultUser;
}
