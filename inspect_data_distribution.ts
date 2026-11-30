import { db } from "./db";
import { companies, stations, users } from "./db/schema";
import { eq, count } from "drizzle-orm";

async function main() {
  const allCompanies = await db.select().from(companies);

  const report = await Promise.all(allCompanies.map(async (c) => {
    const [sCount] = await db.select({ value: count() }).from(stations).where(eq(stations.companyId, c.id));
    const [uCount] = await db.select({ value: count() }).from(users).where(eq(users.companyId, c.id));
    return {
      id: c.id,
      name: c.name,
      stations: sCount.value,
      users: uCount.value
    };
  }));

  console.log(JSON.stringify(report, null, 2));
}

main();
