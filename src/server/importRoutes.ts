// MechanicDesk import. Upload → read → preview → the workshop confirms → import → (undo).
// Every route is under /api/mechanic, so the shared guard has already checked the workshop's
// sign-in and set req.mechanicId.
import type express from 'express';
import crypto from 'crypto';
import { readUpload, type Sheet } from '../lib/migration/parse.js';
import { autoMap, detectCategory, headerSignature, missingRequired } from '../lib/migration/sources/mechanicdesk/detect.js';
import { FIELDS, REQUIRED } from '../lib/migration/sources/mechanicdesk/defaultMaps.js';
import { planImport } from '../lib/migration/validate.js';
import { customerIndex, type Person } from '../lib/migration/dedupe.js';
import { nameKey } from '../lib/migration/normalise.js';
import { CATEGORIES, type Category, type Mapping, type Rec, type Table } from '../lib/migration/types.js';
import { Refused, chunks, esc, every, must, route, type MailDeps } from './shared.js';

const SOURCE = 'mechanicdesk';
const BUCKET = 'migrations';
const MAX_BYTES = 200 * 1024 * 1024;
const DAY = 864e5;
const UNDO_DAYS = 14, KEEP_DAYS = 30;
const BATCH = 500;

export const TARGET: Record<Category, { table: string; owner: 'workshop_id' | 'mechanic_id'; fields: string[]; links: string[] }> = {
  job_types: { table: 'workshop_job_types', owner: 'workshop_id', fields: ['name', 'description', 'price_cents', 'duration_minutes'], links: [] },
  customers: { table: 'workshop_customers', owner: 'workshop_id', fields: ['name', 'company', 'phone', 'phone_other', 'email', 'address', 'notes', 'source_created_on', 'account_type'], links: [] },
  vehicles: { table: 'workshop_vehicles', owner: 'workshop_id', fields: ['rego', 'vin', 'make', 'model', 'year', 'colour', 'odometer'], links: ['customer'] },
  inventory: { table: 'mechanic_parts', owner: 'mechanic_id', fields: ['name', 'sku', 'cost_price', 'unit_price', 'quantity', 'supplier_name', 'min_stock_level'], links: [] },
  quotes: { table: 'workshop_quotes', owner: 'workshop_id', fields: ['number', 'rego', 'issued_on', 'status', 'description', 'total_cents', 'total_ex_gst_cents', 'gst_cents'], links: ['customer', 'vehicle'] },
  jobs: { table: 'workshop_jobs', owner: 'workshop_id', fields: ['number', 'rego', 'date_in', 'date_out', 'status', 'description', 'mechanic_name', 'odometer'], links: ['customer', 'vehicle'] },
  invoices: { table: 'workshop_invoices', owner: 'workshop_id', fields: ['number', 'rego', 'issued_on', 'paid_status', 'description', 'total_cents', 'total_ex_gst_cents', 'gst_cents'], links: ['customer', 'vehicle', 'job'] },
  invoice_items: { table: 'workshop_line_items', owner: 'workshop_id', fields: ['description', 'qty', 'unit_price_cents', 'total_cents'], links: ['invoice'] },
};
const LINK_CATEGORY: Record<string, Category> = { customer: 'customers', vehicle: 'vehicles', job: 'jobs', invoice: 'invoices' };

const isoDate = (v: unknown) => (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null);
const nzDay = (iso: string) => iso.split('-').reverse().join('/');
const blank = (v: unknown) => v === null || v === undefined || v === '';

