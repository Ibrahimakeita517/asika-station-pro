import { Pool } from '@neondatabase/serverless';

const databaseUrl = "postgresql://neondb_owner:npg_gWPk8TmjpMF0@ep-snowy-term-zanugcqv-pooler.c-2.eu-west-2.aws.neon.tech/neondb?channel_binding=require&sslmode=require";

async function main() {
  const pool = new Pool({ connectionString: databaseUrl });
  try {
    const res = await pool.query(`
      SELECT table_name, column_name, data_type
      FROM information_schema.columns
      WHERE table_name IN ('users', 'companies')
      ORDER BY table_name, ordinal_position;
    `);
    console.log(JSON.stringify(res.rows, null, 2));
  } catch (err) {
    console.error(err);
  } finally {
    await pool.end();
  }
}

main();
