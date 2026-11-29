import {
  buildBuckets,
  getPeriodRange,
  getPreviousRange,
  type PeriodKey,
} from '../../src/domain/periods';

const now = new Date(2026, 10, 28, 15, 0); // sábado 28/11/2026

const at = (y: number, m: number, d: number) => new Date(y, m, d).getTime();
const between = (start: number, end: number) => ({ start, end });

describe('getPeriodRange / getPreviousRange', () => {
  it('today and yesterday', () => {
    expect(getPeriodRange('today', now)).toEqual(between(at(2026, 10, 28), at(2026, 10, 29)));
    expect(getPreviousRange('today', now)).toEqual(between(at(2026, 10, 27), at(2026, 10, 28)));
  });

  it('week starts on Monday, with the previous week', () => {
    expect(getPeriodRange('week', now)).toEqual(between(at(2026, 10, 23), at(2026, 10, 30)));
    expect(getPreviousRange('week', now)).toEqual(between(at(2026, 10, 16), at(2026, 10, 23)));
  });

  it.each([new Date(2026, 10, 29, 23, 59), new Date(2026, 10, 23, 0, 0)])(
    'keeps the same week at its edges (%s)',
    (edge) => {
      expect(getPeriodRange('week', edge)).toEqual(between(at(2026, 10, 23), at(2026, 10, 30)));
    },
  );

  it('week containing the end of summer time is one hour longer', () => {
    const { start, end } = getPeriodRange('week', new Date(2026, 9, 21));
    expect(end - start).toBe(7 * 86_400_000 + 3_600_000);
  });

  it('month and previous month', () => {
    expect(getPeriodRange('month', now)).toEqual(between(at(2026, 10, 1), at(2026, 11, 1)));
    expect(getPreviousRange('month', now)).toEqual(between(at(2026, 9, 1), at(2026, 10, 1)));
  });

  it('previous month of January is December of the previous year', () => {
    expect(getPreviousRange('month', new Date(2026, 0, 15))).toEqual(
      between(at(2025, 11, 1), at(2026, 0, 1)),
    );
  });

  it('year and previous year', () => {
    expect(getPeriodRange('year', now)).toEqual(between(at(2026, 0, 1), at(2027, 0, 1)));
    expect(getPreviousRange('year', now)).toEqual(between(at(2025, 0, 1), at(2026, 0, 1)));
  });

  it('all goes up to the end of today and has no previous period', () => {
    expect(getPeriodRange('all', now)).toEqual(between(0, at(2026, 10, 29)));
    expect(getPreviousRange('all', now)).toBeNull();
  });
});

describe('buildBuckets', () => {
  const labels = (key: PeriodKey, when = now, first: number | null = null) =>
    buildBuckets(key, when, first).map((b) => b.label);

  it('has no buckets for today', () => {
    expect(buildBuckets('today', now, null)).toEqual([]);
  });

  it('has 7 days for a week', () => {
    const buckets = buildBuckets('week', now, null);
    expect(labels('week')).toEqual(['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom']);
    expect(buckets[0].start).toBe(at(2026, 10, 23));
    expect(buckets[6].end).toBe(at(2026, 10, 30));
  });

  it('splits a 30-day month into 5 buckets', () => {
    expect(labels('month')).toEqual(['1–7', '8–14', '15–21', '22–28', '29–30']);
    expect(buildBuckets('month', now, null)[4].end).toBe(at(2026, 11, 1));
  });

  it('splits a 28-day February into 4 buckets', () => {
    const buckets = buildBuckets('month', new Date(2026, 1, 10), null);
    expect(buckets).toHaveLength(4);
    expect(buckets[3].end).toBe(at(2026, 2, 1));
  });

  it('adds a one-day bucket in a leap February', () => {
    expect(labels('month', new Date(2028, 1, 10))).toEqual(['1–7', '8–14', '15–21', '22–28', '29–29']);
  });

  it('has 12 months for a year', () => {
    expect(labels('year')).toEqual([
      'Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez',
    ]);
  });

  it('has one bucket per year since the first sale', () => {
    expect(buildBuckets('all', now, null)).toEqual([]);
    expect(labels('all', now, at(2024, 5, 1))).toEqual(['2024', '2025', '2026']);
  });

  it.each<PeriodKey>(['week', 'month', 'year', 'all'])('has contiguous buckets for %s', (key) => {
    const buckets = buildBuckets(key, now, at(2024, 5, 1));
    buckets.slice(1).forEach((b, i) => expect(b.start).toBe(buckets[i].end));
    if (key !== 'all') {
      expect({ start: buckets[0].start, end: buckets[buckets.length - 1].end }).toEqual(
        getPeriodRange(key, now),
      );
    }
  });
});
