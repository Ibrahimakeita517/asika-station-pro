import { readFile } from "node:fs/promises";
import path from "node:path";
import postgres from "postgres";
import dotenv from "dotenv";
import { assertBackupTargetIsSeparate } from "../lib/backup-safety.mjs";

dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

async function main() {
  if (process.env.BACKUP_SCHEMA_INIT_APPROVED !== "true") {
    throw new Error(
      "Initialization is disabled. Set BACKUP_SCHEMA_INIT_APPROVED=true after verifying the destination project.",
    );
  }

  assertBackupTargetIsSeparate(process.env);
  const database = postgres(process.env.BACKUP_DATABASE_URL, {
    max: 1,
    ssl: "require",
    connect_timeout: 15,
  });

  try {
    const schema = await readFile(
      path.resolve(process.cwd(), "db", "backup-schema.sql"),
      "utf8",
    );
    const statements = schema
      .split(/;\s*(?:\r?\n|$)/)
      .map((statement) => statement.trim())
      .filter(Boolean);

    await database.begin(async (transaction) => {
      for (const statement of statements) {
        await transaction.unsafe(statement);
      }
    });

    console.log("Backup schema initialized on the separate backup project.");
  } finally {
    await database.end({ timeout: 5 });
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
