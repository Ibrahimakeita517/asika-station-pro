import { db } from "./db";
import { subscriptionPlans } from "./db/schema";

async function main() {
  const plans = await db.select().from(subscriptionPlans);
  console.log("Plans in DB:", JSON.stringify(plans, null, 2));
}

main();
