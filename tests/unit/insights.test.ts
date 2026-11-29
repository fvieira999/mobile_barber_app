import { buildInsights, type InsightInput } from '../../src/domain/insights';
import { buildBuckets } from '../../src/domain/periods';
import { sale } from '../helpers/sales';

const now = new Date(2026, 10, 28, 15, 0); // sábado
const monday = new Date(2026, 10, 23, 10, 0);
const lastWeek = new Date(2026, 10, 18, 10, 0);

const current = [sale('hair', 30, monday), sale('beard', 20, now)];

function insights(overrides: Partial<InsightInput> = {}) {
  return buildInsights({
    periodKey: 'week',
    filter: 'all',
    current,
    previous: [sale('hair', 40, lastWeek)],
    buckets: buildBuckets('week', now, null),
    ...overrides,
  });
}

describe('buildInsights', () => {
  it('only says there are no records when the period is empty', () => {
    expect(insights({ current: [] })).toEqual(['Ainda sem registos neste período.']);
  });

  it('gives top service, comparison and best day, in order', () => {
    expect(insights()).toEqual([
      'Cabelo representa 60% da faturação.',
      '+25% face à semana passada (40,00 €).',
      'Melhor dia: Seg (30,00 €).',
    ]);
  });

  it('reports a previous period without revenue', () => {
    expect(insights({ previous: [] })).toContain('Sem faturação na semana passada.');
  });

  it('reports an equal previous period', () => {
    expect(insights({ previous: [sale('hair', 50, lastWeek)] })).toContain(
      'Igual à semana passada (50,00 €).',
    );
  });

  it('reports a drop', () => {
    expect(insights({ previous: [sale('hair', 100, lastWeek)] })).toContain(
      '-50% face à semana passada (100,00 €).',
    );
  });

  it('skips the top service when filtering by one service', () => {
    const lines = insights({ filter: 'hair', current: [current[0]] });
    expect(lines.join(' ')).not.toContain('representa');
  });

  it('skips the best bucket when only one has sales', () => {
    expect(insights({ current: [current[0]] }).join(' ')).not.toContain('Melhor');
  });

  it('does not compare when the period is all', () => {
    const lines = insights({ periodKey: 'all', previous: null, buckets: [] });
    expect(lines.join(' ')).not.toContain('face');
  });

  it('words an equal yesterday correctly', () => {
    expect(
      insights({
        periodKey: 'today',
        current: [sale('hair', 10, now)],
        previous: [sale('hair', 10, new Date(2026, 10, 27, 10, 0))],
        buckets: [],
      }),
    ).toContain('Igual a ontem (10,00 €).');
  });
});
