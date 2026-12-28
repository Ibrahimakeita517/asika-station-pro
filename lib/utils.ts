import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Formate un montant en FCFA
 */
export function formatFCFA(amount: number | string) {
  const value = typeof amount === "string" ? parseFloat(amount) : amount;
  return new Intl.NumberFormat("fr-FR", {
    style: "currency",
    currency: "XOF",
    minimumFractionDigits: 0,
  }).format(value).replace("XOF", "FCFA");
}

/**
 * Formate une date au fuseau horaire de Bamako
 */
export function formatDate(date: Date | string) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Africa/Bamako",
  }).format(new Date(date));
}

/**
 * Nettoie un objet pour la sérialisation Next.js (supprime undefined, convertit Date en string, gère BigInt)
 * Crucial pour éviter les erreurs "Unexpected response" dans Next.js 16+ Turbopack.
 */
export function safeJSON<T>(obj: T): T {
  if (obj === undefined) return null as any;
  return JSON.parse(
    JSON.stringify(obj, (key, value) => {
      if (typeof value === "bigint") return Number(value);
      return value;
    })
  );
}
