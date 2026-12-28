"use server";

import { db } from "@/db";
import { users } from "@/db/schema";
import { eq } from "drizzle-orm";
import { requireTenantUser } from "@/lib/tenant-security";
import { hashPassword, verifyPassword } from "@/lib/password";
import { revalidatePath } from "next/cache";
import { generateSecret, generateURI, verify } from "otplib";
import QRCode from "qrcode";
import { encrypt, decrypt } from "@/lib/encryption";
import { safeJSON } from "@/lib/utils";

export const changePasswordAction = async (formData: FormData) => {
  try {
    const user = await requireTenantUser(["PDG", "GERANT", "CONTROLEUR", "ADMIN", "SUPERADMIN"]);

    const currentPassword = formData.get("currentPassword") as string;
    const newPassword = formData.get("newPassword") as string;
    const confirmPassword = formData.get("confirmPassword") as string;

    if (!currentPassword || !newPassword || !confirmPassword) {
      return safeJSON({ error: "Tous les champs sont obligatoires." });
    }

    if (newPassword !== confirmPassword) {
      return safeJSON({ error: "Les nouveaux mots de passe ne correspondent pas." });
    }

    if (newPassword.length < 8) {
      return safeJSON({ error: "Le nouveau mot de passe doit faire au moins 8 caractères." });
    }

    const dbUser = await db.query.users.findFirst({
      where: eq(users.id, user.id),
    });

    if (!dbUser || !dbUser.password) {
      return safeJSON({ error: "Utilisateur non trouvé ou compte sans mot de passe." });
    }

    const isValid = verifyPassword(currentPassword, dbUser.password);
    if (!isValid) {
      return safeJSON({ error: "Le mot de passe actuel est incorrect." });
    }

    const hashed = hashPassword(newPassword);

    await db.update(users)
      .set({
        password: hashed,
        sessionVersion: (dbUser.sessionVersion || 0) + 1 // Invalide les autres sessions
      })
      .where(eq(users.id, user.id));

    revalidatePath("/pdg/profile");
    return safeJSON({ success: true });
  } catch (error: any) {
    return safeJSON({ error: error.message || "Une erreur est survenue." });
  }
};

export const generate2FASecretAction = async () => {
  try {
    const user = await requireTenantUser(["PDG", "GERANT", "CONTROLEUR", "ADMIN", "SUPERADMIN"]);

    const dbUser = await db.query.users.findFirst({
      where: eq(users.id, user.id),
    });

    if (!dbUser) return safeJSON({ error: "Utilisateur non trouvé." });

    // Rotation is allowed even if already enabled
    const secret = generateSecret();
    const otpauth = generateURI({
      secret,
      label: dbUser.email,
      issuer: "ASIKA-PRO",
    });
    const qrCodeUrl = await QRCode.toDataURL(otpauth);

    return safeJSON({ secret, qrCodeUrl });
  } catch (error: any) {
    return safeJSON({ error: error.message || "Erreur lors de la génération du secret 2FA." });
  }
};

export const verifyAndEnable2FAAction = async (formData: FormData) => {
  try {
    const user = await requireTenantUser(["PDG", "GERANT", "CONTROLEUR", "ADMIN", "SUPERADMIN"]);
    const code = formData.get("code") as string;
    const secret = formData.get("secret") as string;

    if (!code || !secret) return safeJSON({ error: "Code et secret requis." });

    const isValid = await verify({ token: code, secret });
    if (!isValid) return safeJSON({ error: "Code de vérification incorrect." });

    await db.update(users)
      .set({
        twoFactorEnabled: true,
        twoFactorSecret: encrypt(secret),
      })
      .where(eq(users.id, user.id));

    revalidatePath("/pdg/profile");
    return safeJSON({ success: true });
  } catch (error: any) {
    return safeJSON({ error: error.message || "Erreur lors de l'activation de la 2FA." });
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
    return safeJSON({ success: true });
  } catch (error: any) {
    return safeJSON({ error: error.message || "Erreur lors de la désactivation de la 2FA." });
  }
};

export const rotate2FASecretAction = async (formData: FormData) => {
  try {
    const user = await requireTenantUser(["PDG", "GERANT", "CONTROLEUR", "ADMIN", "SUPERADMIN"]);
    const code = formData.get("code") as string;
    const newSecret = formData.get("newSecret") as string;
    const currentCode = formData.get("currentCode") as string;

    if (!code || !newSecret) return safeJSON({ error: "Nouveau code et nouveau secret requis." });

    const dbUser = await db.query.users.findFirst({
      where: eq(users.id, user.id),
    });

    if (!dbUser || !dbUser.twoFactorEnabled || !dbUser.twoFactorSecret) {
      return safeJSON({ error: "La 2FA n'est pas activée pour ce compte." });
    }

    // Optionnel : Vérifier le code actuel pour plus de sécurité avant rotation
    if (currentCode) {
      const currentSecret = decrypt(dbUser.twoFactorSecret);
      const isCurrentValid = await verify({ token: currentCode, secret: currentSecret });
      if (!isCurrentValid) return safeJSON({ error: "Code 2FA actuel incorrect." });
    }

    // Vérifier le nouveau code avec le nouveau secret
    const isNewValid = await verify({ token: code, secret: newSecret });
    if (!isNewValid) return safeJSON({ error: "Nouveau code de vérification incorrect." });

    await db.update(users)
      .set({
        twoFactorSecret: encrypt(newSecret),
      })
      .where(eq(users.id, user.id));

    revalidatePath("/pdg/profile");
    return safeJSON({ success: true });
  } catch (error: any) {
    return safeJSON({ error: error.message || "Erreur lors de la rotation de la 2FA." });
  }
};

export const toggle2FAAction = async () => {
  // Cette fonction est conservée pour la compatibilité initiale mais on utilisera les nouvelles actions plus granulaires
  return safeJSON({ error: "Utilisez les actions spécifiques pour la 2FA." });
};
