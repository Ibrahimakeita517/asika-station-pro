import * as dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

dotenv.config({ path: ".env.local" });

async function listUsers() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) return;
  const sql = neon(dbUrl);
  try {
    const result = await sql`
      SELECT email, role FROM users
    `;
    console.log("Liste des utilisateurs :");
    console.table(result);
  } catch (error) {
    console.error("Erreur :", error);
  }
}

listUsers();
