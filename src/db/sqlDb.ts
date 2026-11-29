export type SqlParam = string | number | null;

/** Subconjunto compatível com SQLiteDatabase do expo-sqlite; nos testes é implementado com sql.js. */
export interface SqlDb {
  execAsync(sql: string): Promise<void>;
  runAsync(sql: string, params: SqlParam[]): Promise<{ lastInsertRowId: number; changes: number }>;
  getAllAsync<T>(sql: string, params: SqlParam[]): Promise<T[]>;
}
