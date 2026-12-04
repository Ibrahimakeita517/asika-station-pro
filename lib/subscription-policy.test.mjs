import assert from "node:assert/strict";
import test from "node:test";
import { canCompanyAccess, DEFAULT_TRIAL_PERIOD_DAYS } from "./subscription-policy.ts";

const now = new Date("2026-12-03T12:00:00.000Z");
const trialCompany = {
  status: "TRIAL",
  createdAt: new Date(now.getTime() - 19 * 24 * 60 * 60 * 1000),
};

test("trial access lasts 20 days from company creation", () => {
  assert.equal(DEFAULT_TRIAL_PERIOD_DAYS, 20);
  assert.equal(canCompanyAccess(trialCompany, [], 3, now), true);
  assert.equal(canCompanyAccess({
    ...trialCompany,
    createdAt: new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000),
  }, [], 3, now), false);
});

test("expired trial requires a started active subscription", () => {
  const expiredTrial = {
    status: "TRIAL",
    createdAt: new Date(now.getTime() - 21 * 24 * 60 * 60 * 1000),
  };
  const pendingSubscription = {
    status: "PENDING",
    startDate: new Date(now.getTime() - 24 * 60 * 60 * 1000),
    endDate: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
  };
  const futureSubscription = {
    ...pendingSubscription,
    status: "ACTIVE",
    startDate: new Date(now.getTime() + 1),
  };
  const activeSubscription = {
    ...pendingSubscription,
    status: "ACTIVE",
  };

  assert.equal(canCompanyAccess(expiredTrial, [pendingSubscription], 3, now), false);
  assert.equal(canCompanyAccess(expiredTrial, [futureSubscription], 3, now), false);
  assert.equal(canCompanyAccess(expiredTrial, [activeSubscription], 3, now), true);
});

test("active subscriptions include configured grace, pending renewals do not", () => {
  const company = {
    status: "ACTIVE",
    createdAt: new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000),
  };
  const expiredYesterday = {
    status: "ACTIVE",
    startDate: new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000),
    endDate: new Date(now.getTime() - 24 * 60 * 60 * 1000),
  };
  const pending = { ...expiredYesterday, status: "PENDING" };

  assert.equal(canCompanyAccess(company, [expiredYesterday], 3, now), true);
  assert.equal(canCompanyAccess(company, [expiredYesterday], 0, now), false);
  assert.equal(canCompanyAccess(company, [pending], 3, now), false);
});

test("suspension and invalid grace settings fail closed", () => {
  const suspended = {
    status: "SUSPENDED",
    createdAt: new Date(now.getTime() - 24 * 60 * 60 * 1000),
  };
  assert.equal(canCompanyAccess(suspended, [], 3, now), false);
  assert.throws(() => canCompanyAccess(trialCompany, [], -1, now), /période de grâce/i);
});
