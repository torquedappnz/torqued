// Draws the Conditions of Cover (see mbiWording.ts) as an A4 PDF. Runs on the server.
import { jsPDF } from 'jspdf';
import { WORDING_VERSION, type Block } from './mbiWording.js';

const M = 18;                    // margin, mm
const INK = [28, 28, 30] as const, MUTED = [110, 110, 118] as const, LINE = [221, 221, 226] as const, HEAD = [243, 243, 245] as const, RED = [226, 45, 28] as const;

export function renderCoc(blocks: Block[], opts: { logo?: string | null; footer?: string } = {}): Buffer {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  const W = doc.internal.pageSize.getWidth(), H = doc.internal.pageSize.getHeight(), CW = W - M * 2, BOTTOM = H - 18;
  let y = M;
  const setInk = (c: readonly number[]) => doc.setTextColor(c[0], c[1], c[2]);
  const font = (size: number, bold = false) => { doc.setFont('helvetica', bold ? 'bold' : 'normal'); doc.setFontSize(size); };
  const lh = (size: number) => size * 0.43;                         // line height in mm
  const room = (need: number) => { if (y + need > BOTTOM) { doc.addPage(); y = M; } };
  const lines = (text: string, width: number) => doc.splitTextToSize(text || ' ', width) as string[];

  // A paragraph with an optional bold lead-in, wrapped as one flow.
  const flow = (bold: string | undefined, text: string, x: number, width: number, size = 9.5) => {
    font(size);
    const leadW = bold ? (font(size, true), doc.getTextWidth(bold + ' ')) : 0;
    font(size);
    // Wrap the text as if the lead-in were part of it, then draw the lead-in over its own first words.
    const padded = bold ? ' '.repeat(Math.ceil(leadW / doc.getTextWidth(' '))) + text : text;
    const ls = lines(padded, width);
    setInk(INK);
    ls.forEach((l, i) => {
      room(lh(size));
      if (i === 0 && bold) { font(size, true); doc.text(bold, x, y + lh(size) * 0.8); font(size); doc.text(l.trimStart(), x + leadW, y + lh(size) * 0.8); }
      else doc.text(l, x, y + lh(size) * 0.8);
      y += lh(size) + 0.9;
    });
  };

  for (const b of blocks) {
    if (b.k === 'title') {
      if (opts.logo) {
        try { const p = doc.getImageProperties(opts.logo); const w = 36, h = (p.height / p.width) * w; doc.addImage(opts.logo, p.fileType, W - M - w, M - 2, w, h, undefined, 'FAST'); } catch { /* logo is optional */ }
      }
      font(20, true); setInk(INK);
      const ls = lines(b.text, CW - 40);
      ls.forEach(l => { doc.text(l, M, y + 7); y += 8.6; });
      doc.setFillColor(RED[0], RED[1], RED[2]); doc.rect(M, y + 1, 18, 1.1, 'F'); y += 7;
    } else if (b.k === 'banner') {
      // A boxed notice: the bold line, then the explanation under it.
      font(9.5, true); const head = lines(b.bold, CW - 8); font(9.5); const body = lines(b.text, CW - 8);
      const step = lh(9.5) + 0.9, h = (head.length + body.length) * step + 6;
      room(h); doc.setFillColor(255, 244, 214); doc.setDrawColor(235, 190, 90); doc.roundedRect(M, y, CW, h, 1.5, 1.5, 'FD');
      let yy = y + 5; setInk(INK);
      font(9.5, true); head.forEach(l => { doc.text(l, M + 4, yy); yy += step; });
      font(9.5); body.forEach(l => { doc.text(l, M + 4, yy); yy += step; });
      y += h + 4;
    } else if (b.k === 'h2') {
      room(20); y += 5; font(14, true); setInk(INK); doc.text(b.text, M, y + 5); y += 9;
    } else if (b.k === 'h3') {
      room(14); y += 2; font(11, true); setInk(INK); doc.text(b.text, M, y + 4); y += 7;
    } else if (b.k === 'p') {
      if (!b.text && b.bold) { room(10); y += 1; font(9.5, true); setInk(INK); doc.text(b.bold, M, y + 4); y += 6; }
      else { flow(b.bold, b.text, M, CW); y += 1.6; }
    } else if (b.k === 'bullets' || b.k === 'numbered') {
      b.items.forEach((it, i) => {
        room(8); const mark = b.k === 'numbered' ? `${i + 1}.` : '•';
        font(9.5); setInk(INK); doc.text(mark, M + 2, y + lh(9.5) * 0.8);
        flow(it.bold, it.text, M + 8, CW - 8);
      });
      y += 1.6;
    } else if (b.k === 'table') {
      const widths = (b.widths || b.head.map(() => 1 / b.head.length)).map(w => w * CW), pad = 2.2, size = 9;
      const rowHeight = (cells: string[], bold: boolean) => { font(size, bold); return Math.max(...cells.map((c, i) => lines(c, widths[i] - pad * 2).length)) * (lh(size) + 0.8) + pad * 2 - 0.8; };
      const draw = (cells: string[], bold: boolean, fill: boolean) => {
        const h = rowHeight(cells, bold);
        room(h);
        if (fill) { doc.setFillColor(HEAD[0], HEAD[1], HEAD[2]); doc.rect(M, y, CW, h, 'F'); }
        doc.setDrawColor(LINE[0], LINE[1], LINE[2]); doc.setLineWidth(0.2); doc.rect(M, y, CW, h);
        let x = M;
        cells.forEach((c, i) => {
          if (i > 0) doc.line(x, y, x, y + h);
          font(size, bold); setInk(bold ? MUTED : INK);
          lines(c, widths[i] - pad * 2).forEach((l, j) => doc.text(l, x + pad, y + pad + lh(size) * 0.8 + j * (lh(size) + 0.8)));
          x += widths[i];
        });
        y += h;
      };
      room(rowHeight(b.head, true) + rowHeight(b.rows[0] || [''], false));
      if (b.head.some(Boolean)) draw(b.head, true, true);
      b.rows.forEach((r, i) => {
        // A table that runs onto the next page repeats its heading.
        if (y + rowHeight(r, false) > BOTTOM && b.head.some(Boolean)) { doc.addPage(); y = M; draw(b.head, true, true); }
        draw(r, i === -1, false);
      });
      y += 4;
    }
  }

  const n = doc.getNumberOfPages();
  for (let i = 1; i <= n; i++) {
    doc.setPage(i); font(8); setInk(MUTED);
    doc.text(opts.footer || `Torqued Mechanical Breakdown Insurance · Conditions of Cover ${WORDING_VERSION}`, M, H - 10);
    doc.text(`${i} / ${n}`, W - M, H - 10, { align: 'right' });
  }
  return Buffer.from(doc.output('arraybuffer'));
}
