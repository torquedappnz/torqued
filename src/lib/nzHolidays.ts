// NZ national public holidays. Regional anniversary days aren't included: which one a
// workshop keeps depends on its district, so it uses "Shut down" for that.
//
// A holiday that falls on a weekend is also observed on the following Monday or Tuesday.
// Both days count here: the day itself for workshops open at weekends, the weekday for the rest.

// Set by law, not a formula: Te Kāhui o Matariki Public Holiday Act 2022, Schedule 1 (to 2052).
const MATARIKI = [
  '2022-06-24', '2023-07-14', '2024-06-28', '2025-06-20', '2026-07-10', '2027-06-25', '2028-07-14', '2029-07-06',
  '2030-06-21', '2031-07-11', '2032-07-02', '2033-06-24', '2034-07-07', '2035-06-29', '2036-07-18', '2037-07-10',
  '2038-06-25', '2039-07-15', '2040-07-06', '2041-07-19', '2042-07-11', '2043-07-03', '2044-06-24', '2045-07-07',
  '2046-06-29', '2047-07-19', '2048-07-03', '2049-06-25', '2050-07-15', '2051-06-30', '2052-06-21',
];

const at = (y: number, month: number, day: number) => new Date(Date.UTC(y, month - 1, day));
const plus = (d: Date, n: number) => new Date(d.getTime() + n * 86_400_000);
const iso = (d: Date) => d.toISOString().slice(0, 10);
const nthMonday = (y: number, month: number, n: number) => { const d = at(y, month, 1); return plus(d, ((8 - d.getUTCDay()) % 7) + (n - 1) * 7); };

/** Easter Sunday (Gregorian computus). */
function easter(y: number) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const n = h + l - 7 * Math.floor((a + 11 * h + 22 * l) / 451) + 114;
  return at(y, Math.floor(n / 31), (n % 31) + 1);
}

function holidaysIn(y: number): Map<string, string> {
  const out = new Map<string, string>();
  // `pair`: the two-day holidays. Sunday moves to Tuesday, because Monday is already the other one.
  const fixed = (name: string, d: Date, pair = false) => {
    out.set(iso(d), name);
    const dow = d.getUTCDay();
    if (dow === 6 || dow === 0) out.set(iso(plus(d, dow === 6 || pair ? 2 : 1)), `${name} (observed)`);
  };
  fixed("New Year's Day", at(y, 1, 1), true);
  fixed("Day after New Year's Day", at(y, 1, 2), true);
  fixed('Waitangi Day', at(y, 2, 6));
  out.set(iso(plus(easter(y), -2)), 'Good Friday');
  out.set(iso(plus(easter(y), 1)), 'Easter Monday');
  fixed('Anzac Day', at(y, 4, 25));
  out.set(iso(nthMonday(y, 6, 1)), "King's Birthday");
  const matariki = MATARIKI.find(d => d.startsWith(`${y}-`));
  if (matariki) out.set(matariki, 'Matariki');
  out.set(iso(nthMonday(y, 10, 4)), 'Labour Day');
  fixed('Christmas Day', at(y, 12, 25), true);
  fixed('Boxing Day', at(y, 12, 26), true);
  return out;
}

const years = new Map<number, Map<string, string>>();
/** The public holiday on a 'YYYY-MM-DD' date, or null. */
export function nzHoliday(date: string): string | null {
  const y = Number(String(date).slice(0, 4));
  if (!(y >= 2000 && y < 2200)) return null;
  if (!years.has(y)) years.set(y, holidaysIn(y));
  return years.get(y)!.get(date) ?? null;
}
