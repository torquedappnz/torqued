// Who is the same customer: email, then phone, then name and address. Email or phone alone
// isn't enough when the names differ (families and small firms share them).
import { nameKey } from './normalise.js';

export interface Person { name?: string | null; company?: string | null; email?: string | null; phone?: string | null; address?: string | null; }

const names = (p: Person) => [nameKey(p.name), nameKey(p.company)].filter(Boolean);
export function namesAgree(a: Person, b: Person): boolean {
  const x = names(a), y = names(b);
  return !x.length || !y.length || x.some(n => y.some(m => n === m || n.startsWith(m) || m.startsWith(n)));
}

export function customerIndex<T extends Person>() {
  const byEmail = new Map<string, T[]>(), byPhone = new Map<string, T[]>(), byNameAddress = new Map<string, T>();
  const push = (m: Map<string, T[]>, k: string, v: T) => { const list = m.get(k); if (list) list.push(v); else m.set(k, [v]); };
  const nameAddress = (p: Person) => names(p)[0] && nameKey(p.address) ? `${names(p)[0]}|${nameKey(p.address)}` : '';
  return {
    add(p: T) {
      if (p.email) push(byEmail, p.email, p);
      if (p.phone) push(byPhone, p.phone, p);
      const na = nameAddress(p);
      if (na && !byNameAddress.has(na)) byNameAddress.set(na, p);
    },
    /** `match` is the same person; `shares` means a phone or email is shared with someone else. */
    find(p: Person): { match: T | null; shares: boolean } {
      const near = [...(byEmail.get(p.email || '') || []), ...(byPhone.get(p.phone || '') || [])];
      const match = near.find(x => namesAgree(x, p)) || byNameAddress.get(nameAddress(p)) || null;
      return { match, shares: !match && near.length > 0 };
    },
  };
}
