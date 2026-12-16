// New Zealand bank account numbers: BB-bbbb-AAAAAAA-SS(S). Checks the check digit the way Inland
// Revenue publishes it, so a mistyped digit is caught before any money is sent.

type Method = { weights: number[]; foldAt?: number; mod: number };
// Weights line up with bank(2) branch(4) base(7) suffix(3).
const METHODS: Record<string, Method> = {
  A: { weights: [0, 0, 6, 3, 7, 9, 0, 10, 5, 8, 4, 2, 1, 0, 0, 0], mod: 11 },
  B: { weights: [0, 0, 0, 0, 0, 0, 0, 10, 5, 8, 4, 2, 1, 0, 0, 0], mod: 11 },
  D: { weights: [0, 0, 0, 0, 0, 0, 7, 6, 5, 4, 3, 2, 1, 0, 0, 0], mod: 11 },
  E: { weights: [0, 0, 0, 0, 0, 0, 0, 0, 0, 5, 4, 3, 2, 0, 0, 1], foldAt: 9, mod: 11 },
  F: { weights: [0, 0, 0, 0, 0, 0, 1, 7, 3, 1, 7, 3, 1, 0, 0, 0], mod: 10 },
  G: { weights: [0, 0, 0, 0, 0, 0, 1, 3, 7, 1, 3, 7, 1, 3, 7, 1], foldAt: 9, mod: 10 },
};
const SPECIAL: Record<string, string | null> = { '08': 'D', '09': 'E', '25': 'F', '26': 'G', '28': 'G', '29': 'G', '31': null, '33': 'F' };
const STANDARD = new Set(['01', '02', '03', '04', '06', '10', '11', '12', '13', '14', '15', '16', '17', '18', '19', '20', '21', '22', '23', '24', '27', '30', '35', '38']);

/** Returns the tidy "BB-bbbb-AAAAAAA-SS" form, or why it can't be right. */
export function parseNzAccount(raw: unknown): { number: string } | { error: string } {
  const text = String(raw ?? '').trim();
  const parts = text.split(/[\s-]+/).filter(Boolean);
  const digits = text.replace(/[\s-]/g, '');
  if (!/^\d+$/.test(digits)) return { error: 'Use numbers only, like 12-3456-0123456-00.' };
  let bank: string, branch: string, base: string, suffix: string;
  if (parts.length === 4 && parts[0].length <= 2 && parts[1].length <= 4 && parts[2].length <= 7 && parts[3].length <= 3) {
    [bank, branch, base, suffix] = [parts[0].padStart(2, '0'), parts[1].padStart(4, '0'), parts[2].padStart(7, '0'), parts[3].padStart(2, '0')];
  } else if (parts.length !== 4 && (digits.length === 15 || digits.length === 16)) {
    [bank, branch, base, suffix] = [digits.slice(0, 2), digits.slice(2, 6), digits.slice(6, 13), digits.slice(13)];
  } else return { error: 'An NZ account number has 15 or 16 digits, like 12-3456-0123456-00.' };
  const wrong = { error: "That account number doesn't add up. Please check each digit." };
  if (Number(base) === 0) return wrong;
  const known = bank in SPECIAL ? SPECIAL[bank] : STANDARD.has(bank) ? (base >= '0990000' ? 'B' : 'A') : undefined;
  if (known === undefined) return { error: "We don't recognise that bank number (the first two digits)." };
  if (known) {
    const m = METHODS[known];
    const all = bank + branch + base + suffix.padStart(3, '0');
    const sum = m.weights.reduce((t, w, i) => { const c = w * Number(all[i]); return t + (m.foldAt && c > m.foldAt ? c % m.foldAt || m.foldAt : c); }, 0);
    if (sum % m.mod !== 0) return wrong;
  }
  return { number: `${bank}-${branch}-${base}-${suffix}` };
}

/** Enough to recognise an account by, not enough to use it: ••-••••-••••456-00 */
export const maskAccount = (n?: string | null) => n ? `••-••••-••••${n.slice(12, 15)}${n.slice(15)}` : null;
