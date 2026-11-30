import * as dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

dotenv.config({ path: ".env.local" });

async function checkFuelPrices() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) return;
  const sql = neon(dbUrl);
  try {
    console.log("--- Colonnes de fuel_prices ---");
    const columns = await sql`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'fuel_prices'
    `;
    console.table(columns);

    console.log("\n--- Valeurs autorisées pour fuel_type ---");
    const enums = await sql`
      SELECT e.enumlabel
      FROM pg_type t
      JOIN pg_enum e ON t.oid = e.enumtypid
      JOIN pg_catalog.pg_namespace n ON n.oid = t.typnamespace
      WHERE t.typname = 'fuel_type'
    `;
    console.table(enums);
  } catch (error) {
    console.error("Erreur :", error);
  }
}

checkFuelPrices();
