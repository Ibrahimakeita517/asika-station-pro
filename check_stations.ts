import { db } from "./db";
import { stations } from "./db/schema";

async function check() {
  const allStations = await db.select().from(stations);
  console.log(JSON.stringify(allStations, null, 2));
}

check().catch(console.error);
