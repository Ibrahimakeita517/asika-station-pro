import { neon } from "@neondatabase/serverless";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

async function main() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) throw new Error("DATABASE_URL not found");
  const sql = neon(dbUrl);

  console.log("--- Simulation du flux métier ASIKA-PRO ---");

  try {
    // 1. Identification des acteurs et ressources
    const company = await sql`SELECT id, name FROM companies LIMIT 1`;
    const companyId = company[0].id;
    console.log(`Entreprise : ${company[0].name} (${companyId})`);

    const station = await sql`SELECT id, name FROM stations WHERE company_id = ${companyId} LIMIT 1`;
    const stationId = station[0].id;
    console.log(`Station : ${station[0].name} (${stationId})`);

    const pompistes = await sql`SELECT id, name FROM users WHERE role = 'POMPISTE' AND company_id = ${companyId} LIMIT 2`;
    if (pompistes.length < 2) throw new Error("Besoin de 2 pompistes pour la simulation");
    const pompisteA = pompistes[0];
    const pompisteB = pompistes[1];
    console.log(`Pompiste A : ${pompisteA.name}`);
    console.log(`Pompiste B : ${pompisteB.name}`);

    const gerants = await sql`SELECT id, name FROM users WHERE role = 'GERANT' AND company_id = ${companyId} LIMIT 1`;
    const gerant = gerants[0];
    console.log(`Gérant : ${gerant.name}`);

    const nozzle = await sql`
      SELECT n.id, n.fuel_type, n.last_index, p.id as pump_id
      FROM nozzles n
      JOIN pumps p ON n.pump_id = p.id
      WHERE p.station_id = ${stationId} LIMIT 1
    `;
    const nozzleId = nozzle[0].id;
    const startIndexA = nozzle[0].last_index;
    console.log(`Pistolet : ${nozzle[0].fuel_type} (Index actuel: ${startIndexA})`);

    // 2. Pompiste A démarre son shift
    console.log("\n[STEP 1] Pompiste A démarre son service");
    const [shiftA] = await sql`
      INSERT INTO shifts (pompiste_id, station_id, status, start_time)
      VALUES (${pompisteA.id}, ${stationId}, 'OPEN', NOW())
      RETURNING id
    `;
    await sql`
      INSERT INTO meter_readings (shift_id, nozzle_id, start_index, fuel_price)
      VALUES (${shiftA.id}, ${nozzleId}, ${startIndexA}, '750.00')
    `;

    // 3. Pompiste A vend du carburant (50 litres)
    console.log("[STEP 2] Pompiste A effectue des ventes (50L)");
    const endIndexA = (parseFloat(startIndexA) + 50).toString();
    const amountA = (50 * 750).toString();

    // 4. Pompiste A initie la passation
    console.log("[STEP 3] Pompiste A initie la passation");
    await sql`
      UPDATE meter_readings
      SET end_index = ${endIndexA}, liters_sold = '50', amount = ${amountA}, is_handover = true
      WHERE shift_id = ${shiftA.id} AND nozzle_id = ${nozzleId}
    `;
    await sql`
      UPDATE shifts
      SET status = 'HANDOVER_PENDING', total_amount_calculated = ${amountA}, end_time = NOW()
      WHERE id = ${shiftA.id}
    `;
    const [handover] = await sql`
      INSERT INTO handovers (outgoing_shift_id, status, notes)
      VALUES (${shiftA.id}, 'PENDING', 'Fin de journée')
      RETURNING id
    `;

    // 5. Pompiste B accepte la passation avec un ÉCART (5 litres d'écart observé)
    console.log("[STEP 4] Pompiste B accepte avec un ÉCART D'INDEX (Simulé)");
    const observedIndexByB = (parseFloat(endIndexA) + 5).toString(); // Erreur de 5L

    // Création de l'anomalie
    await sql`
      INSERT INTO anomalies (company_id, station_id, category, type, severity, status, description, detected_by_id, related_user_id, detected_at)
      VALUES (${companyId}, ${stationId}, 'PASSATION', 'ECART_INDEX', 'HIGH', 'NEW',
              'Écart d''index : Sortant (' || ${pompisteA.name} || ') = ' || ${endIndexA} || ', Entrant = ' || ${observedIndexByB},
              ${pompisteB.id}, ${pompisteA.id}, NOW())
    `;

    // Démarrage shift B (hérite de l'index de fin de A pour la continuité système)
    const [shiftB] = await sql`
      INSERT INTO shifts (pompiste_id, station_id, status, start_time)
      VALUES (${pompisteB.id}, ${stationId}, 'OPEN', NOW())
      RETURNING id
    `;
    await sql`
      INSERT INTO meter_readings (shift_id, nozzle_id, start_index, fuel_price)
      VALUES (${shiftB.id}, ${nozzleId}, ${endIndexA}, '750.00')
    `;
    await sql`
      UPDATE handovers SET incoming_shift_id = ${shiftB.id}, status = 'COMPLETED' WHERE id = ${handover.id}
    `;

    // 6. Gérant valide l'encaissement de Pompiste A (avec un ÉCART DE CAISSE de 2000 FCFA)
    console.log("[STEP 5] Gérant valide l'encaissement de A avec ÉCART DE CAISSE");
    const amountExpected = parseFloat(amountA);
    const amountReceived = amountExpected - 2000;
    const gap = -2000;

    const [receipt] = await sql`
      INSERT INTO cash_receipts (shift_id, manager_id, amount_expected, amount_received, gap, status, received_at)
      VALUES (${shiftA.id}, ${gerant.id}, ${amountExpected}, ${amountReceived}, ${gap}, 'HAS_GAP', NOW())
      RETURNING id
    `;

    // Fermeture définitive du shift A
    await sql`UPDATE shifts SET status = 'CLOSED' WHERE id = ${shiftA.id}`;

    // Création de la dette pompiste
    await sql`
      INSERT INTO pompiste_debts (pompiste_id, shift_id, receipt_id, amount, status, reason)
      VALUES (${pompisteA.id}, ${shiftA.id}, ${receipt.id}, '2000', 'UNPAID', 'Écart de caisse en fin de service')
    `;

    console.log("\n--- Résultats de la Simulation ---");
    const finalShiftA = await sql`SELECT status, total_amount_calculated FROM shifts WHERE id = ${shiftA.id}`;
    console.log(`Shift A Status : ${finalShiftA[0].status} (Attendu: CLOSED)`);
    console.log(`Shift A CA Théorique : ${finalShiftA[0].total_amount_calculated} FCFA`);

    const finalReceipt = await sql`SELECT amount_received, gap FROM cash_receipts WHERE id = ${receipt.id}`;
    console.log(`Encaissé : ${finalReceipt[0].amount_received} FCFA (Écart: ${finalReceipt[0].gap})`);

    const debt = await sql`SELECT amount FROM pompiste_debts WHERE shift_id = ${shiftA.id}`;
    console.log(`Dette enregistrée : ${debt[0]?.amount} FCFA`);

    const anomaly = await sql`SELECT type, severity FROM anomalies WHERE related_user_id = ${pompisteA.id} AND category = 'PASSATION'`;
    console.log(`Anomalie index : ${anomaly[0]?.type} (Sévérité: ${anomaly[0]?.severity})`);

    console.log("\n[SUCCESS] Flux complet simulé avec succès.");

  } catch (error) {
    console.error("\n[ERROR] Échec de la simulation :", error);
  }
}

main();
