"use server";

import { db } from "@/db";
import { tanks, anomalies, users, pumps, stations } from "@/db/schema";
import { eq, and, desc, lt, gte } from "drizzle-orm";
import { requireTenantStation } from "@/lib/tenant-security";

export async function getUrgentNotifications(stationId: string) {
  try {
    const { user, companyId } = await requireTenantStation(
      ["GERANT"],
      stationId,
      "Accès réservé au gérant de cette station.",
    );

    const notifications: any[] = [];

    // 1. Alertes Stocks Bas
    const lowStocks = await db
      .select()
      .from(tanks)
      .where(
        and(
          eq(tanks.stationId, stationId),
          lt(tanks.currentStock, tanks.alertThreshold)
        )
      );

    lowStocks.forEach(tank => {
      notifications.push({
        id: `stock-${tank.id}`,
        title: `Stock Bas : ${tank.fuelType}`,
        message: `La cuve ${tank.name} est à ${tank.currentStock}L. Seuil d'alerte à ${tank.alertThreshold}L.`,
        category: "STOCK",
        urgent: true,
        time: "Réel",
        actionUrl: "/gerant/stocks"
      });
    });

    // 2. Anomalies de Passation en attente
    const pendingAnomalies = await db
      .select({
        id: anomalies.id,
        type: anomalies.type,
        message: anomalies.description,
        createdAt: anomalies.detectedAt,
        pompisteName: users.name,
      })
      .from(anomalies)
      .leftJoin(users, eq(anomalies.detectedById, users.id))
      .where(
        and(
          eq(anomalies.stationId, stationId),
          eq(anomalies.companyId, user.companyId),
          eq(anomalies.status, "NEW")
        )
      )
      .limit(5);

    pendingAnomalies.forEach(ano => {
      notifications.push({
        id: `ano-${ano.id}`,
        title: "Anomalie de Passation",
        message: `${ano.pompisteName} signale : ${ano.message}`,
        category: "PASSATION",
        urgent: ano.type === "CRITICAL",
        time: new Date(ano.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        actionUrl: "/gerant/anomalies"
      });
    });

    return notifications.sort((a, b) => (a.urgent === b.urgent ? 0 : a.urgent ? -1 : 1));
  } catch (error) {
    console.error("Erreur notifications:", error);
    return [];
  }
}
