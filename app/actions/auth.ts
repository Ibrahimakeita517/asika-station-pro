"use server";

import { cookies, headers } from "next/headers";
import { db } from "@/db";
import { platformSecurityEvents, users, companies, stations } from "@/db/schema";
import { eq, or, sql } from "drizzle-orm";
import { hashPassword, isHashedPassword, verifyPassword } from "@/lib/password";
import { APP_SESSION_COOKIE, createSessionToken } from "@/lib/session";
import { getSessionUser as getInternalSessionUser } from "@/lib/auth";
import { getCompanySubscriptionStatus } from "@/lib/subscription";
import { sendAdminLoginAlert } from "@/lib/notifications";
import { sendAdminLoginEmailAlert } from "@/lib/mail";
import { verify } from "otplib";
import { decrypt } from "@/lib/encryption";

export const getCurrentUser = async () => {
  const user = await getInternalSessionUser();
  if (!user) return null;

  // Sérialisation des dates pour éviter les erreurs "Unexpected Response" sur Next.js 16
  return {
    ...user,
    createdAt: user.createdAt instanceof Date ? user.createdAt.toISOString() : user.createdAt,
  };
};

export const loginAction = async (prevState: any, formData: FormData) => {
  // 1. Collecte des données de requête immédiatement
  const requestHeaders = await headers();
  const cookieStore = await cookies();

  const identifier = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const normalizedPhone = identifier.replace(/\D/g, "");

  const userAgent = requestHeaders.get("user-agent") || "Appareil inconnu";
  const forwardedFor = requestHeaders.get("x-forwarded-for");
  const ipAddress = forwardedFor?.split(",")[0]?.trim() || requestHeaders.get("x-real-ip") || "Inconnue";

  let user;
  try {
    const results = await db.select()
      .from(users)
      .where(identifier.includes("@")
        ? eq(users.email, identifier.toLowerCase())
        : or(eq(users.phone, normalizedPhone), eq(users.email, identifier))
      )
      .limit(1);
    user = results[0];
  } catch (err) {
    return { error: "Base de données inaccessible." };
  }

  // 2. Vérification Mot de passe
  const passwordMatches = Boolean(user?.password && password && verifyPassword(password, user.password));

  if (!user || !passwordMatches) {
    try {
      await db.insert(platformSecurityEvents).values({
        eventType: "LOGIN_BLOCKED",
        identifier: identifier || null,
        ipAddress,
        userAgent,
      });
    } catch (e) {}
    return { error: "Identifiant ou mot de passe incorrect." };
  }

  if (user.status !== "ACTIVE") {
    return { error: "Compte désactivé." };
  }

  // 3. Check 2FA
  if (user.twoFactorEnabled) {
    // If a 2FA code was provided, verify it
    const twoFactorCode = String(formData.get("twoFactorCode") || "").trim();
    if (!twoFactorCode) {
      return { requires2FA: true, userId: user.id, email: identifier, password: password };
    }

    const isValid2FA = await verify({
      token: twoFactorCode,
      secret: user.twoFactorSecret ? decrypt(user.twoFactorSecret) : "",
    });

    if (!isValid2FA) {
      return { requires2FA: true, userId: user.id, email: identifier, password: password, error: "Code 2FA incorrect." };
    }
  }

  // 4. Admin ou Client ?
  const isPlatformAdmin = user.role === "ADMIN" || user.role === "SUPERADMIN";

  if (!isPlatformAdmin && user.companyId) {
    const { isValid, company } = await getCompanySubscriptionStatus(user.companyId);
    if (!isValid) {
      return { expired: true, companyName: company?.name || "Entreprise" };
    }
  }

  // 4. Création Session
  const { token, expiresAt } = createSessionToken(user.id, user.sessionVersion);
  cookieStore.set(APP_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: false, // Important pour test IP locale
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt * 1000),
  });

  // 5. Alertes de Sécurité
  if (isPlatformAdmin) {
    console.log(`[AUTH] Tentative d'envoi d'alerte pour l'admin: ${user.email}`);

    // On utilise Promise.allSettled pour s'assurer que les promesses sont lancées
    // et on attend un tout petit peu ou on laisse le runtime gérer,
    // mais on ajoute des logs de succès/erreur.
    sendAdminLoginEmailAlert(user.id, {
      ip: ipAddress,
      device: userAgent,
      email: user.email || identifier
    }).then(res => {
      console.log("[AUTH] Résultat Alerte Email:", res);
    }).catch(e => {
      console.error("[AUTH] Erreur critique Alerte Email:", e);
    });

    sendAdminLoginAlert(user.id, {
      ip: ipAddress,
      device: userAgent
    }).then(res => {
      console.log("[AUTH] Résultat Alerte Push:", res);
    }).catch(e => {
      console.error("[AUTH] Erreur critique Alerte Push:", e);
    });
  }

  // 6. Redirection
  let targetUrl = "/dashboard";
  if (user.role === "GERANT") targetUrl = "/gerant/dashboard";
  if (user.role === "CONTROLEUR") targetUrl = "/controleur/dashboard";
  if (user.role === "PDG") targetUrl = "/pdg/dashboard";
  if (isPlatformAdmin) targetUrl = "/superadmin/dashboard";

  return { success: true, redirectTo: targetUrl };
}

export const logoutAction = async () => {
  const cookieStore = await cookies();
  cookieStore.delete(APP_SESSION_COOKIE);
  return { success: true };
};
