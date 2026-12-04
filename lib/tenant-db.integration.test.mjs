import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import * as dotenv from "dotenv";
import { Pool } from "@neondatabase/serverless";
import { canAccessTenantStation } from "./tenant-policy.ts";

dotenv.config({ path: ".env.local" });

test("three synthetic tenants enforce company and station scope predicates", async (t) => {
  const connectionString = process.env.TENANT_TEST_DATABASE_URL;
  const confirmHost = process.env.TENANT_TEST_CONFIRM_HOST;
  if (!connectionString || !confirmHost) {
    t.skip("Configure a disposable TENANT_TEST_DATABASE_URL and TENANT_TEST_CONFIRM_HOST.");
    return;
  }

  const testUrl = new URL(connectionString);
  if (testUrl.host !== confirmHost) {
    throw new Error("TENANT_TEST_CONFIRM_HOST does not match the test database host.");
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error("Tenant integration tests cannot run with NODE_ENV=production.");
  }
  if (process.env.DATABASE_URL) {
    const applicationUrl = new URL(process.env.DATABASE_URL);
    if (
      testUrl.hostname.replace("-pooler", "") === applicationUrl.hostname.replace("-pooler", "") &&
      testUrl.pathname === applicationUrl.pathname
    ) {
      throw new Error("The integration test database must be separate from DATABASE_URL.");
    }
  }

  const pool = new Pool({ connectionString });
  const client = await pool.connect();
  let transactionOpen = false;

  try {
    await client.query("BEGIN");
    transactionOpen = true;

    const fixtureId = randomUUID();
    const companyRows = await client.query(
      "INSERT INTO companies (name) VALUES ($1), ($2), ($3) RETURNING id",
      ["a", "b", "c"].map((suffix) => `Tenant isolation test ${fixtureId} ${suffix}`),
    );
    const [companyA, companyB, companyC] = companyRows.rows;
    const stationRows = await client.query(
      "INSERT INTO stations (company_id, name) VALUES ($1, 'A-1'), ($1, 'A-2'), ($2, 'B-1'), ($3, 'C-1') RETURNING id, company_id, name",
      [companyA.id, companyB.id, companyC.id],
    );
    const usersByCompany = [];

    for (const [companyIndex, company] of companyRows.rows.entries()) {
      const assignedStation = stationRows.rows.find((station) => station.company_id === company.id);
      const principals = [];
      for (const role of ["PDG", "CONTROLEUR", "GERANT", "POMPISTE"]) {
        const id = `${fixtureId}-${companyIndex}-${role.toLowerCase()}`;
        const stationId = ["GERANT", "POMPISTE"].includes(role) ? assignedStation.id : null;
        const result = await client.query(
          "INSERT INTO users (id, company_id, station_id, name, email, role) VALUES ($1, $2, $3, $4, $5, $6) RETURNING role, company_id, station_id",
          [id, company.id, stationId, role, `${id}@example.invalid`, role],
        );
        principals.push(result.rows[0]);
      }
      usersByCompany.push(principals);
    }

    for (let companyIndex = 0; companyIndex < companyRows.rows.length; companyIndex += 1) {
      const company = companyRows.rows[companyIndex];
      const ownStations = stationRows.rows.filter((station) => station.company_id === company.id);
      const foreignStations = stationRows.rows.filter((station) => station.company_id !== company.id);
      const storedStations = await client.query(
        "SELECT id FROM stations WHERE company_id = $1",
        [company.id],
      );

      assert.deepEqual(
        new Set(storedStations.rows.map((station) => station.id)),
        new Set(ownStations.map((station) => station.id)),
      );

      for (const principal of usersByCompany[companyIndex]) {
        for (const station of ownStations) {
          const expected = ["PDG", "CONTROLEUR"].includes(principal.role) ||
            principal.station_id === station.id;
          assert.equal(
            canAccessTenantStation({
              role: principal.role,
              companyId: principal.company_id,
              stationId: principal.station_id,
            }, {
              id: station.id,
              companyId: station.company_id,
            }),
            expected,
            `${principal.role} should have the expected scope for ${station.name}`,
          );
        }
        for (const station of foreignStations) {
          assert.equal(canAccessTenantStation({
            role: principal.role,
            companyId: principal.company_id,
            stationId: principal.station_id,
          }, {
            id: station.id,
            companyId: station.company_id,
          }), false);
        }
      }

      const foreignStation = foreignStations[0];
      const tamperedRead = await client.query(
        "SELECT id FROM stations WHERE id = $1 AND company_id = $2",
        [foreignStation.id, company.id],
      );
      assert.equal(tamperedRead.rowCount, 0);

      const tamperedUpdate = await client.query(
        "UPDATE stations SET name = 'Cross-tenant modification blocked' WHERE id = $1 AND company_id = $2 RETURNING id",
        [foreignStation.id, company.id],
      );
      assert.equal(tamperedUpdate.rowCount, 0);

      const tamperedDelete = await client.query(
        "DELETE FROM stations WHERE id = $1 AND company_id = $2 RETURNING id",
        [foreignStation.id, company.id],
      );
      assert.equal(tamperedDelete.rowCount, 0);

      const manager = usersByCompany[companyIndex].find((principal) => principal.role === "GERANT");
      const otherOwnStation = ownStations.find((station) => station.id !== manager.station_id);
      if (otherOwnStation) {
        assert.equal(canAccessTenantStation({
          role: manager.role,
          companyId: manager.company_id,
          stationId: manager.station_id,
        }, {
          id: otherOwnStation.id,
          companyId: otherOwnStation.company_id,
        }), false);
      }
    }

    await client.query("ROLLBACK");
    transactionOpen = false;
  } finally {
    try {
      if (transactionOpen) await client.query("ROLLBACK");
    } finally {
      client.release();
    }
    await pool.end();
  }
});
