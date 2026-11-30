import * as dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

dotenv.config({ path: ".env.local" });

async function checkAdmin() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) return;
  const sql = neon(dbUrl);
  try {
    const result = await sql`
      SELECT * FROM users WHERE email = 'admin@station.ml'
    `;
    console.log("Utilisateur admin@station.ml :");
    console.table(result);
  } catch (error) {
    console.error("Erreur :", error);
  }
}

checkAdmin();
