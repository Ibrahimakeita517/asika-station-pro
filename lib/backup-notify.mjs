import { sanitizeBackupError } from "./backup-safety.mjs";

export async function sendBackupFailureAlert(message, secrets = []) {
  const webhook = process.env.BACKUP_ALERT_WEBHOOK_URL;
  if (!webhook) {
    console.error("Backup failure notification not sent: no webhook is configured.");
    return;
  }

  const url = new URL(webhook);
  if (url.protocol !== "https:") {
    throw new Error("BACKUP_ALERT_WEBHOOK_URL must use HTTPS.");
  }

  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      text: `Échec de sauvegarde Asika Station: ${sanitizeBackupError(message, secrets)}`,
    }),
    signal: AbortSignal.timeout(8000),
  });
  if (!response.ok) {
    throw new Error(`Backup alert webhook returned HTTP ${response.status}.`);
  }
}
