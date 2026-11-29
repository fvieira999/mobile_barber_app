export type PeriodKey = 'today' | 'week' | 'month' | 'year' | 'all';

/** [start, end) em epoch ms, calculado em hora local. */
export interface Range {
  start: number;
  end: number;
}

export interface Bucket extends Range {
  label: string;
}

export const PERIOD_KEYS: readonly PeriodKey[] = ['today', 'week', 'month', 'year', 'all'];

export const PERIOD_LABELS: Record<PeriodKey, string> = {
  today: 'Hoje',
  week: 'Semana',
  month: 'Mês',
  year: 'Ano',
  all: 'Tudo',
};

export const WEEKDAY_LABELS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
export const MONTH_LABELS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

// 00:00 locais; o construtor de Date normaliza dias/meses fora do intervalo e respeita a mudança de hora.
const day = (y: number, m: number, d: number) => new Date(y, m, d).getTime();

const range = (y: number, m: number, d: number, days: number): Range => ({
  start: day(y, m, d),
  end: day(y, m, d + days),
});

function mondayOf(now: Date): Date {
  const offset = (now.getDay() + 6) % 7; // segunda=0 … domingo=6
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
}

export function getPeriodRange(key: PeriodKey, now: Date): Range {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  switch (key) {
    case 'today':
      return range(y, m, d, 1);
    case 'week': {
      const monday = mondayOf(now);
      return range(monday.getFullYear(), monday.getMonth(), monday.getDate(), 7);
    }
    case 'month':
      return { start: day(y, m, 1), end: day(y, m + 1, 1) };
    case 'year':
      return { start: day(y, 0, 1), end: day(y + 1, 0, 1) };
    case 'all':
      return { start: 0, end: day(y, m, d + 1) };
  }
}

export function getPreviousRange(key: PeriodKey, now: Date): Range | null {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();
  switch (key) {
    case 'today':
      return getPeriodRange('today', new Date(y, m, d - 1));
    case 'week':
      return getPeriodRange('week', new Date(y, m, d - 7));
    case 'month':
      return getPeriodRange('month', new Date(y, m - 1, 1));
    case 'year':
      return getPeriodRange('year', new Date(y - 1, 0, 1));
    case 'all':
      return null;
  }
}

export function buildBuckets(key: PeriodKey, now: Date, firstSaleAt: number | null): Bucket[] {
  const y = now.getFullYear();
  const m = now.getMonth();
  switch (key) {
    case 'today':
      return [];
    case 'week': {
      const monday = mondayOf(now);
      return WEEKDAY_LABELS.map((label, i) => ({
        label,
        ...range(monday.getFullYear(), monday.getMonth(), monday.getDate() + i, 1),
      }));
    }
    case 'month': {
      const lastDay = new Date(y, m + 1, 0).getDate();
      return [1, 8, 15, 22, 29]
        .filter((first) => first <= lastDay)
        .map((first) => {
          const last = first === 29 ? lastDay : first + 6;
          return {
            label: `${first}–${last}`,
            start: day(y, m, first),
            end: first === 29 ? day(y, m + 1, 1) : day(y, m, first + 7),
          };
        });
    }
    case 'year':
      return MONTH_LABELS.map((label, i) => ({ label, start: day(y, i, 1), end: day(y, i + 1, 1) }));
    case 'all': {
      if (firstSaleAt === null) return [];
      const buckets: Bucket[] = [];
      for (let year = new Date(firstSaleAt).getFullYear(); year <= y; year++) {
        buckets.push({ label: String(year), start: day(year, 0, 1), end: day(year + 1, 0, 1) });
      }
      return buckets;
    }
  }
}
