const two = (n: number) => String(n).padStart(2, '0');

/** "28/11 14:32", em hora local */
export function formatDateTime(ms: number): string {
  const d = new Date(ms);
  return `${two(d.getDate())}/${two(d.getMonth() + 1)} ${two(d.getHours())}:${two(d.getMinutes())}`;
}
