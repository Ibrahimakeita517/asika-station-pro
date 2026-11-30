"use server";

import { cookies } from "next/headers";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

import { redirect } from "next/navigation";

export async function loginAction(prevState: any, formData: FormData) {
  const email = formData.get("email") as string;

  // En phase de développement, on cherche l'utilisateur par son email
  const user = await db.query.users.findFirst({
    where: eq(users.email, email),
  });

  if (!user) {
    return { error: "Utilisateur non trouvé. Utilisez vos emails de test (ibrahimakeita24.ml, gerant@station.ml, pompiste@station.ml, etc.)." };
  }

  if (user.status === 'INACTIVE') {
    return { error: "Ce compte a été désactivé par le gérant. Vous n'avez plus accès à la plateforme." };
  }

  const cookieStore = await cookies();
  cookieStore.set("dev_bypass", "true", { path: "/" });
  cookieStore.set("user_role", user.role, { path: "/" });
  cookieStore.set("user_id", user.id, { path: "/" });
  cookieStore.set("neon_auth_session", `session_${user.role.toLowerCase()}`, { path: "/" });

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
  const cookieStore = await cookies();
  cookieStore.delete("dev_bypass");
  cookieStore.delete("user_role");
  cookieStore.delete("user_id");
  cookieStore.delete("neon_auth_session");

  redirect("/login");
}

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const userId = cookieStore.get("user_id")?.value;
  if (!userId) return null;

  return await db.query.users.findFirst({
    where: eq(users.id, userId),
    with: {
      station: true,
      company: true,
    }
  });
}
