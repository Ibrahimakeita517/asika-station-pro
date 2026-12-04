import * as dotenv from "dotenv";
import { randomUUID } from "node:crypto";
import { neon } from "@neondatabase/serverless";
import { hashPassword } from "./lib/password";

dotenv.config({ path: ".env.local" });

async function createAdmin() {
  const dbUrl = process.env.BOOTSTRAP_ADMIN_DATABASE_URL;
  const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
  const name = process.env.BOOTSTRAP_ADMIN_NAME?.trim();
  const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
  const confirmedHost = process.env.BOOTSTRAP_ADMIN_CONFIRM_HOST;

  if (process.env.NODE_ENV === "production") {
    throw new Error("Le script bootstrap ne peut pas être exécuté avec NODE_ENV=production.");
  }
  if (
    !dbUrl ||
    !email ||
    !name ||
    !password ||
    process.env.BOOTSTRAP_ADMIN_CONFIRM !== "CREATE_NEW_ADMIN" ||
    !confirmedHost
  ) {
    throw new Error(
      "Renseignez BOOTSTRAP_ADMIN_DATABASE_URL, EMAIL, NAME, PASSWORD, CONFIRM_HOST et CONFIRM=CREATE_NEW_ADMIN.",
    );
  }
  if (dbUrl === process.env.DATABASE_URL) {
    throw new Error("Le bootstrap refuse d'utiliser le DATABASE_URL standard.");
  }
  const bootstrapUrl = new URL(dbUrl);
  if (bootstrapUrl.host !== confirmedHost) {
    throw new Error("L'hôte de la base ne correspond pas à BOOTSTRAP_ADMIN_CONFIRM_HOST.");
  }
  const standardUrl = process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL) : null;
  if (
    standardUrl &&
    bootstrapUrl.hostname.replace("-pooler", "") === standardUrl.hostname.replace("-pooler", "") &&
    bootstrapUrl.pathname === standardUrl.pathname
  ) {
    throw new Error("Le bootstrap refuse la base configurée comme DATABASE_URL, même avec un autre hôte de pool.");
  }

  const sql = neon(dbUrl);
  try {
    const [existingUser] = await sql`
      SELECT id FROM users WHERE lower(email) = ${email} LIMIT 1
    `;
    if (existingUser) {
      throw new Error("Ce compte existe déjà; le bootstrap refuse de modifier ou promouvoir un compte existant.");
    }

    await sql`
      INSERT INTO users (id, name, email, password, role, company_id, status)
      VALUES (
        ${randomUUID()},
        ${name},
        ${email},
        ${hashPassword(password)},
        'ADMIN',
        NULL,
        'ACTIVE'
      )
    `;
    console.log(`Administrateur créé: ${email}`);
  } catch (error) {
    console.error("Erreur lors de la création de l'administrateur:", error);
    process.exitCode = 1;
  }
}

createAdmin().catch((error) => {
  console.error("Bootstrap administrateur refusé:", error);
  process.exitCode = 1;
});
