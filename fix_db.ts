import * as dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

dotenv.config({ path: ".env.local" });

async function fix() {
  const sql = neon(process.env.DATABASE_URL!);
  console.log("🛠 Création manuelle des tables manquantes...");

  try {
    console.log("Creating tanks...");
    await sql`CREATE TABLE IF NOT EXISTS "tanks" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "station_id" uuid NOT NULL,
        "fuel_type" text NOT NULL,
        "name" text NOT NULL,
        "capacity" numeric(20, 2) NOT NULL,
        "current_stock" numeric(20, 2) DEFAULT '0' NOT NULL,
        "alert_threshold" numeric(20, 2) DEFAULT '500' NOT NULL,
        "last_inventory_date" timestamp
      )`;

    console.log("Creating cash_receipts...");
    await sql`CREATE TABLE IF NOT EXISTS "cash_receipts" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "shift_id" uuid NOT NULL,
        "manager_id" text NOT NULL,
        "amount_expected" numeric(20, 2) NOT NULL,
        "amount_received" numeric(20, 2) NOT NULL,
        "gap" numeric(20, 2) DEFAULT '0' NOT NULL,
        "status" text NOT NULL,
        "notes" text,
        "received_at" timestamp DEFAULT now() NOT NULL
      )`;

    console.log("Creating suppliers...");
    await sql`CREATE TABLE IF NOT EXISTS "suppliers" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "company_id" uuid NOT NULL,
        "name" text NOT NULL,
        "phone" text,
        "email" text
      )`;

    console.log("Creating deliveries...");
    await sql`CREATE TABLE IF NOT EXISTS "deliveries" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "station_id" uuid NOT NULL,
        "supplier_id" uuid NOT NULL,
        "tank_id" uuid NOT NULL,
        "quantity_ordered" numeric(20, 2) NOT NULL,
        "quantity_received" numeric(20, 2) NOT NULL,
        "unit_price" numeric(12, 2) NOT NULL,
        "total_amount" numeric(20, 2) NOT NULL,
        "delivery_note_ref" text,
        "received_by_id" text NOT NULL,
        "received_at" timestamp DEFAULT now() NOT NULL
      )`;

    console.log("Creating expenses...");
    await sql`CREATE TABLE IF NOT EXISTS "expenses" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "station_id" uuid NOT NULL,
        "category" text NOT NULL,
        "description" text NOT NULL,
        "amount" numeric(20, 2) NOT NULL,
        "recorded_by_id" text NOT NULL,
        "date" timestamp DEFAULT now() NOT NULL,
        "receipt_url" text
      )`;

    console.log("✅ Toutes les tables ont été traitées.");
  } catch (e) {
    console.error(`❌ Erreur lors de l'exécution des requêtes:`, e);
  }
  console.log("🏁 Diagnostic et fix terminés.");
}

fix();
