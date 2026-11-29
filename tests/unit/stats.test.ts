import { buildBuckets } from '../../src/domain/periods';
import { filterByService, summarize, totalsByBucket, totalsByService } from '../../src/domain/stats';
import { sale } from '../helpers/sales';

const now = new Date(2026, 10, 28, 15, 0);
const sales = [sale('hair', 10, now), sale('beard', 12, now), sale('hair_beard', 15, now)];

describe('summarize', () => {
  it('is all zeros for no sales', () => {
    expect(summarize([])).toEqual({ totalCents: 0, count: 0, averageCents: 0 });
  });

  it('adds up and rounds the average', () => {
    expect(summarize(sales)).toEqual({ totalCents: 3700, count: 3, averageCents: 1233 });
  });
});

describe('filterByService', () => {
  it('returns everything for all', () => {
    expect(filterByService(sales, 'all')).toBe(sales);
  });

  it.each(['hair', 'beard', 'hair_beard'] as const)('keeps only %s', (service) => {
    expect(filterByService(sales, service).map((s) => s.service)).toEqual([service]);
  });
});

describe('totalsByService', () => {
  it('always has the three services', () => {
    expect(totalsByService([])).toEqual({ hair: 0, beard: 0, hair_beard: 0 });
    expect(totalsByService([sale('beard', 8, now), sale('beard', 2, now)])).toEqual({
      hair: 0,
      beard: 1000,
      hair_beard: 0,
    });
  });
});

describe('totalsByBucket', () => {
  it('uses half-open ranges: a sale at a bucket end goes to the next bucket', () => {
    const buckets = buildBuckets('week', now, null);
    const onBoundary = sale('hair', 10, new Date(2026, 10, 24, 0, 0)); // terça 00:00
    const justBefore = sale('hair', 5, new Date(buckets[0].end - 1));
    expect(totalsByBucket([onBoundary, justBefore], buckets)).toEqual([500, 1000, 0, 0, 0, 0, 0]);
  });
});
