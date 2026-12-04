"use server";

import { cookies, headers } from "next/headers";
import { db } from "@/db";
import { platformSecurityEvents, users } from "@/db/schema";
import { eq, or, sql } from "drizzle-orm";
import { hashPassword, isHashedPassword, verifyPassword } from "@/lib/password";
import { APP_SESSION_COOKIE, createSessionToken } from "@/lib/session";
import { getSessionUser } from "@/lib/auth";
import { isCompanyStatusAccessible } from "@/lib/tenant-policy";
import { redirect } from "next/navigation";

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
  if (
    !user ||
    user.status !== "ACTIVE" ||
    !passwordMatches ||
    (!isPlatformAdmin && (!user.companyId || !user.company || !isCompanyStatusAccessible(user.company.status)))
  ) {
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

  if (user.password && !isHashedPassword(user.password)) {
    await db.update(users)
      .set({ password: hashPassword(password) })
      .where(eq(users.id, user.id));
  }

  const cookieStore = await cookies();
  const { token, expiresAt } = createSessionToken(user.id, user.sessionVersion);
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax" as const,
    path: "/",
    expires: new Date(expiresAt * 1000),
  };
  cookieStore.set(APP_SESSION_COOKIE, token, cookieOptions);
  cookieStore.delete("dev_bypass");
  cookieStore.delete("user_role");
  cookieStore.delete("user_id");
  cookieStore.delete("neon_auth_session");

  let redirect = "/dashboard";
  if (user.role === "GERANT") redirect = "/gerant/dashboard";
  if (user.role === "CONTROLEUR") redirect = "/controleur/dashboard";
  if (user.role === "PDG") redirect = "/pdg/dashboard";
  if (user.role === "ADMIN") redirect = "/superadmin/dashboard";

  return {
    success: true,
    role: user.role,
    redirect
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
  cookieStore.delete("neon_auth_session");

  redirect("/login");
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
