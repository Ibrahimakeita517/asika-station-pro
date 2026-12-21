import { Pool } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import { pgTable, text, uuid, timestamp, integer } from "drizzle-orm/pg-core";
import { eq, or, relations } from "drizzle-orm";

const databaseUrl = "postgresql://neondb_owner:npg_gWPk8TmjpMF0@ep-snowy-term-zanugcqv-pooler.c-2.eu-west-2.aws.neon.tech/neondb?channel_binding=require&sslmode=require";

const companies = pgTable("companies", {
  id: uuid("id").primaryKey(),
  name: text("name").notNull(),
});

const users = pgTable("users", {
  id: text("id").primaryKey(),
  companyId: uuid("company_id").references(() => companies.id),
  email: text("email").notNull(),
  phone: text("phone"),
  password: text("password"),
  status: text("status").default("ACTIVE"),
  role: text("role"),
  sessionVersion: integer("session_version").default(0),
});

const userRelations = relations(users, ({ one }) => ({
  company: one(companies, { fields: [users.companyId], references: [companies.id] }),
}));

async function main() {
  const pool = new Pool({ connectionString: databaseUrl });
  const db = drizzle(pool, { schema: { users, companies, userRelations } });

  const identifier = "ibrahimakeita24@icloud.com";
  console.log("Querying for:", identifier);

  try {
    const user = await db.query.users.findFirst({
      where: eq(users.email, identifier.toLowerCase()),
      with: { company: true },
    });
    console.log("User found:", user);
  } catch (err: any) {
    console.error("Query failed:", err.message);
    if (err.query) console.error("SQL:", err.query);
    if (err.params) console.error("Params:", err.params);
  } finally {
    await pool.end();
  }
}

main();
