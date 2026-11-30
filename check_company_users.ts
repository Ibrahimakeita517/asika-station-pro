import { db } from "./db";
import { users } from "./db/schema";
import { eq } from "drizzle-orm";

async function main() {
  const companyId = "e00df1ae-7308-437e-a083-ab49d86ac3bf";
  const allUsers = await db.select().from(users).where(eq(users.companyId, companyId));
  console.log(JSON.stringify(allUsers, null, 2));
}

main();
