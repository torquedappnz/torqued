// Small helpers shared by the import and widget routes.
import type express from 'express';

export class Refused extends Error { constructor(public status: number, message: string) { super(message); } }

const MISSING_TABLE = ['42P01', '42703', 'PGRST205', 'PGRST204'];
export const must = <T,>(r: { data: T; error: any }, notReady = 'This isn’t switched on yet (database migration 088).'): T => {
  if (!r.error) return r.data;
  if (MISSING_TABLE.includes(r.error.code)) throw new Refused(503, notReady);
  throw Object.assign(new Error(r.error.message), { code: r.error.code });
};

/** Supabase returns at most 1,000 rows at a time. */
export async function every(query: () => any): Promise<any[]> {
  const out: any[] = [];
  for (let from = 0; ; from += 1000) {
    const page = must<any[]>(await query().range(from, from + 999));
    out.push(...page);
    if (page.length < 1000) return out;
  }
}

export const chunks = <T,>(list: T[], n: number) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n));

export const route = (label: string, handler: (req: express.Request, res: express.Response) => Promise<unknown>): express.RequestHandler =>
  async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try { await handler(req, res); } catch (e) {
      if (e instanceof Refused) return void res.status(e.status).json({ error: e.message });
      console.error(`[${label}]`, (e as Error).message);
      res.status(500).json({ error: 'Something went wrong. Please try again.' });
    }
  };

export interface MailDeps {
  getSupabaseAdmin: () => any;
  sendEmail: (to: string, subject: string, title: string, paragraphs: string[]) => Promise<void>;
}
export const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]!));
