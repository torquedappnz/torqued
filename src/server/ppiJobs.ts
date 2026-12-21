// A pre-purchase inspection the workshop starts itself has no booking. Completing one puts a job
// under Completed jobs, so it can be invoiced and paid like any other.
import crypto from 'crypto';
import { isPpiJob } from '../lib/ppiChecklist.js';

export const PPI_FEE = 199;

const nzWall = (d: Date) => {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .formatToParts(d).reduce((o: any, x) => ({ ...o, [x.type]: x.value }), {});
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
};
const open = (r: any) => isPpiJob(r) && !['cancelled', 'declined'].includes(r.status);
// From the inspection's random id, so linking it twice can't make two jobs.
const jobId = (ppiId: string) => 'CQPPI' + crypto.createHash('sha256').update(String(ppiId)).digest('hex').slice(0, 16).toUpperCase();

type Merge = (supabase: any, bookingId: string, meta: Record<string, any>) => Promise<unknown>;

/** The job this completed inspection belongs to: the booking it was done for, or a new one. */
export async function jobForInspection(supabase: any, ppi: any, merge: Merge, bookingId?: string): Promise<string | null> {
  if (!ppi?.rego || !ppi.mechanic_id) return null;
  const { data, error } = await supabase.from('bookings').select('id, status, service_ids, quote_items, vehicle_rego, description').eq('mechanic_id', ppi.mechanic_id).eq('vehicle_rego', ppi.rego);
  if (error) throw new Error(error.message);
  const rows = (data ?? []).filter(open);
  const job = rows.find((r: any) => r.id === bookingId)
    || rows.find((r: any) => r.quote_items?.meta?.ppiId === ppi.id)
    // A booked inspection still waiting for its report.
    || rows.find((r: any) => !r.quote_items?.meta?.ppiId && r.status !== 'completed');
  if (job) {
    if (job.quote_items?.meta?.ppiId !== ppi.id) await merge(supabase, job.id, { ppiId: ppi.id });
    return job.id;
  }
  const done = new Date(ppi.completed_at || ppi.created_at || Date.now());
  const id = jobId(ppi.id);
  const { error: failed } = await supabase.from('bookings').insert({
    id, mechanic_id: ppi.mechanic_id, vehicle_rego: ppi.rego, service_ids: ['ppi'], is_cold_quote: true,
    customer_name: ppi.customer_name || ppi.rego, email: ppi.customer_email || null,
    status: 'completed', payment_status: 'pending', completed_at: done.toISOString(), date: nzWall(done),
    mileage_out: ppi.mileage ?? null, total_price: 0, quoted_price: PPI_FEE,
    quote_items: {
      parts: [{ name: 'Pre-Purchase Inspection', qty: 1, unitPrice: PPI_FEE, job: 'ppi' }], labourHours: 0, labourRate: 0, shopFee: 0,
      meta: { channel: 'walk_in', createdAt: done.toISOString(), ppiId: ppi.id, paymentTerms: { require: 'on_collection', depositAmount: 0 } },
    },
  });
  if (failed && failed.code !== '23505') throw new Error(failed.message);
  return id;
}

/** Completed inspections with no job yet (saved before jobs were made for them). One per car per day. */
export async function linkInspections(supabase: any, mechanicId: string, merge: Merge): Promise<number> {
  const { data: done, error } = await supabase.from('ppi_inspections').select('*').eq('mechanic_id', mechanicId).eq('status', 'completed').order('completed_at', { ascending: false });
  if (error || !done?.length) return 0;
  const { data: rows } = await supabase.from('bookings').select('id, service_ids, quote_items, vehicle_rego, date, completed_at, description').eq('mechanic_id', mechanicId);
  const day = (v: any) => (v ? nzWall(new Date(v)).slice(0, 10) : '');
  const ppiRows = (rows ?? []).filter(isPpiJob);
  const linked = new Set(ppiRows.map((r: any) => r.quote_items?.meta?.ppiId).filter(Boolean));
  const covered = new Set(ppiRows.flatMap((r: any) => [r.completed_at, r.date].filter(Boolean).map(v => `${r.vehicle_rego}|${day(v)}`)));
  let made = 0;
  for (const ppi of done) {
    const key = `${ppi.rego}|${day(ppi.completed_at || ppi.created_at)}`;
    if (linked.has(ppi.id) || covered.has(key)) continue;
    covered.add(key);
    if (await jobForInspection(supabase, ppi, merge)) made++;
  }
  return made;
}
