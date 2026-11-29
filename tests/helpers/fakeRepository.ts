import type { SalesRepository } from '../../src/db/salesRepository';
import type { NewSale, Sale } from '../../src/domain/types';

export function createFakeRepository(initial: Sale[] = []): SalesRepository & { sales: Sale[] } {
  const sales = [...initial];
  let nextId = Math.max(0, ...sales.map((s) => s.id)) + 1;
  return {
    sales,
    addSale: jest.fn(async (s: NewSale) => {
      const sale = { id: nextId++, ...s };
      sales.push(sale);
      return sale;
    }),
    listSalesBetween: jest.fn(async (start: number, end: number) =>
      sales.filter((s) => s.createdAt >= start && s.createdAt < end).sort((a, b) => a.createdAt - b.createdAt),
    ),
    listRecent: jest.fn(async (limit: number) =>
      [...sales].sort((a, b) => b.createdAt - a.createdAt || b.id - a.id).slice(0, limit),
    ),
    deleteSale: jest.fn(async (id: number) => {
      const index = sales.findIndex((s) => s.id === id);
      if (index >= 0) sales.splice(index, 1);
    }),
    getFirstSaleAt: jest.fn(async () => (sales.length ? Math.min(...sales.map((s) => s.createdAt)) : null)),
  };
}
