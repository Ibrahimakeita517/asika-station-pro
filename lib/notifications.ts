import { setVapidDetails, sendNotification } from "web-push";
import { db } from "@/db";
import { pushSubscriptions } from "@/db/schema";
import { eq } from "drizzle-orm";

// Configuration VAPID (doit être dans vos variables d'environnement)
const vapidKeys = {
  publicKey: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || "",
  privateKey: process.env.VAPID_PRIVATE_KEY || "",
};

if (vapidKeys.publicKey && vapidKeys.privateKey) {
  setVapidDetails(
    "mailto:support@asika-stations.com",
    vapidKeys.publicKey,
    vapidKeys.privateKey
  );
}

export async function sendAdminLoginAlert(userId: string, details: { ip: string, device: string }) {
  try {
    // 1. Récupérer les abonnements push de l'admin
    const subs = await db.select()
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.userId, userId));

    if (subs.length === 0) {
      console.log("Aucun appareil enregistré pour les notifications push de cet admin.");
      return;
    }

    const payload = JSON.stringify({
      title: "🚨 Alerte Sécurité ASIKA",
      body: `Nouvelle connexion Admin détectée.\nIP: ${details.ip}\nAppareil: ${details.device}\nSi ce n'est pas vous, changez votre mot de passe immédiatement.`,
      icon: "/img/logo.png",
      badge: "/img/logo.png",
      tag: "admin-login-alert",
      data: {
        url: "/superadmin/security"
      }
    });

    // 2. Envoyer à tous les appareils
    const notifications = subs.map(s => {
      const pushConfig = JSON.parse(s.subscription);
      return sendNotification(pushConfig, payload).catch(err => {
        if (err.statusCode === 410 || err.statusCode === 404) {
          // L'abonnement a expiré ou est invalide, on le supprime
          return db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, s.id));
        }
        throw err;
      });
    });

    await Promise.all(notifications);
  } catch (error) {
    console.error("Erreur lors de l'envoi de l'alerte de connexion:", error);
  }
}
