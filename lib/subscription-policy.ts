export const DEFAULT_TRIAL_PERIOD_DAYS = 20;

export type SubscriptionAccessRecord = {
  status: string;
  startDate: Date;
  endDate: Date;
};

export function canCompanyAccess(
  company: {
    status: string;
    createdAt: Date;
  },
  subscriptions: readonly SubscriptionAccessRecord[],
  gracePeriodDays: number,
  now = new Date(),
) {
  if (!Number.isInteger(gracePeriodDays) || gracePeriodDays < 0) {
    throw new Error("La période de grâce configurée est invalide.");
  }

  // 1. Si le statut est explicitement suspendu ou expiré, on bloque immédiatement
  // 1. BLOCAGE STRICT : Si l'admin a marqué l'entreprise comme suspendue ou expirée
  if (company.status === "SUSPENDED" || company.status === "EXPIRED" || company.status === "ARCHIVED") {
    return false;
  }

  // 2. LOGIQUE D'ABONNEMENT : Si des abonnements existent, ils priment sur la période d'essai
  if (subscriptions.length > 0) {
    return subscriptions.some((subscription) => {
      const startsAt = subscription.startDate.getTime();
      const endsAt = subscription.endDate.getTime();
      if (!Number.isFinite(startsAt) || !Number.isFinite(endsAt) || startsAt > now.getTime()) {
        return false;
      }

      if (subscription.status === "ACTIVE") {
        // On vérifie la date de fin + la période de grâce
        return now.getTime() <= endsAt + gracePeriodDays * 24 * 60 * 60 * 1000;
      }

      return company.status === "ACTIVE" &&
        subscription.status === "PENDING" &&
        now.getTime() <= endsAt;
    });
  }

  // 3. PÉRIODE D'ESSAI (TRIAL) : Uniquement si aucun abonnement n'a été créé
  if (company.status === "TRIAL") {
    const trialExpiry = company.createdAt.getTime() + DEFAULT_TRIAL_PERIOD_DAYS * 24 * 60 * 60 * 1000;
    return now.getTime() < trialExpiry;
  }

  return false;
}
