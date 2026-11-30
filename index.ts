import * as dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as schema from "./db/schema";

// Charger les variables d'environnement depuis .env.local
dotenv.config({ path: ".env.local" });

/**
 * Ce fichier est un script de test indépendant pour vérifier la connexion
 * à Neon Postgres et Neon Auth en dehors de l'application Next.js.
 */
async function runDiagnostic() {
  const dbUrl = process.env.DATABASE_URL;
  const authUrl = process.env.NEON_AUTH_BASE_URL;

  console.log("🔍 Diagnostic STATION PRO...");

  if (!dbUrl) {
    console.error("❌ DATABASE_URL non trouvée dans .env.local");
    return;
  }

  const sql = neon(dbUrl);
  const db = drizzle(sql, { schema });

  try {
    // Test de connexion simple
    const result = await sql`SELECT NOW() as current_time`;
    console.log("✅ Connexion Postgres réussie !");
    console.log("🕒 Heure du serveur DB :", result[0].current_time);

    // Vérification des tables
    const allUsers = await db.query.users.findMany();
    const allStations = await db.query.stations.findMany();
    const allCompanies = await db.query.companies.findMany();

    console.log("🏢 Compagnies:", allCompanies.length);
    console.log("📍 Stations:", allStations.length);
    console.log("👥 Utilisateurs:", allUsers.length);

    console.table(allUsers.map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      role: u.role,
      companyId: u.companyId,
      stationId: u.stationId
    })));

    if (allCompanies.length > 0 && allStations.length > 0) {
        const companyId = allCompanies[0].id;
        const stationId = allStations[0].id;

        console.log("🚀 Création/Mise à jour des 3 comptes types...");

        // 1. Pompiste
        await db.insert(schema.users).values({
            id: "user_test_pompiste",
            name: "Jean Pompiste",
            email: "pompiste@station.ml",
            role: "POMPISTE",
            companyId,
            stationId,
            status: "ACTIVE"
        }).onConflictDoUpdate({
            target: schema.users.id,
            set: { role: "POMPISTE" }
        });

        // 2. Gérant
        await db.insert(schema.users).values({
            id: "user_test_gerant",
            name: "Modibo Gérant",
            email: "gerant@station.ml",
            role: "GERANT",
            companyId,
            stationId,
            status: "ACTIVE"
        }).onConflictDoUpdate({
            target: schema.users.id,
            set: { role: "GERANT" }
        });

        // 3. Contrôleur
        await db.insert(schema.users).values({
            id: "user_test_controleur",
            name: "Ali Contrôleur",
            email: "controleur@station.ml",
            role: "CONTROLEUR",
            companyId,
            stationId: null,
            status: "ACTIVE"
        }).onConflictDoUpdate({
            target: schema.users.id,
            set: { role: "CONTROLEUR" }
        });

        // 4. PDG
        await db.insert(schema.users).values({
            id: "user_test_pdg",
            name: "Diarra PDG",
            email: "pdg@station.ml",
            role: "PDG",
            companyId,
            stationId: null,
            status: "ACTIVE"
        }).onConflictDoUpdate({
            target: schema.users.id,
            set: { role: "PDG" }
        });

        // Initialiser les paramètres de l'entreprise si nécessaire
        await db.insert(schema.companySettings).values({
            companyId,
            expenseApprovalThreshold: "500000",
            currency: "FCFA"
        }).onConflictDoNothing();

        console.log("✅ Comptes configurés avec succès ! Incluant le rôle PDG.");
    } else {
        console.error("❌ Impossible de créer les comptes : aucune compagnie ou station trouvée.");
    }

    if (authUrl) {
      console.log("✅ Neon Auth est configuré :", authUrl);
    } else {
      console.log("⚠️ Neon Auth n'est pas encore configuré.");
    }

  } catch (error) {
    console.error("❌ Erreur de diagnostic :", error);
  }
}

runDiagnostic();
