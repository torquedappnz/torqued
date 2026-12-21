// The Conditions of Cover: Torqued's policy wording, filled in from the rate card and, for a real policy,
// from the policy itself (the Certificate of Cover). Where the insurer's own details or a number are
// still to be decided, the text keeps its [square brackets], as in the sample template.
//
// This is a draft until a licensed insurer and its lawyers have approved it (see `sample`).
import { PLAN_NAME, endDate, paymentSchedule, premiumFor, type PayPlan, type Rates, type Term, type Tier } from './mbi.js';

export const WORDING_VERSION = 'v0.1';

export type Block =
  | { k: 'title'; text: string }
  | { k: 'banner'; bold: string; text: string }
  | { k: 'h2'; text: string }
  | { k: 'h3'; text: string }
  | { k: 'p'; text: string; bold?: string }
  | { k: 'bullets'; items: { bold?: string; text: string }[] }
  | { k: 'numbered'; items: { bold?: string; text: string }[] }
  | { k: 'table'; head: string[]; rows: string[][]; widths?: number[] };

export interface CocPolicy {
  number: string; holderName: string; holderEmail?: string | null; holderAddress?: string | null;
  car: string; rego: string; odometer?: number | null;
  tier: Tier; hybrid: boolean; excess: 250 | 500; term: Term; plan: PayPlan; premium: number;
  start?: string | null; end?: string | null; claimableFrom?: string | null;
}
export interface Underwriter { name?: string; legalName?: string; rating?: string; administrator?: string; complaints?: string; disputeScheme?: string; privacyUrl?: string }

