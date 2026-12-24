import { Pool } from 'pg';

const globalForDb = globalThis as unknown as { vocabularyPool?: Pool };
const pool =
  globalForDb.vocabularyPool ??
  new Pool({
    connectionString:
      process.env.DATABASE_URL || 'postgresql://woord:woord_local@localhost:5432/woord',
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
    statement_timeout: 15000,
  });
if (!globalForDb.vocabularyPool) {
  pool.on('error', (error) => console.error('Idle database connection failed:', error.message));
  globalForDb.vocabularyPool = pool;
}
export default pool;
