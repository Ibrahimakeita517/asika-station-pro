import * as dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

dotenv.config({ path: ".env.local" });

async function createAdmin() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) return;
  const sql = neon(dbUrl);
  try {
    // 1. Récupérer l'ID de la première entreprise pour le lier
    const companies = await sql`SELECT id FROM companies LIMIT 1`;
    if (companies.length === 0) {
        console.error("Aucune entreprise trouvée. Exécutez le seed d'abord.");
        return;
    }
    const companyId = companies[0].id;

    // 2. Créer l'utilisateur admin
    await sql`
      INSERT INTO users (id, name, email, role, company_id, status)
      VALUES (
        'user_admin_manual',
        'Administrateur Station',
        'admin@station.ml',
        'ADMIN',
        ${companyId},
        'ACTIVE'
      )
      ON CONFLICT (email) DO UPDATE SET role = 'ADMIN'
    `;
    console.log("Utilisateur admin@station.ml créé ou mis à jour avec le rôle ADMIN.");
  } catch (error) {
    console.error("Erreur lors de la création de l'admin :", error);
  }
}

createAdmin();
