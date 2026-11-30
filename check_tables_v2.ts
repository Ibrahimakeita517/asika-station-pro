import * as dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

dotenv.config({ path: ".env.local" });

async function checkTables() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) return;
  const sql = neon(dbUrl);
  try {
    const result = await sql`
      SELECT column_name, data_type
      FROM information_schema.columns
      WHERE table_name = 'approval_requests'
    `;
    console.log("Colonnes de approval_requests :");
    console.table(result);
  } catch (error) {
    console.error("Erreur :", error);
  }
}

checkTables();
