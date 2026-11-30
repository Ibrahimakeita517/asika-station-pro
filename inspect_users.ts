import * as dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

dotenv.config({ path: ".env.local" });

async function inspectUsers() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) return;
  const sql = neon(dbUrl);
  try {
    const result = await sql`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'users'
    `;
    console.log("Colonnes de la table 'users' :");
    console.table(result);
  } catch (error) {
    console.error("Erreur :", error);
  }
}

inspectUsers();
