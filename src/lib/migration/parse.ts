// Reads the files a workshop uploads: CSV, XLSX, or a zip of them. Server side only.
import { unzipSync } from 'fflate';

export interface Sheet { name: string; headers: string[]; rows: string[][]; }

const MAX_UNZIPPED = 400 * 1024 * 1024;

/** UTF-8 (with or without BOM), falling back to Windows-1252, which older Windows software writes. */
export function decodeText(bytes: Uint8Array): string {
  try { return new TextDecoder('utf-8', { fatal: true }).decode(bytes); }
  catch { return new TextDecoder('windows-1252').decode(bytes); }
}

export function parseCsv(text: string): string[][] {
  const firstLine = text.slice(0, text.search(/[\r\n]/) + 1 || text.length);
  const delim = [',', ';', '\t'].map(d => [d, firstLine.split(d).length] as const).sort((a, b) => b[1] - a[1])[0][0];
  const rows: string[][] = [];
  let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = false;
    } else if (c === '"' && cell === '') quoted = true;
    else if (c === delim) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(x => x.trim() !== ''));
}

const unescapeXml = (s: string) => s.replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos);/gi, (_, e: string) => {
  if (e[0] === '#') return String.fromCodePoint(parseInt(e.slice(e[1] === 'x' ? 2 : 1), e[1] === 'x' ? 16 : 10));
  return ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: '\'' } as Record<string, string>)[e.toLowerCase()];
});
const textOf = (xml: string) => [...xml.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m => unescapeXml(m[1])).join('');
const attr = (attrs: string, name: string) => new RegExp(`(?:^|\\s)${name}="([^"]*)"`).exec(attrs)?.[1];
const columnIndex = (ref: string) => [...ref.replace(/\d+$/, '')].reduce((n, c) => n * 26 + (c.charCodeAt(0) - 64), 0) - 1;
const excelDate = (serial: number) => new Date(Date.UTC(1899, 11, 30) + Math.floor(serial) * 864e5).toISOString().slice(0, 10);

function parseXlsx(bytes: Uint8Array): { name: string; rows: string[][] }[] {
  const files = unzipSync(bytes, { filter: f => f.originalSize < MAX_UNZIPPED && /\.(xml|rels)$/.test(f.name) });
  // Some tools write every tag with a namespace prefix (<x:row>).
  const xml = (path: string) => files[path] ? decodeText(files[path]).replace(/<(\/?)[A-Za-z0-9]+:/g, '<$1') : '';
  const shared = [...xml('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => textOf(m[1]));
  const styles = xml('xl/styles.xml');
  const dateFormats = new Set([14, 15, 16, 17, 22]);
  for (const m of styles.matchAll(/<numFmt\s([^>]*?)\/?>/g)) {
    const code = (attr(m[1], 'formatCode') || '').replace(/&quot;[\s\S]*?&quot;|\[[^\]]*\]/g, '');
    if (/[dy]/i.test(code)) dateFormats.add(Number(attr(m[1], 'numFmtId')));
  }
  const cellXfs = /<cellXfs[^>]*>([\s\S]*?)<\/cellXfs>/.exec(styles)?.[1] || '';
  const styleIsDate = [...cellXfs.matchAll(/<xf\s([^>]*?)\/?>/g)].map(m => dateFormats.has(Number(attr(m[1], 'numFmtId'))));
  const rels = new Map([...xml('xl/_rels/workbook.xml.rels').matchAll(/<Relationship\s([^>]*?)\/?>/g)]
    .map(m => [attr(m[1], 'Id'), (attr(m[1], 'Target') || '').replace(/^\/?(xl\/)?/, 'xl/')]));
  return [...xml('xl/workbook.xml').matchAll(/<sheet\s([^>]*?)\/?>/g)].map(m => {
    const sheet = xml(rels.get(attr(m[1], 'r:id')) || '');
    const rows: string[][] = [];
    for (const r of sheet.matchAll(/<row(?:\s[^>]*)?>([\s\S]*?)<\/row>/g)) {
      const row: string[] = [];
      for (const c of r[1].matchAll(/<c\s([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
        const [, attrs, body = ''] = c;
        const type = attr(attrs, 't');
        let value = /<v>([\s\S]*?)<\/v>/.exec(body)?.[1] ?? '';
        if (type === 's') value = shared[Number(value)] ?? '';
        else if (type === 'inlineStr') value = textOf(body);
        else if (value !== '' && styleIsDate[Number(attr(attrs, 's') || 0)] && !type) value = excelDate(Number(value));
        else value = unescapeXml(value);
        row[columnIndex(attr(attrs, 'r') || 'A')] = value;
      }
      const filled = Array.from(row, x => x ?? '');
      if (filled.some(x => x.trim() !== '')) rows.push(filled);
    }
    return { name: unescapeXml(attr(m[1], 'name') || 'Sheet'), rows };
  });
}

/** The header is the first row with more than one filled cell (exports sometimes start with a title). */
function toSheet(name: string, rows: string[][]): Sheet | null {
  const at = rows.findIndex(r => r.filter(x => x.trim()).length > 1);
  if (at < 0) return null;
  const headers = rows[at].map((h, i) => h.trim() || `Column ${i + 1}`);
  return { name, headers, rows: rows.slice(at + 1).map(r => headers.map((_, i) => (r[i] ?? '').trim())) };
}

export function readUpload(name: string, bytes: Uint8Array, depth = 0): Sheet[] {
  const lower = name.toLowerCase();
  if (lower.endsWith('.zip') && depth === 0) {
    let total = 0;
    const inside = unzipSync(bytes, { filter: f => /\.(csv|xlsx)$/i.test(f.name) && !f.name.startsWith('__MACOSX') && (total += f.originalSize) < MAX_UNZIPPED });
    return Object.entries(inside).flatMap(([n, b]) => readUpload(n.split('/').pop()!, b, 1));
  }
  if (lower.endsWith('.csv')) return [toSheet(name, parseCsv(decodeText(bytes)))].filter(Boolean) as Sheet[];
  if (lower.endsWith('.xlsx')) {
    const sheets = parseXlsx(bytes);
    return sheets.map(s => toSheet(sheets.length > 1 ? `${name} › ${s.name}` : name, s.rows)).filter(Boolean) as Sheet[];
  }
  if (lower.endsWith('.xls')) throw new Error(`${name} is an old-style Excel file. Export it again as CSV (or save it as .xlsx) and upload that.`);
  throw new Error(`${name} isn't a CSV, Excel or zip file.`);
}
