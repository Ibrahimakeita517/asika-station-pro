"use server";

import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireTenantUser } from "@/lib/tenant-security";
import { hashPassword, verifyPassword } from "@/lib/password";
import { revalidatePath } from "next/cache";
import { generateSecret, generateURI, verify } from "otplib";
import QRCode from "qrcode";
import { encrypt } from "@/lib/encryption";

export const changePasswordAction = async (formData: FormData) => {
  try {
    const user = await requireTenantUser(["PDG", "GERANT", "CONTROLEUR", "ADMIN", "SUPERADMIN"]);

    const currentPassword = formData.get("currentPassword") as string;
    const newPassword = formData.get("newPassword") as string;
    const confirmPassword = formData.get("confirmPassword") as string;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return { error: "Tous les champs sont obligatoires." };
    }

    if (newPassword !== confirmPassword) {
      return { error: "Les nouveaux mots de passe ne correspondent pas." };
    }

    if (newPassword.length < 8) {
      return { error: "Le nouveau mot de passe doit faire au moins 8 caractères." };
    }

    const dbUser = await db.query.users.findFirst({
      where: eq(users.id, user.id),
    });

    if (!dbUser || !dbUser.password) {
      return { error: "Utilisateur non trouvé ou compte sans mot de passe." };
    }

    const isValid = verifyPassword(currentPassword, dbUser.password);
    if (!isValid) {
      return { error: "Le mot de passe actuel est incorrect." };
    }

    const hashed = hashPassword(newPassword);

    await db.update(users)
      .set({
        password: hashed,
        sessionVersion: (dbUser.sessionVersion || 0) + 1 // Invalide les autres sessions
      })
      .where(eq(users.id, user.id));

    revalidatePath("/pdg/profile");
    return { success: true };
  } catch (error: any) {
    return { error: error.message || "Une erreur est survenue." };
  }
};

export const generate2FASecretAction = async () => {
  try {
    const user = await requireTenantUser(["PDG", "GERANT", "CONTROLEUR", "ADMIN", "SUPERADMIN"]);

    const dbUser = await db.query.users.findFirst({
      where: eq(users.id, user.id),
    });

    if (!dbUser) return { error: "Utilisateur non trouvé." };
    if (dbUser.twoFactorEnabled) return { error: "La 2FA est déjà activée." };

    const secret = generateSecret();
    const otpauth = generateURI({
      secret,
      label: dbUser.email,
      issuer: "ASIKA-PRO",
    });
    const qrCodeUrl = await QRCode.toDataURL(otpauth);

    // On stocke le secret temporairement (ou on le renvoie juste au client pour validation)
    // Pour simplifier ici, on va le renvoyer pour que le client le soumette lors de la vérification
    return { secret, qrCodeUrl };
  } catch (error: any) {
    return { error: error.message || "Erreur lors de la génération du secret 2FA." };
  }
};

export const verifyAndEnable2FAAction = async (formData: FormData) => {
  try {
    const user = await requireTenantUser(["PDG", "GERANT", "CONTROLEUR", "ADMIN", "SUPERADMIN"]);
    const code = formData.get("code") as string;
    const secret = formData.get("secret") as string;

    if (!code || !secret) return { error: "Code et secret requis." };

    const isValid = await verify({ token: code, secret });
    if (!isValid) return { error: "Code de vérification incorrect." };

    await db.update(users)
      .set({
        twoFactorEnabled: true,
        twoFactorSecret: encrypt(secret),
      })
      .where(eq(users.id, user.id));

    revalidatePath("/pdg/profile");
    return { success: true };
  } catch (error: any) {
    return { error: error.message || "Erreur lors de l'activation de la 2FA." };
  }
};

export const disable2FAAction = async () => {
  try {
    const user = await requireTenantUser(["PDG", "GERANT", "CONTROLEUR", "ADMIN", "SUPERADMIN"]);

    await db.update(users)
      .set({
        twoFactorEnabled: false,
        twoFactorSecret: null,
      })
      .where(eq(users.id, user.id));

    revalidatePath("/pdg/profile");
    return { success: true };
  } catch (error: any) {
    return { error: error.message || "Erreur lors de la désactivation de la 2FA." };
  }
};

export const toggle2FAAction = async () => {
  // Cette fonction est conservée pour la compatibilité initiale mais on utilisera les nouvelles actions plus granulaires
  return { error: "Utilisez les actions spécifiques pour la 2FA." };
};
