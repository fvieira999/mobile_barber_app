import * as SQLite from 'expo-sqlite';

import { migrate } from './migrate';
import { createSalesRepository, type SalesRepository } from './salesRepository';

export async function openSalesRepository(): Promise<SalesRepository> {
  const db = await SQLite.openDatabaseAsync('barber.db');
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await migrate(db);
  return createSalesRepository(db);
}
