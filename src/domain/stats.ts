import type { Bucket } from './periods';
import type { Sale, ServiceFilter, ServiceType } from './types';

export interface Summary {
  totalCents: number;
  count: number;
  /** arredondada ao cêntimo; 0 se não houver vendas */
  averageCents: number;
}

const sum = (sales: Sale[]) => sales.reduce((total, s) => total + s.amountCents, 0);

export function filterByService(sales: Sale[], f: ServiceFilter): Sale[] {
  return f === 'all' ? sales : sales.filter((s) => s.service === f);
}

export function summarize(sales: Sale[]): Summary {
  const totalCents = sum(sales);
  const count = sales.length;
  return { totalCents, count, averageCents: count ? Math.round(totalCents / count) : 0 };
}

export function totalsByService(sales: Sale[]): Record<ServiceType, number> {
  const totals: Record<ServiceType, number> = { hair: 0, beard: 0, hair_beard: 0 };
  for (const s of sales) totals[s.service] += s.amountCents;
  return totals;
}

export function totalsByBucket(sales: Sale[], buckets: Bucket[]): number[] {
  return buckets.map((b) => sum(sales.filter((s) => s.createdAt >= b.start && s.createdAt < b.end)));
}
