import * as dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

dotenv.config({ path: ".env.local" });

async function fixUser() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) return;
  const sql = neon(dbUrl);
  try {
    // Vérifier si l'utilisateur existe
    const existing = await sql`SELECT id FROM users WHERE id = 'user_test_gerant'`;

    if (existing.length === 0) {
      console.log("Utilisateur 'user_test_gerant' manquant. Création...");

      // On récupère une station existante pour l'assigner
      const stations = await sql`SELECT id FROM stations LIMIT 1`;
      const stationId = stations[0]?.id;

      // On récupère une entreprise existante
      const companies = await sql`SELECT id FROM companies LIMIT 1`;
      const companyId = companies[0]?.id;

      await sql`
        INSERT INTO users (id, name, email, role, status, station_id, company_id)
        VALUES ('user_test_gerant', 'Modibo Gérant', 'gerant@test.com', 'GERANT', 'ACTIVE', ${stationId}, ${companyId})
      `;
      console.log("Utilisateur créé avec succès !");
    } else {
      console.log("L'utilisateur existe déjà.");
    }
  } catch (error) {
    console.error("Erreur :", error);
  }
}

fixUser();
