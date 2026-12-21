// The pre-purchase inspection checklist: what the form asks, and the sheet printed for the floor.
// Excludes high-voltage battery testing by design.

export const CHECKLIST: { category: string; items: string[] }[] = [
  { category: 'Structural / Body', items: [
    'Panel alignment & gaps',
    'Paint overspray / filler (signs of prior repair)',
    'Underbody rust (critical in NZ)',
    'Chassis rail inspection',
    'Boot / firewall / engine bay (accident repair signs)',
  ]},
  { category: 'Drivetrain & Engine', items: [
    'Engine oil condition & level',
    'Coolant condition & level',
    'Brake fluid condition & level',
    'Transmission fluid',
    'Belts & hoses condition',
    'Leaks (oil / coolant / power steering)',
    'Cold start behaviour & idle quality',
    'Transmission shift quality (auto / manual)',
    'AWD / 4WD engagement (if applicable)',
  ]},
  { category: 'Brakes & Suspension', items: [
    'Brake pad thickness',
    'Brake rotor thickness',
    'Shock absorber condition',
    'Bushes, ball joints, wheel bearings, CV joints',
    'Steering rack play & boots',
  ]},
  { category: 'Tyres', items: [
    'Tread depth (front, rear & spare)',
    'Tyre age (DOT code)',
    'Uneven wear patterns (alignment / suspension)',
  ]},
  { category: 'Electrical & Safety', items: [
    'All exterior & interior lights',
    '12V battery health (load test — excludes HV battery)',
    'OBD-II live fault code scan',
    'A/C & heating function',
    'Windscreen wipers & washers',
  ]},
];

/** An inspection however it was booked: online, as a priced job on a quote, or typed in. */
export function isPpiJob(job: any): boolean {
  if ((job?.service_ids || []).includes('ppi')) return true;
  const qi = job?.quote_items;
  const named = /pre[\s-]?purchase|\bppi\b/i;
  return (qi?.parts || []).some((p: any) => p?.job === 'ppi' || named.test(p?.name || '')) || named.test(job?.description || '');
}

export interface ChecklistSheet {
  workshop: string; address?: string; phone?: string; logo?: string;
  customer: { name?: string; phone?: string; email?: string };
  vehicle: { description?: string; rego?: string; mileage?: string | number | null };
  ref?: string; when?: string;
  /** What's been saved so far, ticked on the sheet. */
  saved?: { category: string; item: string; status: string; note?: string }[];
  comments?: string;
}

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]!));
const RESULTS = ['Pass', 'Attention', 'Fail', 'N/A'];

/** An A4 page to print: customer and car at the top, a box to tick for each check, room to write. */
export function checklistHtml(s: ChecklistSheet): string {
  const done = new Map((s.saved || []).map(c => [`${c.category}::${c.item}`, c]));
  const field = (label: string, value?: unknown) => `<div class="f"><span>${label}</span><b>${esc(value)}</b></div>`;
  const rows = CHECKLIST.map(group => `<tr class="g"><th>${esc(group.category)}</th>${RESULTS.map(r => `<th class="c">${r}</th>`).join('')}<th>Notes</th></tr>` +
    group.items.map(item => {
      const c = done.get(`${group.category}::${item}`);
      // 'N/A' is also what an unanswered item is saved as, so it is only ticked when noted.
      const ticked = c && (c.status !== 'N/A' || c.note) ? c.status : '';
      return `<tr><td>${esc(item)}</td>${RESULTS.map(r => `<td class="c"><span class="box">${ticked === r ? '✓' : ''}</span></td>`).join('')}<td class="n">${esc(c?.note)}</td></tr>`;
    }).join('')).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>Inspection checklist — ${esc(s.vehicle.rego)}</title><style>
    @page { size: A4; margin: 11mm }
    body { font-family: Arial, Helvetica, sans-serif; color: #111; margin: 0 }
    header { display: flex; justify-content: space-between; align-items: center; gap: 12px; border-bottom: 3px solid #FF1800; padding-bottom: 8px }
    header img { max-height: 52px; max-width: 170px } h1 { font-size: 17px; margin: 0; text-align: right } .s { color: #555; font-size: 10.5px; margin-top: 2px }
    .who { display: grid; grid-template-columns: 1fr 1fr; gap: 0 22px; margin: 9px 0 }
    h2 { font-size: 10px; letter-spacing: .08em; text-transform: uppercase; color: #555; margin: 4px 0 2px }
    .f { display: flex; gap: 8px; border-bottom: 1px solid #bbb; padding: 4px 0 2px; font-size: 11.5px } .f span { color: #555; width: 76px; flex: none }
    table { border-collapse: collapse; width: 100% } th, td { border: 1px solid #bbb; padding: 3px 6px; font-size: 10.5px; text-align: left; vertical-align: middle }
    tr { page-break-inside: avoid } .g th { background: #f1f1f1; font-size: 9.5px; text-transform: uppercase; letter-spacing: .05em }
    .c { width: 44px; text-align: center } .box { display: inline-block; width: 12px; height: 12px; border: 1.3px solid #111; line-height: 12px; font-size: 11px; font-weight: bold }
    .n { width: 190px } .write { border: 1px solid #bbb; min-height: 74px; margin-top: 3px; padding: 6px; font-size: 11px; white-space: pre-wrap }
    .sign { display: flex; gap: 22px; margin-top: 14px; page-break-inside: avoid } .sign .f { flex: 1 }
  </style></head><body>
    <header>
      <div>${s.logo ? `<img src="${esc(s.logo)}" alt="">` : ''}<div class="s"><b>${esc(s.workshop)}</b>${[s.address, s.phone].filter(Boolean).map(v => `<br>${esc(v)}`).join('')}</div></div>
      <div><h1>Pre-Purchase Inspection Checklist</h1><div class="s" style="text-align:right">${[s.ref ? `Ref ${esc(s.ref)}` : '', esc(s.when)].filter(Boolean).join(' · ')}</div></div>
    </header>
    <div class="who">
      <div><h2>Customer</h2>${field('Name', s.customer.name)}${field('Phone', s.customer.phone)}${field('Email', s.customer.email)}</div>
      <div><h2>Vehicle</h2>${field('Car', s.vehicle.description)}${field('Rego', s.vehicle.rego)}${field('Odometer', s.vehicle.mileage ? `${Number(s.vehicle.mileage).toLocaleString('en-NZ')} km` : '')}${field('VIN', '')}</div>
    </div>
    <table><tbody>${rows}</tbody></table>
    <h2>Comments &amp; recommendations</h2><div class="write">${esc(s.comments)}</div>
    <div class="sign">${field('Inspector', '')}${field('Signature', '')}${field('Date', '')}</div>
    <div class="s">Does not include high-voltage (hybrid/EV) battery testing. A visual and functional assessment only.</div>
  </body></html>`;
}
