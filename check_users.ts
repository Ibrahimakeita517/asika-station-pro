import { db } from "./db";
import { users } from "./db/schema";
import { eq } from "drizzle-orm";

async function main() {
  const stationId = "b3137a92-2af0-4b18-bb58-c372fff0160b";
  const allUsers = await db.select().from(users).where(eq(users.stationId, stationId));
  console.log(JSON.stringify(allUsers, null, 2));
}

main();
