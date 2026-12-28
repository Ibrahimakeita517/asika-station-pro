"use server";

import { cookies, headers } from "next/headers";
import { db } from "@/db";
import { platformSecurityEvents, users } from "@/db/schema";
import { eq, or } from "drizzle-orm";
import { verifyPassword } from "@/lib/password";
import { APP_SESSION_COOKIE, createSessionToken } from "@/lib/session";
import { getSessionUser as getInternalSessionUser } from "@/lib/auth";
import { getCompanySubscriptionStatus } from "@/lib/subscription";
import { sendAdminLoginAlert } from "@/lib/notifications";
import { sendAdminLoginEmailAlert } from "@/lib/mail";
import { verify } from "otplib";
import { decrypt } from "@/lib/encryption";
import { safeJSON } from "@/lib/utils";

export const getCurrentUser = async () => {
  try {
    const user = await getInternalSessionUser();
    if (!user) return safeJSON(null);

    // On s'assure que tout est sérialisable et propre
    return safeJSON({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      companyId: user.companyId || null,
      stationId: user.stationId || null,
      permissions: user.permissions || null,
      status: user.status,
      subscriptionExpired: user.subscriptionExpired || false,
      subscriptionReason: user.subscriptionReason || null,
      isGracePeriod: user.isGracePeriod || false,
      createdAt: user.createdAt ? new Date(user.createdAt).toISOString() : null,
    });
  } catch (e) {
    console.error("Error in getCurrentUser:", e);
    return safeJSON(null);
  }
};

export const loginAction = async (prevState: any, formData: FormData) => {
  try {
    // Collecte des headers au tout début
    const h = await headers();
    const userAgent = h.get("user-agent") || "Appareil inconnu";
    const ip = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "Inconnue";

    const identifier = String(formData.get("email") || "").trim();
    const password = String(formData.get("password") || "");
    const normalizedPhone = identifier.replace(/\D/g, "");

    // 1. Trouver l'utilisateur
    const results = await db.select().from(users).where(
      identifier.includes("@")
        ? eq(users.email, identifier.toLowerCase())
        : or(eq(users.phone, normalizedPhone), eq(users.email, identifier))
    ).limit(1);

    const user = results[0];
    if (!user || !user.password || !verifyPassword(password, user.password)) {
      return safeJSON({ error: "Identifiant ou mot de passe incorrect." });
    }

    if (user.status !== "ACTIVE") {
      return safeJSON({ error: "Votre compte est désactivé. Contactez l'administrateur." });
    }

    // 2. Vérification 2FA
    if (user.twoFactorEnabled) {
      const code = String(formData.get("twoFactorCode") || "").trim();
      if (!code) {
        return safeJSON({ requires2FA: true, userId: user.id, email: identifier, password: password });
      }
      const isValid = verify({
        token: code,
        secret: user.twoFactorSecret ? decrypt(user.twoFactorSecret) : "",
      });
      if (!isValid) {
        return safeJSON({ requires2FA: true, userId: user.id, email: identifier, password: password, error: "Code 2FA invalide." });
      }
    }

    // 3. LOGIQUE D'EXPIRATION
    const isPlatformAdmin = user.role === "ADMIN" || user.role === "SUPERADMIN";
    if (!isPlatformAdmin && user.companyId) {
      const status = await getCompanySubscriptionStatus(user.companyId);
      if (!status.isValid) {
        return safeJSON({
          expired: true,
          reason: status.reason, // "EXPIRED" ou "SUSPENDED"
          companyName: status.company?.name || "Votre entreprise"
        });
      }
    }

    // 4. Connexion réussie
    const { token, expiresAt } = createSessionToken(user.id, user.sessionVersion);
    const c = await cookies();
    c.set(APP_SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      expires: new Date(expiresAt * 1000),
    });

    // Alertes de sécurité (non-bloquantes)
    if (isPlatformAdmin) {
      void sendAdminLoginEmailAlert(user.id, { ip, device: userAgent, email: user.email || identifier }).catch(() => {});
      void sendAdminLoginAlert(user.id, { ip, device: userAgent }).catch(() => {});
    }

    // Détermination de l'URL cible
    let target = "/dashboard";
    if (user.role === "GERANT") target = "/gerant/dashboard";
    if (user.role === "CONTROLEUR") target = "/controleur/dashboard";
    if (user.role === "PDG") target = "/pdg/dashboard";
    if (isPlatformAdmin) target = "/superadmin/dashboard";

    return safeJSON({ success: true, redirectTo: target });

  } catch (error) {
    console.error("Erreur critique login:", error);
    return safeJSON({ error: "Une erreur serveur est survenue. Veuillez réessayer." });
  }
};

export const logoutAction = async () => {
  const c = await cookies();
  c.delete(APP_SESSION_COOKIE);
  return safeJSON({ success: true });
};
