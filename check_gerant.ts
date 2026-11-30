import * as dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

dotenv.config({ path: ".env.local" });

async function checkGerant() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) return;
  const sql = neon(dbUrl);
  try {
    const result = await sql`
      SELECT id, name, email, company_id, station_id, role
      FROM users
      WHERE email = 'gerant@station.ml'
    `;
    console.log("Détails du gérant :");
    console.table(result);
  } catch (error) {
    console.error("Erreur :", error);
  }
}

checkGerant();
