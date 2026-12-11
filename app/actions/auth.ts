"use server";

import { cookies, headers } from "next/headers";
import { db } from "@/db";
import { platformSecurityEvents, users } from "@/db/schema";
import { eq, or, sql } from "drizzle-orm";
import { hashPassword, isHashedPassword, verifyPassword } from "@/lib/password";
import { APP_SESSION_COOKIE, createSessionToken } from "@/lib/session";
import { getSessionUser } from "@/lib/auth";
import { isCompanyStatusAccessible } from "@/lib/tenant-policy";

export async function loginAction(prevState: any, formData: FormData) {
  const identifier = String(formData.get("email") || "").trim();
  const password = String(formData.get("password") || "");
  const normalizedPhone = identifier.replace(/\D/g, "");

  const user = await db.query.users.findFirst({
    where: identifier.includes("@")
      ? eq(users.email, identifier.toLowerCase())
      : or(eq(users.phone, normalizedPhone), eq(users.email, identifier)),
    with: { company: true },
  });

  const passwordMatches = Boolean(user?.password && password && verifyPassword(password, user.password));
  const isPlatformAdmin = user?.role === "ADMIN" || user?.role === "SUPERADMIN";

  // 1. Vérification des identifiants et mot de passe
  if (!user || !passwordMatches) {
    const requestHeaders = await headers();
    const forwardedFor = requestHeaders.get("x-forwarded-for");
    const ipAddress = forwardedFor?.split(",")[0]?.trim() || requestHeaders.get("x-real-ip");

    await db.insert(platformSecurityEvents).values({
      eventType: "LOGIN_BLOCKED",
      identifier: identifier || null,
      ipAddress,
      userAgent: requestHeaders.get("user-agent"),
    });
    return { error: "Identifiant ou mot de passe incorrect." };
  }

  // 2. Vérification du statut de l'utilisateur
  if (user.status !== "ACTIVE") {
    return { error: "Votre compte est désactivé. Veuillez contacter votre administrateur." };
  }

  // 3. Vérification de l'abonnement (uniquement pour les non-admins)
  if (!isPlatformAdmin) {
    if (!user.companyId) {
      return { error: "Erreur de configuration : entreprise non trouvée." };
    }

    const { getCompanySubscriptionStatus } = await import("@/lib/subscription");
    const { isValid, company } = await getCompanySubscriptionStatus(user.companyId);

    if (!isValid) {
      return {
        expired: true,
        companyName: company?.name || "Votre entreprise"
      };
    }
  }

  // 4. Mise à jour du hash du mot de passe si nécessaire
  if (user.password && !isHashedPassword(user.password)) {
    await db.update(users)
      .set({ password: hashPassword(password) })
      .where(eq(users.id, user.id));
  }

  // 5. Création de la session
  const cookieStore = await cookies();
  const { token, expiresAt } = createSessionToken(user.id, user.sessionVersion);
  cookieStore.set(APP_SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt * 1000),
  });

  // Nettoyage des cookies de développement
  cookieStore.delete("dev_bypass");
  cookieStore.delete("user_role");
  cookieStore.delete("user_id");

  // 6. Détermination de l'URL de redirection
  let targetUrl = "/dashboard";
  if (user.role === "GERANT") targetUrl = "/gerant/dashboard";
  if (user.role === "CONTROLEUR") targetUrl = "/controleur/dashboard";
  if (user.role === "PDG") targetUrl = "/pdg/dashboard";
  if (user.role === "ADMIN") targetUrl = "/superadmin/dashboard";

  return {
    success: true,
    redirectTo: targetUrl
  };
}

export async function logoutAction() {
  const user = await getSessionUser();
  if (user) {
    await db.update(users)
      .set({ sessionVersion: sql`${users.sessionVersion} + 1` })
      .where(eq(users.id, user.id));
  }

  const cookieStore = await cookies();
  cookieStore.delete(APP_SESSION_COOKIE);
  cookieStore.delete("dev_bypass");
  cookieStore.delete("user_role");
  cookieStore.delete("user_id");

  // On peut garder le redirect ici car c'est une action simple de déconnexion
  // Mais par sécurité on pourrait aussi renvoyer un objet
  return { logout: true };
}

export async function getCurrentUser() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) return null;

  return db.query.users.findFirst({
    where: eq(users.id, sessionUser.id),
    columns: { password: false },
    with: { company: true, station: true },
  });
}
