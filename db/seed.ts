import * as dotenv from "dotenv";
import { Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import * as schema from "./schema";
import {
  companies,
  stations,
  pumps,
  nozzles,
  users,
  fuelPrices,
  tanks,
  meterReadings,
  handovers,
  shifts,
  cashReceipts,
  deliveries,
  expenses,
  suppliers,
  anomalies,
  auditMissions,
  auditReports,
  explanationRequests,
  explanationResponses
} from "./schema";

dotenv.config({ path: ".env.local" });

const seedDatabaseUrl = process.env.SEED_DATABASE_URL;
const seedUrl = seedDatabaseUrl ? new URL(seedDatabaseUrl) : null;
const standardUrl = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : null;
if (
  process.env.NODE_ENV === "production" ||
  process.env.ALLOW_DEMO_SEED !== "true" ||
  !seedDatabaseUrl ||
  !seedUrl ||
  !process.env.DEMO_SEED_CONFIRM_HOST ||
  seedUrl.host !== process.env.DEMO_SEED_CONFIRM_HOST ||
  seedDatabaseUrl === process.env.DATABASE_URL ||
  (seedUrl &&
    standardUrl &&
    seedUrl.hostname.replace("-pooler", "") === standardUrl.hostname.replace("-pooler", "") &&
    seedUrl.pathname === standardUrl.pathname)
) {
  throw new Error(
    "Seed refusé: configurez une base de test dédiée dans SEED_DATABASE_URL, confirmez son hôte et définissez ALLOW_DEMO_SEED=true hors production.",
  );
}

const pool = new Pool({ connectionString: seedDatabaseUrl });
const seedDb = drizzle(pool, { schema });

async function seed() {
  await seedDb.transaction(async (tx) => {
  const db = tx;
  console.log("🌱 Nettoyage de la base de données (Ordre respecté)...");

  // L'ordre est crucial pour éviter les erreurs de clés étrangères (FK)
  const tables = [
    { name: 'explanationResponses', table: explanationResponses },
    { name: 'explanationRequests', table: explanationRequests },
    { name: 'anomalies', table: anomalies },
    { name: 'auditReports', table: auditReports },
    { name: 'auditMissions', table: auditMissions },
    { name: 'meterReadings', table: meterReadings },
    { name: 'nozzles', table: nozzles },
    { name: 'pumps', table: pumps },
    { name: 'handovers', table: handovers },
    { name: 'cashReceipts', table: cashReceipts },
    { name: 'deliveries', table: deliveries },
    { name: 'expenses', table: expenses },
    { name: 'tanks', table: tanks },
    { name: 'fuelPrices', table: fuelPrices },
    { name: 'shifts', table: shifts },
    { name: 'users', table: users },
    { name: 'stations', table: stations },
    { name: 'suppliers', table: suppliers },
    { name: 'companies', table: companies },
  ];

  for (const { name, table } of tables) {
    await db.delete(table);
    console.log(`✅ Table ${name} nettoyée.`);
  }

  console.log("🌱 Insertion des données de test...");

  // 1. Entreprise
  const [company] = await db.insert(companies).values({
    name: "Mali Petroleum",
    nif: "ML12345678",
  }).returning();

  // 2. Station
  const [station] = await db.insert(stations).values({
    companyId: company.id,
    name: "Station Bamako Centre",
    location: "Avenue du Mali, Bamako",
  }).returning();

  // 3. UTILISATEURS
  const testUsers = [
    {
      id: "user_test_pdg",
      companyId: company.id,
      name: "Ibrahim PDG",
      email: "pdg@station.ml",
      role: "PDG",
    },
    {
      id: "user_test_gerant",
      companyId: company.id,
      stationId: station.id,
      name: "Modibo Gérant",
      email: "gerant@station.ml",
      role: "GERANT",
    },
    {
      id: "user_test_pompiste",
      companyId: company.id,
      stationId: station.id,
      name: "Jean Pompiste",
      email: "pompiste@station.ml",
      role: "POMPISTE",
    },
    {
      id: "user_test_controleur",
      companyId: company.id,
      name: "Amadou Contrôleur",
      email: "controleur@station.ml",
      role: "CONTROLEUR",
    }
  ];

  for (const user of testUsers) {
    await db.insert(users).values(user);
    console.log(`👤 Utilisateur créé : ${user.email} (${user.role})`);
  }

  // 4. Carburant et Stocks
  await db.insert(fuelPrices).values([
    { stationId: station.id, fuelType: "ESSENCE", price: "775" },
    { stationId: station.id, fuelType: "GASOIL", price: "650" },
  ]);

  await db.insert(tanks).values([
    {
      stationId: station.id,
      fuelType: "ESSENCE",
      name: "Cuve E1",
      capacity: "20000",
      currentStock: "15000",
      alertThreshold: "2000"
    },
    {
      stationId: station.id,
      fuelType: "GASOIL",
      name: "Cuve G1",
      capacity: "30000",
      currentStock: "12000",
      alertThreshold: "3000"
    },
  ]);

  // 5. AJOUT DES POMPES ET PISTOLETS (Crucial pour le Pompiste)
  const [pump1] = await db.insert(pumps).values({
    stationId: station.id,
    name: "POMPE A (Piste 1)",
    status: "ACTIVE"
  }).returning();

  const [pump2] = await db.insert(pumps).values({
    stationId: station.id,
    name: "POMPE B (Piste 2)",
    status: "ACTIVE"
  }).returning();

  await db.insert(nozzles).values([
    { pumpId: pump1.id, fuelType: "ESSENCE", lastIndex: "45200.50" },
    { pumpId: pump1.id, fuelType: "GASOIL", lastIndex: "12800.75" },
    { pumpId: pump2.id, fuelType: "ESSENCE", lastIndex: "33150.00" },
    { pumpId: pump2.id, fuelType: "GASOIL", lastIndex: "9400.20" },
  ]);

  console.log("🚀 Base de données prête avec Pompes et Pistolets !");
  });
}

seed().then(() => pool.end()).catch(async (err) => {
  console.error("❌ Échec critique du seed :", err);
  await pool.end();
  process.exitCode = 1;
});
