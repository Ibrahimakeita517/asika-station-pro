"use server";

import { db } from "@/db";
import { pushSubscriptions, incidents, anomalies, tanks } from "@/db/schema";
import { getCurrentUser } from "./auth";
import { eq, and, desc, lt, sql } from "drizzle-orm";
import { safeJSON } from "@/lib/utils";

export async function getUrgentNotifications(stationId: string) {
  try {
    const [openIncidents, newAnomalies, lowStockTanks] = await Promise.all([
      db.query.incidents.findMany({
        where: and(eq(incidents.stationId, stationId), eq(incidents.status, "OPEN")),
        limit: 5,
        orderBy: [desc(incidents.createdAt)],
      }),
      db.query.anomalies.findMany({
        where: and(eq(anomalies.stationId, stationId), eq(anomalies.status, "NEW")),
        limit: 5,
        orderBy: [desc(anomalies.detectedAt)],
      }),
      db.select().from(tanks).where(and(
        eq(tanks.stationId, stationId),
        sql`CAST(${tanks.currentStock} AS NUMERIC) <= CAST(${tanks.alertThreshold} AS NUMERIC)`
      )).limit(5)
    ]);

    const notifications = [
      ...openIncidents.map(i => ({
        id: `incident-${i.id}`,
        category: "INCIDENT",
        title: i.type,
        message: i.description,
        urgent: true,
        time: new Date(i.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
      })),
      ...newAnomalies.map(a => ({
        id: `anomaly-${a.id}`,
        category: "ANOMALIE",
        title: a.type,
        message: a.description,
        urgent: a.severity === "HIGH" || a.severity === "CRITICAL",
        time: new Date(a.detectedAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
      })),
      ...lowStockTanks.map(t => ({
        id: `stock-${t.id}`,
        category: "STOCK",
        title: `Stock bas : ${t.name}`,
        message: `Le niveau est à ${t.currentStock} L (Seuil : ${t.alertThreshold} L)`,
        urgent: true,
        time: "Maintenant"
      }))
    ];

    return safeJSON(notifications);
  } catch (error) {
    console.error("Erreur recoupement notifications:", error);
    return safeJSON([]);
  }
}

export async function saveSubscriptionAction(subscription: string) {
  const user = await getCurrentUser();
  if (!user) return safeJSON({ error: "Non authentifié" });

  try {
    // Vérifier si cet appareil est déjà enregistré pour éviter les doublons
    const existing = await db.select()
      .from(pushSubscriptions)
      .where(
        and(
          eq(pushSubscriptions.userId, user.id),
          eq(pushSubscriptions.subscription, subscription)
        )
      )
      .limit(1);

    if (existing.length === 0) {
      await db.insert(pushSubscriptions).values({
        userId: user.id,
        subscription: subscription,
      });
    }

    return safeJSON({ success: true });
  } catch (error) {
    console.error("Erreur sauvegarde subscription:", error);
    return safeJSON({ error: "Échec de l'enregistrement de l'appareil" });
  }
}
