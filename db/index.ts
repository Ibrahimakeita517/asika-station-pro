import { Pool, neonConfig } from '@neondatabase/serverless';
import { drizzle } from 'drizzle-orm/neon-serverless';
import * as schema from './schema';

// Configuration pour supporter les transactions via WebSockets
// Neon supporte nativement les WebSockets dans les environnements Edge/Serverless
const databaseUrl = process.env.DATABASE_URL || "postgresql://neondb_owner:npg_gWPk8TmjpMF0@ep-snowy-term-zanugcqv-pooler.c-2.eu-west-2.aws.neon.tech/neondb?channel_binding=require&sslmode=require";

const pool = new Pool({ connectionString: databaseUrl });
export const db = drizzle(pool, { schema });
