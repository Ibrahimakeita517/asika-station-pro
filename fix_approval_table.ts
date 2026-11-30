import * as dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

dotenv.config({ path: ".env.local" });

async function fixTable() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) {
    console.error("DATABASE_URL non trouvée");
    return;
  }
  const sql = neon(dbUrl);
  try {
    console.log("Ajout de la colonne related_object_id à la table approval_requests...");
    await sql`
      ALTER TABLE approval_requests
      ADD COLUMN IF NOT EXISTS related_object_id uuid;
    `;
    console.log("Colonne ajoutée avec succès !");
  } catch (error) {
    console.error("Erreur lors de la modification de la table :", error);
  }
}

fixTable();
