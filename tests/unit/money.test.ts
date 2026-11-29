import { formatCents, parseAmount } from '../../src/domain/money';

describe('parseAmount', () => {
  it.each<[string, number]>([
    ['12', 1200],
    ['12,5', 1250],
    ['12.50', 1250],
    [' 7 ', 700],
    ['0,01', 1],
    ['1000', 100000],
  ])('parses %j as %i cents', (input, expected) => {
    expect(parseAmount(input)).toBe(expected);
  });

  it.each(['1000,01', '0', '0,00', '', 'abc', '-5', '1,234', '1.2.3', '12,'])('rejects %j', (input) => {
    expect(parseAmount(input)).toBeNull();
  });
});

describe('formatCents', () => {
  it.each<[number, string]>([
    [0, '0,00 €'],
    [5, '0,05 €'],
    [1250, '12,50 €'],
    [123456, '1 234,56 €'],
    [100000000, '1 000 000,00 €'],
    [-500, '-5,00 €'],
  ])('formats %i as %s', (cents, expected) => {
    expect(formatCents(cents)).toBe(expected);
  });
});
