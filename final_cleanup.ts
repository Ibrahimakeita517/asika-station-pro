import { db } from "./db";
import { companies, stations, users } from "./db/schema";
import { eq, ne } from "drizzle-orm";

async function main() {
  const mainCompanyId = "e00df1ae-7308-437e-a083-ab49d86ac3bf";

  console.log("Cleaning up duplicates...");

  // First, move or delete users from other companies to avoid FK violations
  // In this test case, we'll just delete them since they are likely orphans from previous seeds
  await db.delete(users).where(ne(users.companyId, mainCompanyId));

  // Now delete the companies
  const deleted = await db.delete(companies)
    .where(ne(companies.id, mainCompanyId))
    .returning();

  console.log("Cleanup finished. Deleted", deleted.length, "duplicate companies.");
}

main();
