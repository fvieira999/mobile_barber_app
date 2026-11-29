import type { SqlDb } from './sqlDb';

export const SCHEMA_VERSION = 1;

const V1 = `
  CREATE TABLE IF NOT EXISTS sales (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    service TEXT NOT NULL CHECK (service IN ('hair','beard','hair_beard')),
    amount_cents INTEGER NOT NULL CHECK (amount_cents > 0 AND amount_cents <= 100000),
    created_at INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at);
  PRAGMA user_version = 1;`;

export async function getVersion(db: SqlDb): Promise<number> {
  const rows = await db.getAllAsync<{ user_version: number }>('PRAGMA user_version', []);
  return rows[0]?.user_version ?? 0;
}

/** Nunca apaga dados: uma versão desconhecida é um erro. */
export async function migrate(db: SqlDb): Promise<void> {
  const version = await getVersion(db);
  if (version > SCHEMA_VERSION) throw new Error(`Unsupported database version ${version}`);
  if (version === 0) await db.execAsync(`BEGIN; ${V1} COMMIT;`);
}
