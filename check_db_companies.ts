import { db } from "./db";
import { companies } from "./db/schema";

async function main() {
  const allCompanies = await db.select().from(companies);
  console.log("Companies in DB:", JSON.stringify(allCompanies, null, 2));
  console.log("Total count:", allCompanies.length);
}

main();
