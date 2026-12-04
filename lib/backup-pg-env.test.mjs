import test from "node:test";
import assert from "node:assert/strict";
import { getPgEnvironment } from "./backup-pg-env.mjs";

test("native PostgreSQL tools receive only the selected connection and required OS environment", () => {
  const environment = getPgEnvironment(
    "postgresql://backup%40role:p%40ss%3Aword@ep-backup.us-east-2.aws.neon.tech/app?sslmode=require",
  );

  assert.equal(environment.PGUSER, "backup@role");
  assert.equal(environment.PGPASSWORD, "p@ss:word");
  assert.equal(environment.PGHOST, "ep-backup.us-east-2.aws.neon.tech");
  assert.equal(environment.PGSSLMODE, "require");
  assert.equal("DATABASE_URL" in environment, false);
  assert.equal("NEON_AUTH_COOKIE_SECRET" in environment, false);
});

test("native PostgreSQL tools reject connections that do not require TLS", () => {
  assert.throws(
    () => getPgEnvironment(
      "postgresql://user:password@ep-backup.us-east-2.aws.neon.tech/app?sslmode=disable",
    ),
    /must require TLS/,
  );
});
