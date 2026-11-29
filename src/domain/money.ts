export const MAX_AMOUNT_CENTS = 100_000;

/** "12" | "12,5" | "12.50" | " 7 " → cêntimos. Inválido, 0 ou > 1000 € → null. */
export function parseAmount(input: string): number | null {
  const s = input.trim().replace(',', '.');
  if (!/^\d{1,4}(\.\d{1,2})?$/.test(s)) return null;
  const [euros, dec = ''] = s.split('.');
  const cents = Number(euros) * 100 + Number(dec.padEnd(2, '0'));
  if (cents <= 0 || cents > MAX_AMOUNT_CENTS) return null;
  return cents;
}

/** 1250 → "12,50 €"; 123456 → "1 234,56 €"; -500 → "-5,00 €". Separador de milhares: espaço normal. */
export function formatCents(cents: number): string {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(Math.round(cents));
  const euros = Math.floor(abs / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const dec = (abs % 100).toString().padStart(2, '0');
  return `${sign}${euros},${dec} €`;
}
