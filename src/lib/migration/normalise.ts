export const clean = (v: unknown, max = 500): string | null => {
  const s = String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
  return s && !/^(n\/?a|null|-)$/i.test(s) ? s : null;
};
export const nameKey = (v: unknown) => String(v ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');

/** NZ numbers in E.164 (+64…). Anything too short to be a phone number is dropped. */
export function phone(v: unknown): string | null {
  const first = String(v ?? '').split(/[/,;]|\bor\b/i)[0];
  let d = first.replace(/[^\d+]/g, '');
  if (d.startsWith('0064')) d = '+64' + d.slice(4);
  if (d.startsWith('+')) d = '+' + d.slice(1).replace(/\+/g, '').replace(/^640/, '64');
  else if (d.startsWith('64') && d.length >= 10) d = '+' + d;
  else if (d.startsWith('0')) d = '+64' + d.slice(1);
  return d.replace(/\D/g, '').length >= 8 ? d : null;
}

export const email = (v: unknown): string | null => {
  const s = String(v ?? '').split(/[;,\s]/).find(x => /^[^@]+@[^@]+\.[^@]+$/.test(x));
  return s ? s.toLowerCase() : null;
};

export const rego = (v: unknown): string | null => String(v ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12) || null;
export const validNzRego = (r: string) => /^[A-Z0-9]{1,6}$/.test(r);

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
function iso(y: number, m: number, d: number): string | null {
  if (y < 100) y += y > 69 ? 1900 : 2000;
  const t = new Date(Date.UTC(y, m - 1, d));
  return y > 1900 && y < 2100 && t.getUTCMonth() === m - 1 && t.getUTCDate() === d ? t.toISOString().slice(0, 10) : null;
}
/** Day first (NZ/AU), then ISO, then "12 Mar 2024". Returns yyyy-mm-dd or null. */
export function date(v: unknown): string | null {
  const s = String(v ?? '').trim();
  let m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2}|\d{4})(?!\d)/.exec(s);
  if (m) return iso(+m[3], +m[2], +m[1]);
  m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return iso(+m[1], +m[2], +m[3]);
  m = /^(?:[a-z]{3,},? )?(\d{1,2})[ -]([a-z]{3})[a-z]*[ ,-]+(\d{2,4})/i.exec(s);
  if (m && MONTHS.includes(m[2].toLowerCase())) return iso(+m[3], MONTHS.indexOf(m[2].toLowerCase()) + 1, +m[1]);
  return null;
}

export function number(v: unknown): number | null {
  let s = String(v ?? '').trim();
  const negative = /^\(.*\)$/.test(s) || s.startsWith('-');
  s = s.replace(/NZD|[$,\s()\-]|km$/gi, '');
  if (!/^\d*\.?\d+$/.test(s)) return null;
  return negative ? -Number(s) : Number(s);
}
/** Money as integer cents, exactly as exported (never recalculated). */
export function cents(v: unknown): number | null {
  const n = number(v);
  return n === null || Math.abs(n) > 1e9 ? null : Math.round(n * 100);
}
export const whole = (v: unknown, max = 2_000_000_000): number | null => {
  const n = number(v);
  return n === null || n < 0 || n > max ? null : Math.round(n);
};