const dollars = (n: number) => `$${Number(n).toLocaleString('en-NZ', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
const km = (n: number) => Number(n).toLocaleString('en-NZ');
const br = (v: unknown, label: string) => (String(v ?? '').trim() ? String(v).trim() : `[${label}]`);
const day = (iso?: string | null, label = 'Date') => iso ? new Date(`${iso}T00:00:00Z`).toLocaleDateString('en-NZ', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }) : `[${label}]`;

export function conditionsOfCover(o: { rates: Rates; underwriter?: Underwriter; policy?: CocPolicy | null; sample?: boolean }): Block[] {
  const { rates: R, policy: p } = o, u = o.underwriter || {};
  const sample = o.sample ?? !(u.legalName && p);
  const loadingPct = Math.round(R.monthlyLoading * 1000) / 10;
  const hybridPct = Math.round(R.hybridLoading * 1000) / 10;
  const term = (t: Term) => `${t} year${t > 1 ? 's' : ''}`;

  // Section 1: the Certificate of Cover
  const sched = p ? paymentSchedule(premiumFor({ tier: p.tier, hybrid: p.hybrid }, p.excess, p.term, R), p.plan) : null;
  const payment = !p || !sched ? '[Lump sum $ / Monthly $ x number of instalments]'
    : p.plan === 'lump' ? `Lump sum ${dollars(sched.total)}`
    : p.plan === 'monthly' ? `Monthly ${dollars(sched.today)} x ${sched.count} instalments`
    : `${p.plan === 'afterpay' ? 'Afterpay' : 'Klarna'}: ${sched.count} payments of ${dollars(sched.today)}, every fortnight`;
  const start = p?.start ?? null;
  const certificate: string[][] = [
    ['Policy number', p ? p.number : '[TQ-000000]'],
    ['Policyholder', p ? [p.holderName, p.holderAddress, p.holderEmail].filter(Boolean).join(', ') : '[Full name, address, email]'],
    ['Vehicle', p ? `${p.car}, registration ${p.rego}` : '[Year, make, model, registration, VIN]'],
    ['Odometer at start', p?.odometer ? `${km(p.odometer)} km` : '[ ] km'],
    ['Plan', p ? `${PLAN_NAME[p.tier]}${p.hybrid ? ' (hybrid)' : ''}` : '[Everyday / European & Turbo]'],
    ['Excess per claim', p ? dollars(p.excess) : '[$250 / $500]'],
    ['Term', p ? term(p.term) : '[1 / 2 / 3 years]'],
    ['Cover starts', p ? day(start, 'Date and time') : '[Date and time]'],
    ['Cover ends', p ? day(p.end ?? (start ? endDate(start, p.term) : null), 'Date and time') : '[Date and time]'],
    ['Waiting period ends', p ? `${day(p.claimableFrom, 'Date')} or ${p.odometer ? `${km(p.odometer + R.waitingKm)} km` : '[ ] km'}, whichever is later` : '[Date] or [ ] km, whichever is later'],
    ['Claim limit', `${dollars(p ? R.claimLimit[p.tier] : R.claimLimit[1])} per claim, ${R.termLimit > 0 ? dollars(R.termLimit) : '$[ ]'} over the term`],
    ['Payment', payment],
    ['Total you will pay', p ? `${dollars(sched!.total)} including GST and any levies` : '$[ ] including GST and any levies'],
    ['Policy wording version', WORDING_VERSION],
  ];

  // Section 2.3: price grid, lump sum then monthly
  const price = ([1, 2, 3] as Term[]).map(t => [term(t), ...([[1, 250], [1, 500], [2, 250], [2, 500]] as [Tier, 250 | 500][]).map(([tier, ex]) => {
    const x = premiumFor({ tier, hybrid: false }, ex, t, R);
    return `${dollars(x.total)} / ${dollars(x.monthlyTotal / (t * 12) > 0 ? x.perMonth : 0)}`;
  })]);

  const covered: string[][] = [
    ['Engine', 'Internal lubricated parts, cylinder head and head gasket, timing gears and chains, oil pump'],
    ['Transmission', 'Manual and automatic gearbox internals, torque converter, mechatronic and control units'],
    ['Drivetrain', 'Differential, transfer case, drive shafts, constant velocity joints'],
    ['Cooling', 'Water pump, thermostat, radiator, cooling fans'],
    ['Fuel', 'Fuel pump, injection pump, injectors'],
    ['Electrical', 'Alternator, starter motor, engine control unit, window motors, central locking'],
    ['Steering', 'Steering rack, power steering pump or motor'],
    ['Braking', 'Master cylinder, brake booster, ABS pump and control unit'],
    ['Air conditioning', 'Compressor, condenser, evaporator'],
    ['Forced induction (European & Turbo only)', 'Factory turbocharger, supercharger, intercooler, wastegate actuator'],
  ];

  const blocks: Block[] = [
    { k: 'title', text: 'Torqued Mechanical Breakdown Insurance: Conditions of Cover' },
  ];
  if (sample) blocks.push({ k: 'banner', bold: 'Sample template only. This is not an offer of insurance.', text: 'It has no effect until a licensed insurer has underwritten it and its lawyers have approved it. Items in [square brackets] are still to be decided.' });
  blocks.push(
    { k: 'p', text: 'This document is your policy wording. Read it with your Certificate of Cover, which shows your vehicle, plan, excess, term and price. Together with your application, they form your contract.' },
    { k: 'bullets', items: [
      { bold: 'Insurer:', text: `${br(u.legalName, 'Insurer legal name')}, a licensed insurer under the Insurance (Prudential Supervision) Act 2010. Financial strength rating: ${br(u.rating, 'rating and agency')}.` },
      { bold: 'Administrator:', text: `Torqued ${br(u.administrator, 'legal entity name and NZBN')}. Torqued arranges and administers this cover on the Insurer’s behalf. Torqued is not the insurer.` },
    ] },
    { k: 'p', text: 'In this document, “we” and “us” mean the Insurer, including Torqued when it acts for the Insurer. “You” means the policyholder named on the Certificate of Cover.' },

    { k: 'h2', text: '1. Certificate of Cover' },
    { k: 'table', head: ['Item', 'Your details'], rows: certificate, widths: [0.32, 0.68] },

    { k: 'h2', text: '2. Plans, excess, term and payment' },
    { k: 'h3', text: '2.1 Plans' },
    { k: 'table', head: ['', 'Everyday', 'European & Turbo'], widths: [0.2, 0.38, 0.42], rows: [
      ['Vehicles', 'Non-European makes with a naturally aspirated petrol engine', 'Any European make, and any vehicle with a factory turbocharger or supercharger, including turbo diesels'],
      ['Parts covered', 'Section 3', 'Section 3, plus factory turbocharger and supercharger'],
      ['Claim limit per claim', dollars(R.claimLimit[1]), dollars(R.claimLimit[2])],
      ['Age and distance at start', `Up to ${R.maxAge[1]} years and ${km(R.maxOdometer[1])} km`, `Up to ${R.maxAge[2]} years and ${km(R.maxOdometer[2])} km`],
    ] },
    { k: 'p', text: `Fully electric vehicles are not eligible under this wording. Hybrid vehicles are accepted on the plan that fits them, at a price ${hybridPct}% higher. [The Insurer is to confirm which hybrid system parts are covered.]` },
    { k: 'h3', text: '2.2 Excess' },
    { k: 'p', text: 'You choose a $250 or $500 excess when you buy. A $500 excess gives a lower price. You pay one excess for each approved claim. Faults caused by the same failed part count as one claim.' },
    { k: 'h3', text: '2.3 Price' },
    { k: 'p', text: 'Each cell shows the lump sum, then the monthly instalment.' },
    { k: 'table', head: ['Term', 'Everyday, $250', 'Everyday, $500', 'European & Turbo, $250', 'European & Turbo, $500'], rows: price, widths: [0.12, 0.2, 0.2, 0.24, 0.24] },
    { k: 'h3', text: '2.4 Monthly instalments' },
    { k: 'bullets', items: [
      { text: 'You can pay the whole term up front, or by monthly instalments over the term.' },
      { text: `Paying monthly costs ${loadingPct}% more in total than paying up front. Both totals are shown before you buy.` },
      { text: 'If a payment fails, we will tell you and give you [14] days to pay. Cover for new breakdowns is suspended after that until you catch up. We may cancel after [30] days, with written notice.' },
      { text: 'If we have approved a claim, the unpaid instalments for that policy year remain payable if you cancel.' },
    ] },

    { k: 'h2', text: '3. What is covered' },
    { k: 'p', text: 'We pay the reasonable cost of parts and labour to repair or replace a covered part that suffers a Breakdown during the term, after the waiting period, less your excess and up to your claim limit.' },
    { k: 'table', head: ['Group', 'Covered parts'], rows: covered, widths: [0.34, 0.66] },
    { k: 'p', text: 'A part not listed here is not covered. Seals and gaskets other than the head gasket are covered only when replaced as part of an approved repair.' },
    { k: 'p', text: 'We also pay up to $[250] towing for an approved claim.' },

    { k: 'h2', text: '4. What is not covered' },
    { k: 'p', bold: 'Wear and service items', text: '' },
    { k: 'bullets', items: [
      'Tyres, wheels and wheel alignment or balancing', 'Brake pads, shoes, discs and drums', 'Clutch friction plate and related wear parts',
      'Wiper blades, bulbs, fuses, 12 volt battery, spark plugs and glow plugs', 'Filters, fluids, lubricants and refrigerant, unless needed to complete an approved repair',
      'Drive belts, hoses, and timing belts due for scheduled replacement', 'Shock absorbers, bushes and exhaust parts that have worn or corroded',
      'Routine servicing, tuning, adjustments and WoF inspections or repairs',
    ].map(text => ({ text })) },
    { k: 'p', bold: 'Damage and causes', text: '' },
    { k: 'bullets', items: [
      'Faults that existed, or that you knew about, before cover started or during the waiting period',
      'Wear and tear, gradual loss of performance, carbon build-up, or a blocked diesel particulate filter',
      'Accident, impact, fire, theft, flood, water entry, corrosion, pests or weather', 'Wrong or contaminated fuel or fluids',
      'Continuing to drive after a warning light or overheating, where this caused further damage', 'Neglect, misuse, or towing above the manufacturer’s rating',
      'Modifications not approved by the manufacturer, including engine tuning', 'Racing, rallying, track days or off-road competition',
      'A tampered, replaced or incorrect odometer that you knew about',
    ].map(text => ({ text })) },
    { k: 'p', bold: 'Other costs', text: '' },
    { k: 'bullets', items: [
      'Body, paint, glass, trim and upholstery', 'Anything covered by a manufacturer’s warranty or recall',
      'Repairs done without our approval, except as set out in section 6.3', 'Loss of income, rental cars, travel and other indirect loss',
    ].map(text => ({ text })) },
    { k: 'p', text: 'This cover is additional to your rights under the Consumer Guarantees Act 1993 and does not replace or limit them.' },

    { k: 'h2', text: '5. Your obligations' },
    { k: 'h3', text: '5.1 Telling us the truth' },
    { k: 'p', text: 'Take reasonable care not to make a misrepresentation when you apply, renew or change your policy. Answer our questions honestly and accurately. If you do not, we may reduce or decline a claim or cancel the policy, as the law allows.' },
    { k: 'h3', text: '5.2 Private use only' },
    { k: 'p', text: 'This cover is not for vehicles used commercially. This includes rideshare, taxi, courier or food delivery, rental or hire, driving instruction, and vehicles owned by a motor trader. Driving to and from your usual workplace is private use.' },
    { k: 'h3', text: '5.3 Servicing' },
    { k: 'bullets', items: [
      { text: 'Service the vehicle according to the manufacturer’s service schedule, by distance or time, whichever comes first.' },
      { text: `We allow a grace of ${km(R.serviceGraceKm)} km or ${R.serviceGraceMonths} month${R.serviceGraceMonths === 1 ? '' : 's'}.` },
      { text: 'Use a qualified, GST registered workshop and the manufacturer’s grade of parts and fluids.' },
      { text: 'Keep invoices showing the date, odometer reading and work done. Torqued service records count.' },
      { text: 'If the last service is overdue at the start date, have it done within [30] days.' },
    ] },
    { k: 'h3', text: '5.4 Warrant of Fitness' },
    { k: 'p', text: 'The vehicle must hold a current WoF and registration when a Breakdown happens.' },
    { k: 'h3', text: '5.5 Looking after the vehicle' },
    { k: 'p', text: 'Stop driving as soon as it is safe if a warning light or fault could cause more damage.' },
    { k: 'p', text: 'If you miss an obligation in 5.3, 5.4 or 5.5, we will not use it to decline a claim where it did not cause or contribute to the loss.' },

    { k: 'h2', text: '6. Making a claim' },
    { k: 'h3', text: '6.1 Steps' },
    { k: 'numbered', items: [
      { bold: 'Lodge your claim', text: 'in Torqued. Describe the fault and attach any photos and service records.' },
      { bold: 'Pay the $99 inspection fee', text: 'and choose an inspection time with a Torqued workshop. We offer a time within [2] working days.' },
      { bold: 'Inspection.', text: 'Every claim starts with a diagnostic inspection. The mechanic diagnoses the fault, records the findings, and only then writes the quote. They send us a report and quote.' },
      { bold: 'Decision.', text: 'The Insurer approves, partly approves or declines within [5] working days of receiving everything it needs. We give reasons in writing.' },
      { bold: 'Book your repair.', text: 'If approved, we invite you to book. You pay your excess when you book.' },
      { bold: 'Repair and billing.', text: 'The workshop bills the Insurer for the approved amount through Torqued. You pay only your excess, plus any work you agreed to that is not covered or is above your limit. You are told these amounts before work starts.' },
    ] },
    { k: 'h3', text: '6.2 The inspection fee' },
    { k: 'bullets', items: [
      { text: 'The fee is separate from your excess.' },
      { text: 'It is not refunded if the claim is declined. [Option: if the claim is approved, it is credited against your excess.]' },
      { text: 'It is refunded in full if we cannot offer an inspection, or cancel it.' },
      { text: 'If the inspection needs dismantling beyond the fee, we ask for your agreement first and tell you who pays if the claim is declined.' },
    ] },
    { k: 'h3', text: '6.3 Urgent repairs and extra faults' },
    { k: 'p', text: 'Do not authorise repairs before we approve them. If you are stranded and cannot reach us, we will consider up to $[500] of necessary repairs, with invoices and the failed parts. If the workshop finds more faults, it must get approval before doing that work.' },
    { k: 'h3', text: '6.4 If you cancel a booking' },
    { k: 'p', text: 'Your excess is refunded if the repair does not go ahead. An approval is valid for [30] days.' },
    { k: 'h3', text: '6.5 Second opinion' },
    { k: 'p', text: 'You can ask us to review a decision, and you can give us a report from another qualified mechanic at your cost.' },

    { k: 'h2', text: '7. General conditions' },
    { k: 'h3', text: '7.1 Cancelling' },
    { k: 'bullets', items: [
      { bold: 'First 15 days:', text: 'cancel for a full refund if you have not made a claim.' },
      { bold: 'After 15 days:', text: 'cancel at any time in writing. If you have not had an approved claim, we refund the unused price, less a $[50] fee. Monthly payments stop, subject to 2.4.' },
      { bold: 'By us:', text: 'we may cancel for non-payment, fraud or serious breach, with written notice as the law requires. Any refund due is paid pro rata.' },
    ] },
    { k: 'h3', text: '7.2 Selling your vehicle' },
    { k: 'p', text: 'Cover can move to a private buyer with our written consent. Apply within 30 days of the sale.' },
    { k: 'h3', text: '7.3 Complaints' },
    { k: 'p', text: `Contact ${br(u.complaints, 'complaints email and phone')}. We acknowledge complaints within [2] working days. If we cannot resolve yours, you can go free of charge to ${br(u.disputeScheme, 'name of approved dispute resolution scheme')}.` },
    { k: 'h3', text: '7.4 Privacy' },
    { k: 'p', text: `We collect and share your vehicle, claim and contact information with the Insurer and inspecting workshops to run this policy, under the Privacy Act 2020. You can ask to see or correct it. See ${br(u.privacyUrl, 'privacy policy link')}.` },
    { k: 'h3', text: '7.5 Fraud and law' },
    { k: 'p', text: 'We may decline a fraudulent claim and cancel the policy. New Zealand law applies.' },

    { k: 'h2', text: '8. Definitions' },
    { k: 'table', head: ['Term', 'Meaning'], widths: [0.24, 0.76], rows: [
      ['Breakdown', 'The sudden and unforeseen failure of a covered part in normal use, so that it no longer does its job. It does not include wear and tear.'],
      ['Waiting period', `The first ${R.waitingDays} days and ${km(R.waitingKm)} km of cover, during which no claim is payable.`],
      ['Reasonable cost', 'The cost of parts and labour in line with standard repair times and market rates. Parts may be new, reconditioned or of equal quality.'],
      ['European make', 'A brand on the Insurer’s published list at the start date.'],
      ['Workshop', 'A repairer approved to work through Torqued.'],
    ] },
  );
  return blocks;
}
