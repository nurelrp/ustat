// Applies SQL files to the Supabase database: node --env-file=.env.local scripts/migrate.mjs supabase/migrations/001_platform.sql
// Uses POSTGRES_URL_NON_POOLING (direct connection, needed for DDL). The URL is never printed.
import { readFileSync } from 'node:fs';
import pg from 'pg';

const url = process.env.POSTGRES_URL_NON_POOLING;
if (!url) throw new Error('POSTGRES_URL_NON_POOLING is not set (run with --env-file=.env.local)');
const conn = new URL(url);
conn.searchParams.delete('sslmode');   // Supabase uses its own CA; pg would otherwise insist on verifying it
const client = new pg.Client({ connectionString: conn.toString(), ssl: { rejectUnauthorized: false } });

await client.connect();
try {
  for (const file of process.argv.slice(2)) {
    await client.query(readFileSync(file, 'utf8'));
    console.log('applied', file);
  }
} finally {
  await client.end();
}
