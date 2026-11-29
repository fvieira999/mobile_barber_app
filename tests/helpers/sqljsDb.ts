import initSqlJs, { type Database } from 'sql.js';

import type { SqlDb, SqlParam } from '../../src/db/sqlDb';

export async function createTestDb(): Promise<SqlDb & { raw: Database }> {
  const SQL = await initSqlJs();
  const raw = new SQL.Database();
  return {
    raw,
    async execAsync(sql) {
      raw.exec(sql);
    },
    async runAsync(sql, params: SqlParam[]) {
      raw.run(sql, params);
      const changes = raw.getRowsModified();
      const id = raw.exec('SELECT last_insert_rowid()')[0].values[0][0];
      return { lastInsertRowId: Number(id), changes };
    },
    async getAllAsync<T>(sql: string, params: SqlParam[]) {
      const stmt = raw.prepare(sql);
      stmt.bind(params);
      const rows: T[] = [];
      while (stmt.step()) rows.push(stmt.getAsObject() as T);
      stmt.free();
      return rows;
    },
  };
}
