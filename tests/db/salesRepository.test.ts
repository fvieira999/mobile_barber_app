/** @jest-environment node */
import { getVersion, migrate } from '../../src/db/migrate';
import { createSalesRepository } from '../../src/db/salesRepository';
import type { NewSale } from '../../src/domain/types';
import { createTestDb } from '../helpers/sqljsDb';

const newSale = (createdAt: number, overrides: Partial<NewSale> = {}): NewSale => ({
  service: 'hair',
  amountCents: 1200,
  createdAt,
  ...overrides,
});

async function setup() {
  const db = await createTestDb();
  await migrate(db);
  return { db, repo: createSalesRepository(db) };
}

describe('migrate', () => {
  it('creates schema version 1 on a new database', async () => {
    const { db } = await setup();
    expect(await getVersion(db)).toBe(1);
    expect(
      await db.getAllAsync("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'sales'", []),
    ).toHaveLength(1);
  });

  it('keeps data when run again', async () => {
    const { db, repo } = await setup();
    await repo.addSale(newSale(1000));
    await migrate(db);
    expect(await repo.listRecent(10)).toHaveLength(1);
  });

  it('refuses a newer database without touching it', async () => {
    const db = await createTestDb();
    await db.execAsync('PRAGMA user_version = 2');
    await expect(migrate(db)).rejects.toThrow(/Unsupported database version 2/);
    expect(await getVersion(db)).toBe(2);
    expect(await db.getAllAsync("SELECT name FROM sqlite_master WHERE name = 'sales'", [])).toEqual([]);
  });
});

describe('sales repository', () => {
  it('adds sales with increasing ids and returns them as stored', async () => {
    const { repo } = await setup();
    const first = await repo.addSale(newSale(1000));
    const second = await repo.addSale(newSale(2000, { service: 'hair_beard', amountCents: 2050 }));
    expect(first).toEqual({ id: 1, ...newSale(1000) });
    expect(second.id).toBe(2);
    expect(await repo.listSalesBetween(0, 3000)).toEqual([first, second]);
  });

  it('lists a half-open range in ascending order', async () => {
    const { repo } = await setup();
    for (const t of [3000, 2000, 1000, 2500]) await repo.addSale(newSale(t));
    const found = await repo.listSalesBetween(1000, 3000);
    expect(found.map((s) => s.createdAt)).toEqual([1000, 2000, 2500]);
  });

  it('lists the most recent sales first, up to the limit', async () => {
    const { repo } = await setup();
    for (const t of [2000, 3000, 1000]) await repo.addSale(newSale(t));
    expect((await repo.listRecent(2)).map((s) => s.createdAt)).toEqual([3000, 2000]);
  });

  it('breaks ties on the same instant by newest id', async () => {
    const { repo } = await setup();
    await repo.addSale(newSale(1000));
    await repo.addSale(newSale(1000));
    expect((await repo.listRecent(2)).map((s) => s.id)).toEqual([2, 1]);
  });

  it('deletes only the given sale', async () => {
    const { repo } = await setup();
    const keep = await repo.addSale(newSale(1000));
    const drop = await repo.addSale(newSale(2000));
    await repo.deleteSale(drop.id);
    expect(await repo.listRecent(10)).toEqual([keep]);
  });

  it('knows when the first sale happened', async () => {
    const { repo } = await setup();
    expect(await repo.getFirstSaleAt()).toBeNull();
    await repo.addSale(newSale(5000));
    await repo.addSale(newSale(2000));
    expect(await repo.getFirstSaleAt()).toBe(2000);
  });

  it.each<[string, string, number]>([
    ['zero amount', 'hair', 0],
    ['amount above 1000 €', 'hair', 100001],
    ['unknown service', 'x', 1200],
  ])('rejects a %s at the database level', async (_name, service, amount) => {
    const { db, repo } = await setup();
    await expect(
      db.runAsync('INSERT INTO sales (service, amount_cents, created_at) VALUES (?, ?, ?)', [
        service,
        amount,
        1000,
      ]),
    ).rejects.toThrow(/CHECK/);
    expect(await repo.listRecent(10)).toEqual([]);
  });
});
