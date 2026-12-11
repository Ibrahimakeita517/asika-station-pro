import "server-only";

import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { stations } from "@/db/schema";
import { getSessionUser, type SessionUser } from "@/lib/auth";
import { canAccessTenantStation } from "@/lib/tenant-policy";

export type TenantUser = SessionUser & { companyId: string };

export type TenantStationContext = {
  user: TenantUser & { stationId: string };
  companyId: string;
  stationId: string;
};

export async function getTenantUser(
  allowedRoles: readonly string[],
): Promise<TenantUser | null> {
  const user = await getSessionUser();
  if (!user || !user.companyId || !allowedRoles.includes(user.role)) return null;
  return { ...user, companyId: user.companyId };
}

export async function requireTenantUser(
  allowedRoles: readonly string[],
  message = "Accès réservé au personnel autorisé de l'entreprise.",
): Promise<TenantUser> {
  const user = await getTenantUser(allowedRoles);
  if (!user) throw new Error(message);

  if (user.subscriptionExpired) {
    throw new Error("Votre abonnement a expiré. Veuillez contacter le support au 83221696 pour le renouveler.");
  }

  return user;
}

export async function requirePlatformAdmin() {
  const user = await getSessionUser({ checkSubscription: false });
  if (!user || (user.role !== "ADMIN" && user.role !== "SUPERADMIN")) {
    throw new Error("Accès réservé aux administrateurs de la plateforme.");
  }
  return user;
}

export async function requireTenantStation(
  allowedRoles: readonly string[],
  requestedStationId?: string,
  message = "Accès réservé à cette station.",
): Promise<TenantStationContext> {
  const user = await requireTenantUser(allowedRoles, message);
  const stationRestricted = user.role === "GERANT" || user.role === "POMPISTE";
  const stationId = stationRestricted ? user.stationId : requestedStationId ?? user.stationId;

  if (!stationId || (stationRestricted && requestedStationId && requestedStationId !== user.stationId)) {
    throw new Error(message);
  }

  const [station] = await db.select({
    id: stations.id,
    companyId: stations.companyId,
  })
    .from(stations)
    .where(and(
      eq(stations.id, stationId),
      eq(stations.companyId, user.companyId),
    ))
    .limit(1);

  if (!station || !canAccessTenantStation(user, station)) {
    throw new Error(message);
  }

  return {
    user: { ...user, stationId: station.id },
    companyId: user.companyId,
    stationId: station.id,
  };
}
