import { db } from "./db";
import { companies, stations, users } from "./db/schema";
import { eq, ne, and } from "drizzle-orm";

async function main() {
  const keepId = "e00df1ae-7308-437e-a083-ab49d86ac3bf";

  console.log("Cleaning up duplicate companies, keeping only:", keepId);

  // En SaaS réel, on ne supprimerait pas comme ça s'il y avait des données liées.
  // Ici on nettoie les doublons de tests.
  const deleted = await db.delete(companies)
    .where(ne(companies.id, keepId))
    .returning();

  console.log("Deleted companies:", deleted.length);
}

main();
