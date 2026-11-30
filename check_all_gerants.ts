import { db } from "./db";
import { users } from "./db/schema";
import { eq, and, isNull } from "drizzle-orm";

async function main() {
  const gerants = await db.select().from(users).where(eq(users.role, "GERANT"));
  console.log("All Gerants:", JSON.stringify(gerants, null, 2));
}

main();