export function importRoutes(app: express.Express, { getSupabaseAdmin, sendEmail }: MailDeps) {
  const db = () => { const s = getSupabaseAdmin(); if (!s) throw new Refused(503, 'Database not configured'); return s; };
  const workshopId = (req: express.Request) => {
    const id = (req as any).mechanicId;
    if (!id) throw new Refused(401, 'Please sign in to continue.');
    return String(id);
  };
  const migrationOf = async (req: express.Request) => {
    const id = String(req.params.id || '');
    if (!/^[0-9a-f-]{36}$/i.test(id)) throw new Refused(404, 'Import not found.');
    const m = must<any>(await db().from('migrations').select('*').eq('id', id).eq('workshop_id', workshopId(req)).maybeSingle());
    if (!m) throw new Refused(404, 'Import not found.');
    return m;
  };
  const emailOf = async (id: string) => must<any>(await db().from('profiles').select('email, name').eq('id', id).maybeSingle());
  const setMigration = async (id: string, patch: Record<string, any>) => must(await db().from('migrations').update(patch).eq('id', id));
  const filesOf = (id: string) => every(() => db().from('migration_files').select('*').eq('migration_id', id).order('original_name').order('sheet_name'));
  const fileView = (f: any) => ({ id: f.id, name: f.original_name, sheet: f.sheet_name, category: f.detected_category, rows: f.row_count, headers: f.headers, samples: f.samples,
    mapping: f.mapping, missing: f.detected_category === 'ignore' ? [] : missingRequired(f.detected_category, f.mapping) });

  async function download(path: string): Promise<Uint8Array> {
    const { data, error } = await db().storage.from(BUCKET).download(path);
    if (error || !data) throw new Refused(400, 'That upload didn’t arrive. Please add the file again.');
    return new Uint8Array(await data.arrayBuffer());
  }
  const sheetsOf = async (path: string, name: string): Promise<Sheet[]> => {
    const bytes = await download(path);
    try { return readUpload(name, bytes); }
    catch (e) { throw new Refused(400, e instanceof Error && /CSV|Excel|zip/.test(e.message) ? e.message : `${name} couldn’t be read. Export it again and upload the new copy.`); }
  };

  // ── Start, list, read ──
  app.get('/api/mechanic/import', route('import', async (req, res) => {
    const list = must<any[]>(await db().from('migrations').select('id, status, range_start, range_end, stats, error, created_at, completed_at, rolled_back_at').eq('workshop_id', workshopId(req)).order('created_at', { ascending: false }).limit(20));
    res.json({ imports: list, fields: FIELDS, required: REQUIRED });
  }));

  app.post('/api/mechanic/import', route('import', async (req, res) => {
    const start = isoDate(req.body?.rangeStart), end = isoDate(req.body?.rangeEnd);
    if (start && end && start > end) throw new Refused(400, 'The start date is after the end date.');
    const m = must<any>(await db().from('migrations').insert({ workshop_id: workshopId(req), created_by: workshopId(req), source: SOURCE, range_start: start, range_end: end }).select('*').single());
    res.json({ import: m });
  }));

  app.get('/api/mechanic/import/:id', route('import', async (req, res) => {
    const m = await migrationOf(req);
    res.json({ import: m, files: (await filesOf(m.id)).map(fileView) });
  }));

  // Instructions to run the export later, at the desk, and an optional reminder tomorrow.
  app.post('/api/mechanic/import/:id/instructions', route('import', async (req, res) => {
    const m = await migrationOf(req);
    if (req.body?.remind) await setMigration(m.id, { remind_at: new Date(Date.now() + DAY).toISOString() });
    if (req.body?.email) {
      if (m.stats?.instructionsSentAt && Date.now() - Date.parse(m.stats.instructionsSentAt) < 60_000) throw new Refused(429, 'Just sent. Check your inbox.');
      const who = await emailOf(workshopId(req));
      await sendEmail(who.email, 'Your MechanicDesk export steps', 'Export your data from MechanicDesk', steps(m));
      await setMigration(m.id, { stats: { ...m.stats, instructionsSentAt: new Date().toISOString() } });
    }
    res.json({ success: true });
  }));

  const steps = (m: any) => [
    '1. Log in to MechanicDesk on a computer.',
    '2. Go to Settings → Data Export/Import and choose the Export tab.',
    '3. Tick Customers, Vehicles, Jobs, Quotes, Invoices, Inventory and Job Types (or All).',
    '4. Choose CSV.',
    m.range_start ? `5. In “Export from Date”, enter <strong>${esc(nzDay(m.range_start))}</strong>.` : '5. Leave “Export from Date” empty to get everything.',
    '6. Enter your MechanicDesk password and click Export.',
    '7. When MechanicDesk emails you, download the files from “Current Export Request”. They’re deleted after 30 days.',
    '8. Back in Torqued, go to Import and drop the files (or the whole zip) in.',
  ];

  // ── Upload ──
  app.post('/api/mechanic/import/:id/upload-url', route('import', async (req, res) => {
    const m = await migrationOf(req);
    if (['importing', 'completed', 'rolled_back'].includes(m.status)) throw new Refused(409, 'Start a new import to add more files.');
    const name = String(req.body?.name || '').replace(/[^\w .()-]/g, '_').slice(-120);
    if (!/\.(csv|xlsx|xls|zip)$/i.test(name)) throw new Refused(400, 'Upload CSV, Excel or zip files.');
    if (!(Number(req.body?.size) > 0 && Number(req.body.size) <= MAX_BYTES)) throw new Refused(400, 'That file is larger than 200 MB.');
    const path = `${m.workshop_id}/${m.id}/raw/${crypto.randomUUID()}-${name}`;
    const { data, error } = await db().storage.from(BUCKET).createSignedUploadUrl(path);
    if (error || !data) throw new Refused(503, 'Uploads aren’t set up yet (database migration 088 creates the storage bucket).');
    res.json({ path, token: data.token });
  }));

  app.post('/api/mechanic/import/:id/files', route('import', async (req, res) => {
    const m = await migrationOf(req);
    if (['importing', 'completed', 'rolled_back'].includes(m.status)) throw new Refused(409, 'Start a new import to add more files.');
    const path = String(req.body?.path || '');
    if (!path.startsWith(`${m.workshop_id}/${m.id}/raw/`) || path.includes('..')) throw new Refused(400, 'Unknown upload.');
    const name = String(req.body?.name || '').slice(-160);
    const sheets = await sheetsOf(path, name);
    if (!sheets.length) throw new Refused(400, `${name} has no rows in it.`);
    const signatures = [...new Set(sheets.map(s => headerSignature(s.headers)))];
    const known = must<any[]>(await db().from('migration_column_maps').select('category, header_signature, mapping, confirmed_count').eq('source', SOURCE).in('header_signature', signatures));
    const rows = sheets.map(s => {
      const signature = headerSignature(s.headers);
      const detected = detectCategory(s.name, s.headers);
      const saved = known.filter(k => k.header_signature === signature).sort((a, b) => b.confirmed_count - a.confirmed_count)
        .find(k => detected === 'ignore' || k.category === detected);
      const category = detected === 'ignore' && saved ? saved.category : detected;
      const mapping: Mapping = category === 'ignore' ? {} : { ...autoMap(s.headers, category as Category), ...onlyHeaders(saved?.mapping, s.headers, category as Category) };
      return { migration_id: m.id, storage_path: path, original_name: name, sheet_name: s.name, detected_category: category, row_count: s.rows.length,
        header_signature: signature, headers: s.headers, samples: s.rows.slice(0, 3), mapping };
    });
    must(await db().from('migration_files').delete().eq('migration_id', m.id).eq('original_name', name));   // the same file again replaces it
    must(await db().from('migration_files').insert(rows));
    await setMigration(m.id, { status: 'uploaded' });
    res.json({ files: (await filesOf(m.id)).map(fileView) });
  }));

  app.post('/api/mechanic/import/:id/remove-file', route('import', async (req, res) => {
    const m = await migrationOf(req);
    if (['importing', 'completed', 'rolled_back'].includes(m.status)) throw new Refused(409, 'This import has already run.');
    const f = must<any>(await db().from('migration_files').select('storage_path, original_name').eq('migration_id', m.id).eq('id', String(req.body?.fileId)).maybeSingle());
    if (f) {
      await db().storage.from(BUCKET).remove([f.storage_path]);
      must(await db().from('migration_files').delete().eq('migration_id', m.id).eq('storage_path', f.storage_path));
    }
    res.json({ files: (await filesOf(m.id)).map(fileView) });
  }));

  const onlyHeaders = (mapping: any, headers: string[], category: Category): Mapping =>
    Object.fromEntries(Object.entries(mapping || {}).filter(([field, header]) =>
      FIELDS[category].some(s => s.field === field) && headers.includes(header as string))) as Mapping;

  // ── What's already there ──
  async function existing(workshop: string, category: Category, records: Rec[]) {
    const t = TARGET[category];
    const rows = await every(() => db().from(t.table).select('*').eq(t.owner, workshop).order('id'));
    const bySource = new Map(rows.filter(r => r.source === SOURCE && r.source_external_id).map(r => [String(r.source_external_id), r]));
    const people = customerIndex<Person & { row: any }>();
    const other = new Map<string, any>();
    for (const r of rows) {
      if (category === 'customers') people.add({ ...r, row: r });
      if (category === 'vehicles') { if (r.vin) other.set(`vin:${r.vin}`, r); if (r.rego) other.set(`rego:${r.rego}`, r); }
      if (category === 'inventory' || category === 'job_types') { if (r.sku) other.set(`sku:${r.sku.toLowerCase()}`, r); other.set(`name:${nameKey(r.name)}`, r); }
    }
    const match = (rec: Rec): any => bySource.get(rec.key)
      || (category === 'customers' ? people.find(rec.data).match?.row : undefined)
      || (category === 'vehicles' ? other.get(`vin:${rec.data.vin}`) || other.get(`rego:${rec.data.rego}`) : undefined)
      || (category === 'inventory' || category === 'job_types' ? (rec.data.sku && other.get(`sku:${rec.data.sku.toLowerCase()}`)) || other.get(`name:${nameKey(rec.data.name)}`) : undefined);
    return new Map(records.map(r => [r.key, match(r)] as const).filter(([, v]) => v));
  }

  // ── Preview ──
  app.post('/api/mechanic/import/:id/preview', route('import', async (req, res) => {
    const m = await migrationOf(req);
    if (['importing', 'completed', 'rolled_back'].includes(m.status)) throw new Refused(409, 'This import has already run.');
    const chosen = new Map<string, { category: string; mapping: Mapping }>((Array.isArray(req.body?.files) ? req.body.files : []).map((f: any) => [String(f.id), f]));
    const files = await filesOf(m.id);
    const cache = new Map<string, Sheet[]>();
    const tables: Table[] = [];
    for (const f of files) {
      const pick = chosen.get(f.id);
      const category = (pick?.category ?? f.detected_category) as Category | 'ignore';
      if (category === 'ignore') { must(await db().from('migration_files').update({ detected_category: 'ignore' }).eq('id', f.id)); continue; }
      if (!CATEGORIES.includes(category)) throw new Refused(400, 'Unknown file type.');
      const mapping = onlyHeaders(pick?.mapping ?? f.mapping, f.headers, category);
      const missing = missingRequired(category, mapping);
      if (missing.length) throw new Refused(400, `${f.sheet_name}: choose a column for ${missing.map(g => g.map(x => FIELDS[category].find(s => s.field === x)!.label).join(' or ')).join(', and ')}.`);
      if (!cache.has(f.storage_path)) cache.set(f.storage_path, await sheetsOf(f.storage_path, f.original_name));
      const sheet = cache.get(f.storage_path)!.find(s => s.name === f.sheet_name);
      if (!sheet) throw new Refused(400, `${f.sheet_name} has changed since it was uploaded. Upload it again.`);
      tables.push({ category, headers: sheet.headers, rows: sheet.rows, mapping });
      must(await db().from('migration_files').update({ detected_category: category, mapping }).eq('id', f.id));
      // Remember these column names for the next workshop with the same layout.
      const key = { source: SOURCE, category, header_signature: f.header_signature };
      const prior = must<any>(await db().from('migration_column_maps').select('confirmed_count').match(key).maybeSingle());
      must(await db().from('migration_column_maps').upsert({ ...key, mapping, confirmed_count: (prior?.confirmed_count || 0) + 1 }, { onConflict: 'source,category,header_signature' }));
    }
    if (!tables.length) throw new Refused(400, 'Add at least one file to import.');

    const plan = planImport(tables, { start: m.range_start, end: m.range_end });
    must(await db().from('migration_staging_rows').delete().eq('migration_id', m.id));
    let merged = 0;
    for (const category of CATEGORIES) {
      const records = plan.records.filter(r => r.category === category);
      if (!records.length) continue;
      merged += (await existing(m.workshop_id, category, records)).size;
      for (const [n, batch] of chunks(records, BATCH).entries()) {
        must(await db().from('migration_staging_rows').insert(batch.map((r, i) => ({ migration_id: m.id, category, seq: n * BATCH + i,
          source_row_number: r.row, source_key: r.key, normalised: r.data, links: r.links, warnings: r.warnings }))));
      }
    }

    // Five cars, history first, so the workshop can check them against MechanicDesk.
    const history = plan.records.filter(r => r.category === 'jobs' || r.category === 'invoices' || r.category === 'quotes');
    const shuffled = plan.records.filter(r => r.category === 'vehicles').map(v => ({ v, n: history.filter(h => h.links.vehicle === v.key).length, at: Math.random() }))
      .sort((a, b) => Number(b.n > 0) - Number(a.n > 0) || a.at - b.at).slice(0, 5);
    const samples = shuffled.map(({ v }) => ({
      rego: v.data.rego || v.data.vin, vehicle: [v.data.year, v.data.make, v.data.model].filter(Boolean).join(' '),
      owner: plan.records.find(r => r.category === 'customers' && r.key === v.links.customer)?.data.name || null,
      history: history.filter(h => h.links.vehicle === v.key)
        .map(h => ({ type: h.category.slice(0, -1), number: h.data.number, date: h.data.issued_on || h.data.date_in, description: h.data.description, total_cents: h.data.total_cents ?? null }))
        .sort((a, b) => String(b.date || '').localeCompare(String(a.date || ''))),
    }));
    const stats = { ...m.stats, counts: plan.counts, outsideRange: plan.outsideRange, merged, warnings: plan.warnings, problems: plan.problems.slice(0, 5000), progress: null };
    await setMigration(m.id, { status: 'validated', stats, error: null });
    res.json({ counts: plan.counts, outsideRange: plan.outsideRange, merged, warnings: plan.warnings, samples });
  }));

  app.get('/api/mechanic/import/:id/problems.csv', route('import', async (req, res) => {
    const m = await migrationOf(req);
    const cell = (v: unknown) => `"${String(v ?? '').replace(/^[=+\-@]/, '\'$&').replace(/"/g, '""')}"`;
    res.type('text/csv').attachment('import-warnings.csv')
      .send(['File type,Row,Problem', ...(m.stats?.problems || []).map((p: any) => [cell(p.category), p.row, cell(p.label)].join(','))].join('\n'));
  }));

  // ── Import ──
  app.post('/api/mechanic/import/:id/commit', route('import', async (req, res) => {
    const m = await migrationOf(req);
    if (m.status === 'completed') return res.json({ done: true });
    if (req.body?.authorised !== true) throw new Refused(400, 'Confirm you’re authorised to transfer this customer data.');
    const who = await emailOf(m.workshop_id);
    const stale = new Date(Date.now() - 90_000).toISOString();
    // Only one run at a time; a run that stopped without finishing can be picked up again.
    const claimed = must<any[]>(await db().from('migrations')
      .update({ status: 'importing', heartbeat_at: new Date().toISOString(), error: null, authorised_at: m.authorised_at || new Date().toISOString(), authorised_by_email: m.authorised_by_email || who.email })
      .eq('id', m.id).or(`status.in.(validated,failed),heartbeat_at.lt."${stale}"`).select('id'));
    if (!claimed.length) throw new Refused(409, m.status === 'importing' ? 'This import is already running.' : 'Check the preview again before importing.');
    try {
      const done = await run(m, Date.now() + 240_000);
      if (!done) await setMigration(m.id, { status: 'validated', heartbeat_at: null });   // the page calls again to carry on
      else {
        await setMigration(m.id, { status: 'completed', completed_at: new Date().toISOString(), heartbeat_at: null, remind_at: null });
        const counts = m.stats?.counts || {};
        await sendEmail(who.email, 'Your MechanicDesk import is finished', 'Your data is in Torqued', [
          `${counts.customers || 0} customers, ${counts.vehicles || 0} vehicles, ${counts.jobs || 0} jobs and ${counts.invoices || 0} invoices were imported.`,
          `If something looks wrong, you can undo the whole import from the Import page for ${UNDO_DAYS} days.`,
        ]).catch(e => console.warn('[import] completion email failed:', e.message));
      }
      res.json({ done });
    } catch (e) {
      await setMigration(m.id, { status: 'failed', heartbeat_at: null, error: 'The import stopped part way. Retry it, or undo what was imported.' });
      throw e;
    }
  }));

  /** Staging → live, in dependency order. Safe to run again: anything already imported is found, not duplicated. */
  async function run(m: any, deadline: number): Promise<boolean> {
    const staged = await every(() => db().from('migration_staging_rows').select('*').eq('migration_id', m.id).order('category').order('seq'));
    if (!staged.length) throw new Error('nothing staged');
    const ids = new Map<string, string>(staged.filter(s => s.target_id).map(s => [`${s.category}:${s.source_key}`, s.target_id]));
    let done = staged.filter(s => s.target_id).length;
    for (const category of CATEGORIES) {
      const todo = staged.filter(s => s.category === category && !s.target_id).sort((a, b) => a.seq - b.seq);
      if (!todo.length) continue;
      const t = TARGET[category];
      const found = await existing(m.workshop_id, category, todo.map(s => ({ category, row: s.source_row_number, key: s.source_key, data: s.normalised, links: s.links, warnings: [] })));
      for (const batch of chunks(todo, BATCH)) {
        if (Date.now() > deadline) return false;
        const inserts: any[] = [];
        for (const s of batch) {
          const values: Record<string, any> = Object.fromEntries(t.fields.map(f => [f, s.normalised[f] ?? null]));
          for (const link of t.links) values[`${link}_id`] = ids.get(`${LINK_CATEGORY[link]}:${s.links[link]}`) ?? null;
          const prior = found.get(s.source_key);
          if (prior) {   // never overwrite what's there; fill blanks only
            const fill = Object.fromEntries(Object.entries(values).filter(([k, v]) => !blank(v) && blank(prior[k])));
            if (Object.keys(fill).length) {
              must(await db().from(t.table).update(fill).eq('id', prior.id).eq(t.owner, m.workshop_id));
              Object.assign(prior, fill);
              if (prior.migration_id !== m.id) s.filled = fill;
            }
            s.target_id = prior.id;
          } else {
            if (category === 'inventory') { values.quantity ??= 0; values.unit_price ??= 0; }
            if (category === 'customers') values.account_type ??= 'individual';
            s.target_id = crypto.randomUUID(); s.created_target = true;
            const row = { id: s.target_id, [t.owner]: m.workshop_id, source: SOURCE, source_external_id: s.source_key, migration_id: m.id, ...values };
            inserts.push(row);
            found.set(s.source_key, row);
          }
          ids.set(`${category}:${s.source_key}`, s.target_id);
        }
        if (inserts.length) must(await db().from(t.table).insert(inserts));
        must(await db().from('migration_staging_rows').upsert(batch, { onConflict: 'id' }));
        done += batch.length;
        await setMigration(m.id, { heartbeat_at: new Date().toISOString(), stats: { ...m.stats, progress: { done, total: staged.length } } });
      }
    }
    return true;
  }

  // ── Undo ──
  app.post('/api/mechanic/import/:id/rollback', route('import', async (req, res) => {
    const m = await migrationOf(req);
    if (!['completed', 'failed', 'validated'].includes(m.status)) throw new Refused(409, m.status === 'importing' ? 'Wait for the import to finish first.' : 'There’s nothing to undo.');
    if (m.completed_at && Date.now() - Date.parse(m.completed_at) > UNDO_DAYS * DAY) throw new Refused(409, `Imports can only be undone for ${UNDO_DAYS} days.`);
    const newer = must<any[]>(await db().from('migrations').select('id').eq('workshop_id', m.workshop_id).in('status', ['completed', 'importing', 'failed']).gt('created_at', m.created_at).limit(1));
    if (newer.length) throw new Refused(409, 'A newer import builds on this one. Undo that one first.');
    for (const category of [...CATEGORIES].reverse()) {
      const t = TARGET[category];
      must(await db().from(t.table).delete().eq(t.owner, m.workshop_id).eq('migration_id', m.id));
    }
    // Blanks filled on records that were already there go back to blank, unless edited since.
    const filled = await every(() => db().from('migration_staging_rows').select('id, category, target_id, filled').eq('migration_id', m.id).not('filled', 'is', null).order('id'));
    for (const s of filled) {
      const t = TARGET[s.category as Category];
      for (const [field, value] of Object.entries(s.filled || {})) {
        must(await db().from(t.table).update({ [field]: null }).eq('id', s.target_id).eq(t.owner, m.workshop_id).eq(field, value));
      }
    }
    must(await db().from('migration_staging_rows').delete().eq('migration_id', m.id));
    await setMigration(m.id, { status: 'rolled_back', rolled_back_at: new Date().toISOString(), heartbeat_at: null, error: null });
    res.json({ success: true });
  }));

  // ── Imported records ──
  app.get('/api/mechanic/records', route('records', async (req, res) => {
    const w = workshopId(req);
    const q = String(req.query.q || '').replace(/[^\p{L}\p{N} @.+-]/gu, '').trim().slice(0, 60);
    const plate = q.replace(/[^a-z0-9]/gi, '').toUpperCase();
    let found = db().from('workshop_customers').select('*').eq('workshop_id', w).order('name').limit(30);
    const owners = plate.length >= 3 ? must<any[]>(await db().from('workshop_vehicles').select('customer_id').eq('workshop_id', w).ilike('rego', `%${plate}%`).limit(30)).map(v => v.customer_id).filter(Boolean) : [];
    if (q) {
      const digits = q.replace(/\D/g, '').replace(/^0/, '');
      found = found.or([`name.ilike."%${q}%"`, `company.ilike."%${q}%"`, `email.ilike."%${q}%"`, ...(digits.length >= 5 ? [`phone.ilike."%${digits}%"`] : []),
        ...(owners.length ? [`id.in.(${owners.join(',')})`] : [])].join(','));
    }
    const customers = must<any[]>(await found);
    const vehicles = customers.length ? must<any[]>(await db().from('workshop_vehicles').select('*').eq('workshop_id', w).in('customer_id', customers.map(c => c.id))) : [];
    const loose = plate.length >= 3 ? must<any[]>(await db().from('workshop_vehicles').select('*').eq('workshop_id', w).is('customer_id', null).ilike('rego', `%${plate}%`).limit(10)) : [];
    res.json({ customers: customers.map(c => ({ ...c, vehicles: vehicles.filter(v => v.customer_id === c.id) })), unowned: loose });
  }));

  app.get('/api/mechanic/records/vehicle', route('records', async (req, res) => {
    const w = workshopId(req);
    const plate = String(req.query.rego || '').replace(/[^a-z0-9]/gi, '').toUpperCase();
    if (!plate) return res.json({ vehicle: null, history: [] });
    const vehicles = must<any[]>(await db().from('workshop_vehicles').select('*').eq('workshop_id', w).eq('rego', plate));
    const of = (table: string) => every(() => db().from(table).select('*').eq('workshop_id', w).eq('rego', plate).order('id'));
    const [jobs, invoices, quotes] = await Promise.all([of('workshop_jobs'), of('workshop_invoices'), of('workshop_quotes')]);
    const lines: any[] = [];
    for (const batch of chunks(invoices.map(i => i.id), 200)) lines.push(...must<any[]>(await db().from('workshop_line_items').select('invoice_id, description, qty, total_cents').in('invoice_id', batch)));
    const history = [
      ...jobs.map(j => ({ type: 'Job', number: j.number, date: j.date_in, description: j.description, status: j.status, odometer: j.odometer, total_cents: null, lines: [] })),
      ...invoices.map(i => ({ type: 'Invoice', number: i.number, date: i.issued_on, description: i.description, status: i.paid_status, odometer: null, total_cents: i.total_cents, lines: lines.filter(l => l.invoice_id === i.id) })),
      ...quotes.map(q => ({ type: 'Quote', number: q.number, date: q.issued_on, description: q.description, status: q.status, odometer: null, total_cents: q.total_cents, lines: [] })),
    ].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    res.json({ vehicle: vehicles[0] || null, history });
  }));

  app.post('/api/mechanic/records/customer', route('records', async (req, res) => {
    const b = req.body || {};
    const patch: Record<string, any> = {};
    if (['individual', 'business'].includes(b.account_type)) patch.account_type = b.account_type;
    if (typeof b.on_account === 'boolean') patch.on_account = b.on_account;
    if (b.default_discount_pct !== undefined) {
      const pct = b.default_discount_pct === '' || b.default_discount_pct === null ? null : Number(b.default_discount_pct);
      if (pct !== null && !(pct >= 0 && pct <= 100)) throw new Refused(400, 'A discount is between 0 and 100%.');
      patch.default_discount_pct = pct;
    }
    if (!Object.keys(patch).length) throw new Refused(400, 'Nothing to change.');
    const saved = must<any[]>(await db().from('workshop_customers').update(patch).eq('workshop_id', workshopId(req)).eq('id', String(b.id)).select('id'));
    if (!saved.length) throw new Refused(404, 'Customer not found.');
    res.json({ success: true });
  }));

  // ── Daily: reminders, and deleting uploads 30 days after an import ──
  return async function importHousekeeping() {
    const now = new Date().toISOString();
    const due = must<any[]>(await db().from('migrations').select('*').lte('remind_at', now).in('status', ['draft', 'uploaded', 'validated']));
    for (const m of due) {
      await setMigration(m.id, { remind_at: null });
      const who = await emailOf(m.workshop_id);
      if (who?.email) await sendEmail(who.email, 'Ready to finish your Torqued import?', 'Finish moving your data across', steps(m));
    }
    const old = must<any[]>(await db().from('migrations').select('id').is('purged_at', null).lt('created_at', new Date(Date.now() - KEEP_DAYS * DAY).toISOString()).neq('status', 'importing'));
    for (const m of old) {
      const files = must<any[]>(await db().from('migration_files').select('storage_path').eq('migration_id', m.id));
      if (files.length) await db().storage.from(BUCKET).remove([...new Set(files.map(f => f.storage_path))]);
      must(await db().from('migration_files').delete().eq('migration_id', m.id));
      must(await db().from('migration_staging_rows').delete().eq('migration_id', m.id));
      await setMigration(m.id, { purged_at: now });
    }
    return { reminders: due.length, purged: old.length };
  };
}
