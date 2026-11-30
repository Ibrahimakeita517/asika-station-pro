import { createNeonAuth } from "@neon/auth/next/server";
import { cookies } from "next/headers";
import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";

export const auth = createNeonAuth({
    baseUrl: process.env.NEON_AUTH_BASE_URL || "https://ep-snowy-term-zanugcqv.neonauth.c-2.eu-west-2.aws.neon.tech/neondb/auth",
    cookies: {
        secret: process.env.NEON_AUTH_COOKIE_SECRET || "un_secret_tres_long_de_plus_de_32_caracteres_pour_le_dev",
    },
});

/**
 * Récupère l'utilisateur actuel, compatible avec le bypass dev et Neon Auth
 */
export async function getSessionUser() {
  const cookieStore = await cookies();
  const devUserId = cookieStore.get("user_id")?.value;

  if (devUserId) {
    const [user] = await db.select().from(users).where(eq(users.id, devUserId)).limit(1);
    if (!user) return null;

    // On récupère les relations manuellement ou via une requête séparée si besoin,
    // mais ici on peut souvent s'en passer pour le check de base.
    return user as any;
  }

  const { data } = await auth.getSession();
  if (!data?.user?.id) return null;

  const [user] = await db.select().from(users).where(eq(users.id, data.user.id)).limit(1);
  return user as any;
}
