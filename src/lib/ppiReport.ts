// The pre-purchase inspection report, from the saved inspection or the form as it stands.
import type { jsPDF } from 'jspdf';

export interface PpiItem { category: string; item: string; status: string; note?: string; noteType?: 'note' | 'recommendation' }
export interface PpiReportInput {
  workshop: string; address?: string; logo?: string | null;
  customerName?: string; customerEmail?: string;
  vehicle?: string; rego: string; mileage?: string | number | null; date?: string | null;
  checklist: PpiItem[]; comments?: string; recommendations?: string;
}

const COLOUR: Record<string, [number, number, number]> = { Pass: [16, 150, 105], Attention: [217, 119, 6], Fail: [255, 24, 0] };
const plain = (s: unknown) => String(s ?? '').normalize('NFD').replace(/\u0304/g, '').normalize('NFC');

export function renderPpiReport(doc: jsPDF, r: PpiReportInput): jsPDF {
  const font = (style: 'normal' | 'bold' | 'italic' | 'bolditalic', size: number, c: [number, number, number] = [21, 4, 2]) => {
    doc.setFont('helvetica', style); doc.setFontSize(size); doc.setTextColor(c[0], c[1], c[2]);
  };
  const wrap = (s: unknown, w: number): string[] => doc.splitTextToSize(plain(s), w);

  if (r.logo) {
    try {
      const p = doc.getImageProperties(r.logo), scale = Math.min(55 / p.width, 20 / p.height);
      doc.addImage(r.logo, p.fileType, 15, 8 + (20 - p.height * scale) / 2, p.width * scale, p.height * scale, undefined, 'FAST');
    } catch { font('bold', 15); doc.text(wrap(r.workshop, 90)[0], 15, 20); }
  }
  font('bold', 13); doc.text('PRE-PURCHASE INSPECTION', 195, 15, { align: 'right' });
  font('normal', 8.5, [110, 110, 110]);
  doc.text(new Date(r.date || Date.now()).toLocaleDateString('en-NZ', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Pacific/Auckland' }), 195, 21, { align: 'right' });
  doc.setFillColor(255, 24, 0); doc.rect(0, 32, 210, 1.8, 'F');

  const column = (heading: string, rows: (string | undefined)[], x: number, width: number) => {
    font('bold', 8.5, [110, 110, 110]); doc.text(heading, x, 42);
    font('normal', 9);
    let y = 47.5;
    for (const line of rows.filter(Boolean).flatMap(v => wrap(v, width))) { doc.text(line, x, y); y += 4.6; }
    return y;
  };
  let y = Math.max(
    column('WORKSHOP', [r.workshop, r.address], 15, 66),
    column('CUSTOMER', [r.customerName, r.customerEmail], 87, 60),
    column('VEHICLE', [r.vehicle, r.rego.toUpperCase(), r.mileage ? `Odometer: ${Number(r.mileage).toLocaleString('en-NZ')} km` : ''], 153, 42),
  ) + 7;
  const room = (h: number) => { if (y + h > 278) { doc.addPage(); y = 18; } };
  const heading = (label: string) => { room(16); font('bold', 10, [255, 24, 0]); doc.text(label, 15, y); doc.setDrawColor(226, 232, 240); doc.line(15, y + 2, 195, y + 2); y += 8; };

  let group = '';
  for (const c of r.checklist) {
    if (c.category !== group) { group = c.category; y += 2; heading(group.toUpperCase()); }
    font('normal', 8.5);
    const label = wrap(c.item, 145);
    room(label.length * 4.4 + (c.note ? 6 : 1));
    doc.text(label, 15, y);
    font('bold', 8.5, COLOUR[c.status] || [120, 120, 120]); doc.text(c.status, 195, y, { align: 'right' });
    y += label.length * 4.4 + 0.8;
    if (c.note?.trim()) {
      const rec = c.noteType === 'recommendation';
      font(rec ? 'bolditalic' : 'italic', 7.5, rec ? [180, 83, 9] : [100, 100, 100]);
      for (const line of wrap(`${rec ? 'Recommendation' : 'Note'}: ${c.note.trim()}`, 170)) { room(4); doc.text(line, 18, y); y += 4; }
    }
  }

  const recommendations = [r.recommendations?.trim(), ...r.checklist.filter(c => c.note?.trim() && c.noteType === 'recommendation').map(c => `• ${c.item}: ${c.note!.trim()}`)].filter(Boolean).join('\n');
  for (const [title, text] of [['INSPECTOR’S COMMENTS', r.comments], ['RECOMMENDATIONS', recommendations]] as const) {
    if (!text?.trim()) continue;
    y += 3; heading(title);
    for (const line of wrap(text.trim(), 180)) { room(4.6); font('normal', 8.5); doc.text(line, 15, y); y += 4.6; }
  }

  room(14); y += 4;
  font('italic', 7.5, [140, 140, 140]);
  doc.text(wrap('Pre-Purchase Inspection via Torqued. Does NOT include high-voltage (hybrid/EV) battery testing. A visual and functional assessment only, not a guarantee of future reliability.', 180), 15, y);
  return doc;
}
