import { Pool } from '@neondatabase/serverless';

const databaseUrl = "postgresql://neondb_owner:npg_gWPk8TmjpMF0@ep-snowy-term-zanugcqv-pooler.c-2.eu-west-2.aws.neon.tech/neondb?channel_binding=require&sslmode=require";

async function main() {
  const pool = new Pool({ connectionString: databaseUrl });
  const sql = `
    select "users"."id", "users"."company_id", "users"."station_id", "users"."name", "users"."email", "users"."phone", "users"."password", "users"."photo_url", "users"."role", "users"."status", "users"."session_version", "users"."assigned_pump_id", "users"."created_at", "users_company"."data" as "company"
    from "users" "users"
    left join lateral (
      select json_build_array(
        "users_company"."id", "users_company"."name", "users_company"."email", "users_company"."phone", "users_company"."address", "users_company"."nif", "users_company"."status", "users_company"."logo_url", "users_company"."created_at"
      ) as "data"
      from (
        select * from "companies" "users_company"
        where "users_company"."id" = "users"."company_id"
        limit 1
      ) "users_company"
    ) "users_company" on true
    where "users"."email" = $1
    limit 1
  `;
  const params = ['ibrahimakeita24@icloud.com'];

  try {
    console.log("Running query...");
    const res = await pool.query(sql, params);
    console.log("Query result rows:", res.rows.length);
    if (res.rows.length > 0) {
      console.log("User data:", JSON.stringify(res.rows[0], null, 2));
    }
  } catch (err: any) {
    console.error("Database Error:", err.message);
    console.error("Full Error:", err);
  } finally {
    await pool.end();
  }
}

main();
