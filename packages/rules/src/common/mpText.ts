/**
 * An MP or MF amount as a player reads it: a whole number, or a whole number and a half, third or quarter (fractions of an
 * allotment, ASLRB D2.1, D15.41, D16.3), never a float's tail ("7.666666666666664" is 7⅔).
 */
const FRACTIONS: [number, string][] = [
  [1 / 4, '¼'],
  [1 / 3, '⅓'],
  [1 / 2, '½'],
  [2 / 3, '⅔'],
  [3 / 4, '¾'],
];

export function mpText(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  const sign = n < 0 ? '-' : '';
  const a = Math.abs(n);
  const whole = Math.floor(a + 1e-6);
  const frac = a - whole;
  if (frac < 1e-6) return `${sign}${whole}`;
  const f = FRACTIONS.find(([v]) => Math.abs(frac - v) < 1e-6);
  if (f) return `${sign}${whole || ''}${f[1]}`;
  return `${sign}${Math.round(a * 100) / 100}`;
}
