// Puts imported customers and their cars into the workshop's one customer list. Someone already
// there (from a booking or an account) is the same entry, matched the way the import matches.
import { customerIndex, type Person } from './dedupe.js';
import { email as cleanEmail, phone as e164 } from './normalise.js';

export function mergeImported(list: any[], customers: any[], vehicles: any[]): any[] {
  const person = (name: any, company: any, mail: any, tel: any): Person => ({ name, company, email: cleanEmail(mail), phone: e164(tel) });
  const index = customerIndex<Person & { entry: any }>();
  for (const c of list) index.add({ ...person(c.name, c.account?.company, c.email, c.phone), entry: c });
  const cars = new Map<string, string[]>();
  for (const v of vehicles) if (v.customer_id && v.rego) cars.set(v.customer_id, [...(cars.get(v.customer_id) || []), v.rego]);

  const name = (c: any) => String(c.name || c.company || '');
  for (const c of [...customers].sort((a, b) => name(a).localeCompare(name(b)))) {
    const regos = cars.get(c.id) || [];
    const local = String(c.phone || '').replace(/^\+64/, '0');
    const entry = index.find(person(c.name, c.company, c.email, c.phone)).match?.entry;
    if (entry) {
      entry.regos = [...new Set([...(entry.regos || []), ...regos])];
      entry.importedRegos = [...new Set([...(entry.importedRegos || []), ...regos])];
      entry.email ||= c.email || '';
      entry.phone ||= local;
      entry.importedId ||= c.id;
    } else {
      list.push({ name: name(c), company: c.company || '', email: c.email || '', phone: local, regos, importedRegos: regos,
        business: c.account_type === 'business', importedId: c.id, lastSeen: c.source_created_on || c.created_at });
    }
  }
  return list;
}
