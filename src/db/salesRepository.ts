import type { NewSale, Sale, ServiceType } from '../domain/types';
import type { SqlDb } from './sqlDb';

export interface SalesRepository {
  addSale(s: NewSale): Promise<Sale>;
  /** [start, end), por createdAt ascendente */
  listSalesBetween(start: number, end: number): Promise<Sale[]>;
  /** por createdAt descendente, depois id descendente */
  listRecent(limit: number): Promise<Sale[]>;
  deleteSale(id: number): Promise<void>;
  getFirstSaleAt(): Promise<number | null>;
}

interface Row {
  id: number;
  service: ServiceType;
  amount_cents: number;
  created_at: number;
}

const COLS = 'id, service, amount_cents, created_at';

const toSale = (r: Row): Sale => ({
  id: Number(r.id),
  service: r.service,
  amountCents: Number(r.amount_cents),
  createdAt: Number(r.created_at),
});

/** Não valida valores: a UI usa parseAmount e os CHECK do SQL são a última barreira. */
export function createSalesRepository(db: SqlDb): SalesRepository {
  return {
    async addSale(s) {
      const result = await db.runAsync(
        'INSERT INTO sales (service, amount_cents, created_at) VALUES (?, ?, ?)',
        [s.service, s.amountCents, s.createdAt],
      );
      return { id: result.lastInsertRowId, ...s };
    },
    async listSalesBetween(start, end) {
      const rows = await db.getAllAsync<Row>(
        `SELECT ${COLS} FROM sales WHERE created_at >= ? AND created_at < ? ORDER BY created_at ASC, id ASC`,
        [start, end],
      );
      return rows.map(toSale);
    },
    async listRecent(limit) {
      const rows = await db.getAllAsync<Row>(
        `SELECT ${COLS} FROM sales ORDER BY created_at DESC, id DESC LIMIT ?`,
        [limit],
      );
      return rows.map(toSale);
    },
    async deleteSale(id) {
      await db.runAsync('DELETE FROM sales WHERE id = ?', [id]);
    },
    async getFirstSaleAt() {
      const rows = await db.getAllAsync<{ first: number | null }>(
        'SELECT MIN(created_at) AS first FROM sales',
        [],
      );
      return rows[0]?.first == null ? null : Number(rows[0].first);
    },
  };
}
