const { Pool } = require('pg');
const fs = require('node:fs/promises');
const path = require('node:path');

/** Apply schema changes atomically, on fresh and existing installations alike. */
async function migrate() {
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    connectionTimeoutMillis: 5000,
  });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(174320)');
    await client.query(await fs.readFile(path.join(__dirname, '../infra/init.sql'), 'utf8'));
    await client.query(
      'CREATE TABLE IF NOT EXISTS schema_migrations (name TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())',
    );
    for (const name of (await fs.readdir(path.join(__dirname, '../migrations')))
      .filter((f) => f.endsWith('.sql'))
      .sort()) {
      const applied = await client.query('SELECT name FROM schema_migrations WHERE name = $1', [
        name,
      ]);
      if (applied.rowCount) continue;
      await client.query(await fs.readFile(path.join(__dirname, '../migrations', name), 'utf8'));
      await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
      console.log(`Applied ${name}`);
    }
    await client.query('COMMIT');
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
}
migrate().catch((error) => {
  console.error('Migration failed; no changes committed:', error.message);
  process.exitCode = 1;
});
