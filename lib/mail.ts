import { Resend } from 'resend';

/**
 * Utilitaire d'envoi d'alertes par Email pour ASIKA-PRO via Resend
 */

export async function sendAdminLoginEmailAlert(userId: string, details: { ip: string; device: string; email: string }) {
  console.log(`[MAIL-ALERT] Préparation de l'envoi d'alerte email pour : ${details.email}`);

  const recipient = "security@asika.pro";

  try {
    const apiKey = process.env.RESEND_API_KEY;

    // Si la clé API n'est pas configurée, on reste en mode simulation
    if (!apiKey || apiKey === 're_xxx') {
      console.warn("⚠️ [MAIL-ALERT] RESEND_API_KEY manquante ou invalide.");
      return { success: true, simulated: true };
    }

    // Initialisation locale pour éviter les erreurs d'import/init au top-level
    const resend = new Resend(apiKey);

    const { data, error } = await resend.emails.send({
      from: 'ASIKA Security <onboarding@resend.dev>', // Utilisation du domaine par défaut pour tester si asika.pro est bloqué
      to: [recipient],
      subject: "🚨 ASIKA-PRO : Connexion Admin Détectée",
      html: `
        <div style="font-family: sans-serif; padding: 20px; color: #111; border: 1px solid #eee; border-radius: 10px;">
          <h1 style="color: #ff4d00; font-size: 20px;">Alerte de Sécurité ASIKA-PRO</h1>
          <p>Une connexion à un compte <strong>administrateur</strong> (${details.email}) a été détectée sur votre plateforme.</p>
          <hr style="border: none; border-top: 1px solid #eee; margin: 20px 0;" />
          <p><strong>Détails de la connexion :</strong></p>
          <ul>
            <li><strong>Adresse IP :</strong> ${details.ip}</li>
            <li><strong>Appareil :</strong> ${details.device}</li>
            <li><strong>Date :</strong> ${new Date().toLocaleString('fr-FR')}</li>
          </ul>
        </div>
      `,
    });

    if (error) {
      console.error("[MAIL-ALERT] Erreur Resend:", error);
      return { success: false, error };
    }

    return { success: true, id: data?.id };
  } catch (err) {
    console.error("[MAIL-ALERT] Erreur fatale Email:", err);
    return { success: false };
  }
}
