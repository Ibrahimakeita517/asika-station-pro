import { db } from "./index";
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

async function seed() {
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
    try {
      await db.delete(table);
      console.log(`✅ Table ${name} nettoyée.`);
    } catch (e) {
      console.log(`⚠️ Erreur sur ${name} : ${e instanceof Error ? e.message : 'FK Violation'}`);
    }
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
}

seed().catch((err) => {
  console.error("❌ Échec critique du seed :", err);
  process.exit(1);
});
