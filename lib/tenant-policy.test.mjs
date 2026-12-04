import assert from "node:assert/strict";
import test from "node:test";
import {
  canAccessTenantStation,
  canControllerCreateCompanyRole,
  isCompanyStatusAccessible,
} from "./tenant-policy.ts";

const stations = [
  { id: "station-a1", companyId: "company-a" },
  { id: "station-a2", companyId: "company-a" },
  { id: "station-b1", companyId: "company-b" },
  { id: "station-c1", companyId: "company-c" },
];

test("company roles can access only stations belonging to their tenant", () => {
  for (const role of ["PDG", "CONTROLEUR"]) {
    const user = { role, companyId: "company-a", stationId: null };
    assert.equal(canAccessTenantStation(user, stations[0]), true);
    assert.equal(canAccessTenantStation(user, stations[1]), true);
    assert.equal(canAccessTenantStation(user, stations[2]), false);
    assert.equal(canAccessTenantStation(user, stations[3]), false);
  }
});

test("station roles cannot access another station, even within their tenant", () => {
  for (const role of ["GERANT", "POMPISTE"]) {
    const user = { role, companyId: "company-a", stationId: "station-a1" };
    assert.equal(canAccessTenantStation(user, stations[0]), true);
    assert.equal(canAccessTenantStation(user, stations[1]), false);
    assert.equal(canAccessTenantStation(user, stations[2]), false);
    assert.equal(canAccessTenantStation(user, stations[3]), false);
  }
});

test("only active and trial companies pass the application access status check", () => {
  assert.equal(isCompanyStatusAccessible("ACTIVE"), true);
  assert.equal(isCompanyStatusAccessible("TRIAL"), true);
  assert.equal(isCompanyStatusAccessible("SUSPENDED"), false);
  assert.equal(isCompanyStatusAccessible("EXPIRED"), false);
  assert.equal(isCompanyStatusAccessible("ARCHIVED"), false);
});

test("controllers cannot create users with a higher company role", () => {
  assert.equal(canControllerCreateCompanyRole("GERANT"), true);
  assert.equal(canControllerCreateCompanyRole("POMPISTE"), true);
  assert.equal(canControllerCreateCompanyRole("PDG"), false);
  assert.equal(canControllerCreateCompanyRole("CONTROLEUR"), false);
  assert.equal(canControllerCreateCompanyRole("ADMIN"), false);
});
