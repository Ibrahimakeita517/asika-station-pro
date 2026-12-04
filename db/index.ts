import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import * as schema from './schema';

// Configuration pour supporter les transactions via WebSockets
// Neon supporte nativement les WebSockets dans les environnements Edge/Serverless
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL must be configured.");
}

const pool = new Pool({ connectionString: databaseUrl });
export const db = drizzle(pool, { schema });
