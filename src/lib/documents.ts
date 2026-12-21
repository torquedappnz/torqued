// The one quote and invoice layout, used by the server (emailed and downloaded invoices) and by
// the workshop's quote editor. Columns wrap inside their own width, so a long address or email
// can't run into the next one.
import type { jsPDF } from 'jspdf';

export interface DocItem { label: string; amount: number; sub?: { label: string; amount?: number }[] }
export interface DocumentInput {
  title: string;                       // 'TAX INVOICE' or 'SERVICE QUOTE'
  meta: [string, string][];            // reference, date, due date
  logo?: string | null;                // the workshop's own logo, as a data URL
  torquedLogo?: string | null;         // small at bottom left; at the top only when the workshop has no logo
  workshop: string[];                  // name first
  customerHeading?: string;
  customer: string[];
  vehicle: string[];
  itemsHeading: string;
  items: DocItem[];
  totals: [label: string, value: string, strong?: boolean][];
  stamp?: string | null;
  details?: { title: string; rows: [string, string][] }[];
  notes?: { title: string; text: string }[];
  codes?: { heading: string; image: string | null; text: string }[];   // at most two, side by side
  footer: string;
}

export const BOOK_HEADING = 'Book on your own terms with Torqued';
export const money = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(Number(n) || 0).toLocaleString('en-NZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const qrImageUrl = (link: string) => `https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(link)}`;
export const bookingLink = (mechanicId: string) => `https://torqued.site/customer?book=${encodeURIComponent(mechanicId)}`;
export const quoteLink = (bookingId: string) => `https://torqued.site/customer?quote=${encodeURIComponent(bookingId)}`;

/** The priced lines of a saved or unsaved quote. A priced job keeps its breakdown under it. */
export function quoteItemLines(qi: any): DocItem[] {
  if (!qi || typeof qi !== 'object') return [];
  const num = (v: any) => Number(v) || 0;
  const round = (n: number) => Math.round(n * 100) / 100;
  const services: any[] = (Array.isArray(qi.services) ? qi.services : []).filter((s: any) => s?.name);
  const parts: any[] = (Array.isArray(qi.parts) ? qi.parts : []).filter((p: any) => p?.name);
  // Amounts are shown under a job only when they add up to it; otherwise just what it includes.
  const sub = (lines: any[] | undefined, total: number) => {
    if (!lines?.length) return undefined;
    const adds = Math.abs(lines.reduce((t, l) => t + num(l.amount), 0) - total) < 0.005;
    return lines.map(l => ({ label: String(l.label), ...(adds ? { amount: num(l.amount) } : {}) }));
  };
  const items: DocItem[] = parts.length
    ? parts.map(p => {
      const qty = num(p.qty) || 1, amount = round(qty * num(p.unitPrice));
      return { label: `${p.name}${qty !== 1 ? `  x${qty}` : ''}`, amount, sub: sub(p.lines?.length ? p.lines : services.find(s => s.name === p.name)?.lines, amount) };
    })
    : services.map(s => ({ label: String(s.name), amount: num(s.total), sub: sub(s.lines, num(s.total)) }));
  const hours = num(qi.labourHours), rate = num(qi.labourRate);
  if (hours * rate > 0) items.push({ label: `Labour (${hours} hr${hours === 1 ? '' : 's'} at ${money(rate)})`, amount: round(hours * rate) });
  for (const o of Array.isArray(qi.other) ? qi.other : []) if (o?.name || o?.label) items.push({ label: String(o.name || o.label), amount: num(o.amount) });
  if (num(qi.shopFee) > 0) items.push({ label: 'Workshop fee (freight, sundries and consumables)', amount: num(qi.shopFee) });
  if (num(qi.discount) > 0) items.push({ label: 'Discount', amount: -num(qi.discount) });
  return items;
}

// The built-in PDF fonts have no macrons.
const plain = (s: unknown) => String(s ?? '').normalize('NFD').replace(/\u0304/g, '').normalize('NFC');

const INK = [21, 4, 2] as const, RED = [255, 24, 0] as const, GREY = [110, 110, 110] as const, RULE = [226, 232, 240] as const;

export function renderDocument(doc: jsPDF, d: DocumentInput): jsPDF {
  const font = (style: 'normal' | 'bold', size: number, colour: readonly [number, number, number] = INK) => {
    doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(colour[0], colour[1], colour[2]);
  };
  const wrap = (s: unknown, width: number): string[] => doc.splitTextToSize(plain(s), width);
  const rule = (y: number) => { doc.setDrawColor(RULE[0], RULE[1], RULE[2]); doc.line(15, y, 195, y); };

  // ── Header ──
  const place = (image: string) => {
    const p = doc.getImageProperties(image);
    const scale = Math.min(55 / p.width, 20 / p.height);
    doc.addImage(image, p.fileType, 15, 8 + (20 - p.height * scale) / 2, p.width * scale, p.height * scale, undefined, 'FAST');
  };
  let logoDrawn = false, ownLogo = false;
  for (const image of [d.logo, d.torquedLogo]) {
    if (logoDrawn || !image) continue;
    try { place(image); logoDrawn = true; ownLogo = image === d.logo; } catch { /* a file the PDF can't read: try the next */ }
  }
  if (!logoDrawn) { font('bold', 15); doc.text(wrap(d.workshop[0], 90)[0] || 'Workshop', 15, 20); }
  font('bold', 13); doc.text(d.title, 195, 13, { align: 'right' });
  font('normal', 8.5, GREY);
  d.meta.slice(0, 3).forEach(([k, v], i) => doc.text(plain(`${k}: ${v}`), 195, 19 + i * 4.5, { align: 'right' }));
  doc.setFillColor(RED[0], RED[1], RED[2]); doc.rect(0, 32, 210, 1.8, 'F');

  // ── Workshop, customer, vehicle ──
  const column = (heading: string, rows: string[], x: number, width: number) => {
    font('bold', 8.5, GREY); doc.text(heading, x, 42);
    font('normal', 9);
    let y = 47.5;
    for (const line of rows.filter(Boolean).flatMap(r => wrap(r, width))) { doc.text(line, x, y); y += 4.6; }
    return y;
  };
  let y = Math.max(
    column('WORKSHOP', d.workshop, 15, 66),
    column(d.customerHeading || 'CUSTOMER', d.customer, 87, 60),
    column('VEHICLE', d.vehicle, 153, 42),
  ) + 7;

  const room = (height: number) => { if (y + height > 278) { doc.addPage(); y = 18; } };
  const heading = (label: string) => { room(18); font('bold', 10, RED); doc.text(label, 15, y); rule(y + 2); y += 8.5; };

  // ── Lines ──
  heading(d.itemsHeading);
  for (const item of d.items) {
    font('normal', 9);
    const label = wrap(item.label, 145);
    room(label.length * 4.6 + 2);
    doc.text(label, 15, y);
    doc.text(money(item.amount), 195, y, { align: 'right' });
    y += label.length * 4.6 + 1.6;
    for (const s of item.sub || []) {
      font('normal', 8, GREY);
      const small = wrap(s.label, 135);
      room(small.length * 4);
      doc.text(small, 20, y);
      if (s.amount !== undefined) doc.text(money(s.amount), 172, y, { align: 'right' });
      y += small.length * 4 + 0.4;
    }
    if (item.sub?.length) y += 1.4;
  }

  // ── Totals ──
  room(d.totals.length * 6.5 + 14);
  rule(y); y += 6.5;
  for (const [label, value, strong] of d.totals) {
    if (strong) font('bold', 11.5, RED); else font('normal', 9, GREY);
    doc.text(plain(label), 120, y);
    if (!strong) font('normal', 9);
    doc.text(value, 195, y, { align: 'right' });
    y += strong ? 7.5 : 5.2;
  }
  if (d.stamp) { font('bold', 11, [16, 150, 105]); doc.text(d.stamp, 15, y - 7); }

  // ── Booking and payment ──
  for (const block of d.details || []) {
    if (!block.rows.length) continue;
    y += 4; heading(block.title);
    for (const [label, value] of block.rows) {
      font('normal', 9);
      const lines = wrap(value, 120);
      room(lines.length * 4.6 + 1);
      doc.text(lines, 195, y, { align: 'right' });
      font('normal', 9, GREY); doc.text(plain(label), 15, y);
      y += lines.length * 4.6 + 1.2;
    }
  }

  // ── Notes and the workshop's recommendations, above the booking code ──
  for (const note of d.notes || []) {
    if (!note.text?.trim()) continue;
    room(16); y += 4; font('bold', 9.5); doc.text(plain(note.title), 15, y); y += 5;
    for (const line of wrap(note.text.trim(), 178)) { room(4.6); font('normal', 9, [70, 70, 70]); doc.text(line, 15, y); y += 4.6; }
  }

  const codes = (d.codes || []).slice(0, 2);
  if (codes.length) {
    room(42); y += 6; rule(y); y += 5;
    const width = codes.length > 1 ? 90 : 180;
    codes.forEach((code, i) => {
      const left = 15 + i * width;
      if (code.image) { try { doc.addImage(code.image, 'PNG', left, y, 30, 30, undefined, 'FAST'); } catch { /* text still says where to go */ } }
      const x = left + (code.image ? 34 : 0), room_ = left + width - x - (codes.length > 1 ? 3 : 0);
      font('bold', codes.length > 1 ? 10 : 11);
      const title = wrap(code.heading, room_);
      doc.text(title, x, y + 9);
      font('normal', 9, GREY);
      doc.text(wrap(code.text, room_), x, y + 9 + title.length * 5 + 1);
    });
  }

  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    // Torqued's mark, faint, on a page that carries the workshop's own logo.
    let textAt = 15;
    if (ownLogo && d.torquedLogo) {
      try {
        const p = doc.getImageProperties(d.torquedLogo), w = 19, h = w * p.height / p.width;
        const faint = (opacity: number) => doc.setGState(new (doc as any).GState({ opacity }));
        faint(0.55);
        doc.addImage(d.torquedLogo, p.fileType, 15, 291.5 - h, w, h, 'torqued-mark', 'FAST');
        faint(1);
        textAt = 37;
      } catch { /* the footer text still names Torqued */ }
    }
    font('normal', 7.5, [150, 150, 150]);
    doc.text(plain(d.footer), textAt, 289);
    if (pages > 1) doc.text(`Page ${i} of ${pages}`, 195, 290, { align: 'right' });
  }
  return doc;
}
