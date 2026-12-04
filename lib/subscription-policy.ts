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

  if (company.status !== "ACTIVE" && company.status !== "TRIAL") return false;

  if (
    company.status === "TRIAL" &&
    now.getTime() < company.createdAt.getTime() + DEFAULT_TRIAL_PERIOD_DAYS * 24 * 60 * 60 * 1000
  ) {
    return true;
  }

  return subscriptions.some((subscription) => {
    const startsAt = subscription.startDate.getTime();
    const endsAt = subscription.endDate.getTime();
    if (!Number.isFinite(startsAt) || !Number.isFinite(endsAt) || startsAt > now.getTime()) {
      return false;
    }

    if (subscription.status === "ACTIVE") {
      return now.getTime() <= endsAt + gracePeriodDays * 24 * 60 * 60 * 1000;
    }

    return company.status === "ACTIVE" &&
      subscription.status === "PENDING" &&
      now.getTime() <= endsAt;
  });
}
