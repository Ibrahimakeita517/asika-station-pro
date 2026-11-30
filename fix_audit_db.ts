import * as dotenv from "dotenv";
import { neon } from "@neondatabase/serverless";

dotenv.config({ path: ".env.local" });

async function fixAudit() {
  const sql = neon(process.env.DATABASE_URL!);
  console.log("🛠 Création des tables du module CONTROLEUR...");

  try {
    // Énumérations (si non existantes)
    try {
        await sql`CREATE TYPE "anomaly_status" AS ENUM ('NEW', 'IN_ANALYSIS', 'EXPLANATION_REQUESTED', 'WAITING_RESPONSE', 'RESOLVED', 'ESCALATED', 'DISMISSED')`;
        await sql`CREATE TYPE "severity" AS ENUM ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')`;
    } catch(e) {}

    console.log("Creating anomalies...");
    await sql`CREATE TABLE IF NOT EXISTS "anomalies" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "company_id" uuid NOT NULL REFERENCES "companies"("id"),
        "station_id" uuid NOT NULL REFERENCES "stations"("id"),
        "category" text NOT NULL,
        "type" text NOT NULL,
        "severity" "severity" DEFAULT 'MEDIUM' NOT NULL,
        "status" "anomaly_status" DEFAULT 'NEW' NOT NULL,
        "description" text NOT NULL,
        "related_object_id" uuid,
        "related_user_id" text REFERENCES "users"("id"),
        "detected_by_id" text NOT NULL REFERENCES "users"("id"),
        "detected_at" timestamp DEFAULT now() NOT NULL,
        "resolved_at" timestamp,
        "resolution_note" text
    )`;

    console.log("Creating explanation_requests...");
    await sql`CREATE TABLE IF NOT EXISTS "explanation_requests" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "anomaly_id" uuid NOT NULL REFERENCES "anomalies"("id"),
        "from_user_id" text NOT NULL REFERENCES "users"("id"),
        "to_user_id" text NOT NULL REFERENCES "users"("id"),
        "question" text NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "deadline" timestamp
    )`;

    console.log("Creating explanation_responses...");
    await sql`CREATE TABLE IF NOT EXISTS "explanation_responses" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "request_id" uuid NOT NULL REFERENCES "explanation_requests"("id"),
        "user_id" text NOT NULL REFERENCES "users"("id"),
        "response" text NOT NULL,
        "attachment_url" text,
        "created_at" timestamp DEFAULT now() NOT NULL
    )`;

    console.log("Creating audit_missions...");
    await sql`CREATE TABLE IF NOT EXISTS "audit_missions" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "station_id" uuid NOT NULL REFERENCES "stations"("id"),
        "controller_id" text NOT NULL REFERENCES "users"("id"),
        "type" text NOT NULL,
        "scheduled_at" timestamp DEFAULT now() NOT NULL,
        "completed_at" timestamp,
        "status" text DEFAULT 'PLANNED' NOT NULL,
        "notes" text
    )`;

    console.log("Creating audit_reports...");
    await sql`CREATE TABLE IF NOT EXISTS "audit_reports" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "company_id" uuid NOT NULL REFERENCES "companies"("id"),
        "station_id" uuid NOT NULL REFERENCES "stations"("id"),
        "controller_id" text NOT NULL REFERENCES "users"("id"),
        "title" text NOT NULL,
        "period_start" timestamp NOT NULL,
        "period_end" timestamp NOT NULL,
        "summary" text,
        "content" text,
        "pdf_url" text,
        "created_at" timestamp DEFAULT now() NOT NULL
    )`;

    console.log("✅ Tables d'audit créées avec succès.");
  } catch (e) {
    console.error(`❌ Erreur:`, e);
  }
}

fixAudit();
