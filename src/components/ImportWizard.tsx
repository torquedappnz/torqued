// The migration wizard: source → range → export steps → upload → columns → preview → import.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../lib/supabase';
import { CATEGORY_LABEL, CATEGORIES, type Category } from '../lib/migration/types';
import type { FieldSpec } from '../lib/migration/sources/mechanicdesk/defaultMaps';
import { mechanicFetch } from '../lib/mechanicFetch';
import { Card } from './Card';
import { Button } from './Button';
import { ImportedRecords, api, inputCls, type ImportedCustomer } from './ImportedRecords';

interface File_ { id: string; name: string; sheet: string; category: Category | 'ignore'; rows: number; headers: string[]; samples: string[][]; mapping: Record<string, string>; missing: string[][]; }
type Step = 'start' | 'range' | 'export' | 'upload' | 'columns' | 'preview' | 'running' | 'done';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const nz = (d: string | null) => d ? d.split('-').reverse().join('/') : '';
const yearsAgo = (n: number) => { const d = new Date(); d.setFullYear(d.getFullYear() - n); return iso(d); };
const PRESETS = [
  { id: '1', label: 'Last 12 months', start: () => yearsAgo(1) }, { id: '2', label: 'Last 2 years', start: () => yearsAgo(2) },
  { id: '5', label: 'Last 5 years', start: () => yearsAgo(5) }, { id: 'all', label: 'Everything', start: () => '' }, { id: 'custom', label: 'Custom dates', start: () => yearsAgo(2) },
];
const outline = 'text-foreground border-border';

export function ImportWizard({ onBook, onDone }: { onBook: (c: ImportedCustomer, rego: string) => void; onDone: (to: 'widget' | 'profile') => void }) {
  const [step, setStep] = useState<Step>('start');
  const [history, setHistory] = useState<any[]>([]);
  const [fields, setFields] = useState<Record<string, FieldSpec[]>>({});
  const [required, setRequired] = useState<Record<string, string[][]>>({});
  const [preset, setPreset] = useState('2');
  const [start, setStart] = useState(yearsAgo(2));
  const [end, setEnd] = useState('');
  const [current, setCurrent] = useState<any>(null);
  const [files, setFiles] = useState<File_[]>([]);
  const [preview, setPreview] = useState<any>(null);
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [drag, setDrag] = useState(false);
  const [recordsKey, setRecordsKey] = useState(0);
  const running = useRef(false);

  const refresh = useCallback(() => api('/api/mechanic/import').then(d => { setHistory(d.imports); setFields(d.fields); setRequired(d.required); }).catch(e => setError(e.message)), []);
  useEffect(() => { refresh(); }, [refresh]);

  const run = async (label: string, work: () => Promise<void>) => {
    setBusy(label); setError(''); setNotice('');
    try { await work(); } catch (e) { setError((e as Error).message); }
    finally { setBusy(''); }
  };
  const go = (s: Step) => { setError(''); setNotice(''); setStep(s); };

  const createImport = () => run('Saving…', async () => {
    const d = await api('/api/mechanic/import', { rangeStart: preset === 'all' ? null : start, rangeEnd: preset === 'custom' ? end || null : null });
    setCurrent(d.import); setFiles([]); setPreview(null); setAgreed(false); go('export');
  });

  const resume = (m: any) => run('Opening…', async () => {
    const d = await api(`/api/mechanic/import/${m.id}`);
    setCurrent(d.import); setFiles(d.files); setPreview(null); setAgreed(false);
    go(d.import.status === 'importing' ? 'running' : d.files.length ? 'upload' : 'export');
  });

  const upload = (list: FileList | null) => run('Uploading…', async () => {
    for (const file of Array.from(list || [])) {
      setBusy(`Uploading ${file.name}…`);
      const slot = await api(`/api/mechanic/import/${current.id}/upload-url`, { name: file.name, size: file.size });
      const { error: failed } = await supabase.storage.from('migrations').uploadToSignedUrl(slot.path, slot.token, file);
      if (failed) throw new Error(`${file.name} didn’t upload. Please try again.`);
      setBusy(`Reading ${file.name}…`);
      setFiles((await api(`/api/mechanic/import/${current.id}/files`, { path: slot.path, name: file.name })).files);
    }
  });

  const setFile = (id: string, patch: Partial<File_>) => setFiles(list => list.map(f => f.id === id ? { ...f, ...patch } : f));
  const changeCategory = (f: File_, category: File_['category']) => {
    // Keep the columns that still make sense; the mapper fills in the rest.
    const known = new Set((fields[category] || []).map(s => s.field));
    setFile(f.id, { category, mapping: Object.fromEntries(Object.entries(f.mapping).filter(([k]) => known.has(k))) });
  };
  const missingFor = (f: File_) => f.category === 'ignore' ? [] : (required[f.category] || []).filter(g => !g.some(x => f.mapping[x]));
  const needsColumns = files.some(f => missingFor(f).length);

  const check = () => run('Checking your data…', async () => {
    setPreview(await api(`/api/mechanic/import/${current.id}/preview`, { files: files.map(f => ({ id: f.id, category: f.category, mapping: f.mapping })) }));
    setAgreed(false); go('preview');
  });

  const poll = useCallback(async (id: string) => (await api(`/api/mechanic/import/${id}`)).import, []);
  const startImport = async () => {
    if (running.current) return;
    running.current = true;
    go('running');
    const id = current.id;
    const watch = setInterval(() => { poll(id).then(m => setCurrent(m)).catch(() => {}); }, 2000);
    try {
      let done = false;
      while (!done) done = (await api(`/api/mechanic/import/${id}/commit`, { authorised: true })).done;
      setCurrent(await poll(id)); setRecordsKey(k => k + 1); go('done');
    } catch (e) {
      setCurrent(await poll(id).catch(() => current)); setError((e as Error).message);
    } finally { clearInterval(watch); running.current = false; refresh(); }
  };
  // Opened while an import is running elsewhere: just follow it.
  useEffect(() => {
    if (step !== 'running' || running.current) return;
    const watch = setInterval(() => { poll(current.id).then(m => { setCurrent(m); if (m.status === 'completed') setStep('done'); }).catch(() => {}); }, 2000);
    return () => clearInterval(watch);
  }, [step, current?.id, poll]);

  const undo = (m: any) => {
    if (!window.confirm('Undo this import? Everything it brought in will be removed from Torqued.')) return;
    run('Undoing…', async () => { await api(`/api/mechanic/import/${m.id}/rollback`, {}); setNotice('The import was undone.'); setRecordsKey(k => k + 1); setStep('start'); await refresh(); });
  };
  const downloadProblems = () => run('Preparing…', async () => {
    const r = await mechanicFetch(`/api/mechanic/import/${current.id}/problems.csv`);
    if (!r.ok) throw new Error('Could not download the warnings.');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(await r.blob()); a.download = 'import-warnings.csv'; a.click();
    URL.revokeObjectURL(a.href);
  });

  const progress = current?.stats?.progress;
  const canUndo = (m: any) => (m.status === 'completed' && Date.now() - Date.parse(m.completed_at) < 14 * 864e5) || m.status === 'failed';

  return (
    <div className="space-y-6">
      {error && <p role="alert" className="text-sm font-bold text-torqued-red">{error}</p>}
      {notice && <p role="status" className="text-sm font-bold text-emerald-500">{notice}</p>}
      {busy && <p role="status" className="text-sm text-muted">{busy}</p>}

      {step === 'start' && (<>
        <div className="grid gap-4 md:grid-cols-3">
          <Card className="p-6 space-y-3">
            <h3 className="text-lg font-bold text-foreground">MechanicDesk</h3>
            <p className="text-sm text-muted">Customers, vehicles, jobs, invoices, quotes and stock. About 20 minutes.</p>
            <Button size="sm" className="bg-torqued-red text-white" onClick={() => go('range')}>Start import</Button>
          </Card>
          <Card className="p-6 space-y-3 opacity-60">
            <h3 className="text-lg font-bold text-foreground">Other system or spreadsheet</h3>
            <p className="text-sm text-muted">Coming later.</p>
          </Card>
          <Card className="p-6 space-y-3">
            <h3 className="text-lg font-bold text-foreground">Start fresh</h3>
            <p className="text-sm text-muted">Nothing to bring across? You can import any time.</p>
            <Button size="sm" variant="outline" className={outline} onClick={() => onDone('profile')}>Set up my workshop</Button>
          </Card>
        </div>
        {!!history.length && <Card className="p-6 space-y-3">
          <h3 className="text-lg font-bold text-foreground">Previous imports</h3>
          {history.map(m => (
            <div key={m.id} className="flex items-center justify-between gap-3 flex-wrap text-sm border-b border-border last:border-0 pb-3 last:pb-0">
              <span className="text-foreground">{new Date(m.created_at).toLocaleDateString('en-NZ')} · {m.range_start ? `from ${nz(m.range_start)}` : 'everything'} · <b>{m.status.replace('_', ' ')}</b>
                {m.stats?.counts && m.status === 'completed' ? ` · ${m.stats.counts.customers} customers, ${m.stats.counts.vehicles} vehicles` : ''}</span>
              <span className="flex gap-2">
                {['draft', 'uploaded', 'validated', 'importing', 'failed'].includes(m.status) && <Button size="sm" variant="outline" className={outline} onClick={() => resume(m)}>{m.status === 'failed' ? 'Retry' : 'Continue'}</Button>}
                {canUndo(m) && <Button size="sm" variant="outline" className={outline} onClick={() => undo(m)}>Undo this import</Button>}
              </span>
            </div>
          ))}
        </Card>}
        <div key={recordsKey}><ImportedRecords onBook={onBook} /></div>
      </>)}

      {step === 'range' && (
        <Card className="p-6 space-y-4">
          <h3 className="text-lg font-bold text-foreground">How much history?</h3>
          <p className="text-sm text-muted">Customers and vehicles always come across in full. The date range only limits jobs, invoices and quotes.</p>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Date range">
            {PRESETS.map(p => <button key={p.id} type="button" role="radio" aria-checked={preset === p.id} onClick={() => { setPreset(p.id); setStart(p.start()); setEnd(''); }}
              className={`px-4 h-10 rounded-xl text-sm font-bold border ${preset === p.id ? 'bg-torqued-red text-white border-torqued-red' : 'border-border text-foreground'}`}>{p.label}</button>)}
          </div>
          {preset === 'custom' && <div className="flex gap-3 flex-wrap text-sm text-foreground">
            <label className="flex items-center gap-2">From <input type="date" className={inputCls} value={start} onChange={e => setStart(e.target.value)} /></label>
            <label className="flex items-center gap-2">To <input type="date" className={inputCls} value={end} onChange={e => setEnd(e.target.value)} /></label>
          </div>}
          <div className="flex gap-2">
            <Button variant="outline" className={outline} size="sm" onClick={() => go('start')}>Back</Button>
            <Button size="sm" className="bg-torqued-red text-white" disabled={!!busy || (preset === 'custom' && !start)} onClick={createImport}>Next</Button>
          </div>
        </Card>
      )}

      {step === 'export' && current && (
        <Card className="p-6 space-y-4">
          <h3 className="text-lg font-bold text-foreground">Export from MechanicDesk</h3>
          <ol className="list-decimal pl-5 space-y-2 text-sm text-foreground">
            <li>Log in to MechanicDesk on a computer (Chrome works best).</li>
            <li>Go to <b>Settings → Data Export/Import</b> and make sure the <b>Export</b> tab is selected.</li>
            <li>Tick <b>Customers, Vehicles, Jobs, Quotes, Invoices, Inventory</b> and <b>Job Types</b> (or tick All — we’ll ignore what we don’t need).</li>
            <li>Choose <b>CSV</b> (Excel also works).</li>
            <li>{current.range_start
              ? <>In <b>Export from Date</b>, enter <b>{nz(current.range_start)}</b>{' '}
                <button type="button" className="text-torqued-red font-bold underline" onClick={() => navigator.clipboard?.writeText(nz(current.range_start)).then(() => setNotice('Date copied.'))}>Copy</button></>
              : <>Leave <b>Export from Date</b> empty to get everything.</>}</li>
            <li>Enter your MechanicDesk password and click <b>Export</b>. Torqued never sees it.</li>
            <li>Wait for MechanicDesk’s email (usually minutes), then download from <b>Current Export Request</b>. The files are deleted after 30 days.</li>
            <li>Come back here and drop the files, or the whole zip, in.</li>
          </ol>
          <div className="flex gap-2 flex-wrap">
            <Button size="sm" className="bg-torqued-red text-white" onClick={() => go('upload')}>I have the files</Button>
            <Button size="sm" variant="outline" className={outline} disabled={!!busy} onClick={() => run('Sending…', async () => { await api(`/api/mechanic/import/${current.id}/instructions`, { email: true }); setNotice('Sent to your workshop email.'); })}>Email me these steps</Button>
            <Button size="sm" variant="outline" className={outline} disabled={!!busy} onClick={() => run('Saving…', async () => { await api(`/api/mechanic/import/${current.id}/instructions`, { remind: true }); setNotice('We’ll email you a reminder in about a day.'); })}>Remind me tomorrow</Button>
          </div>
        </Card>
      )}

      {step === 'upload' && current && (
        <Card className="p-6 space-y-4">
          <h3 className="text-lg font-bold text-foreground">Add your files</h3>
          <label onDragOver={e => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)}
            onDrop={e => { e.preventDefault(); setDrag(false); if (!busy) upload(e.dataTransfer.files); }}
            className={`block border-2 border-dashed rounded-2xl p-8 text-center text-sm cursor-pointer ${drag ? 'border-torqued-red' : 'border-border'}`}>
            <span className="text-foreground font-bold">Drop files here, or click to choose</span>
            <span className="block text-muted">CSV, Excel (.xlsx) or zip · up to 200 MB</span>
            <input type="file" multiple accept=".csv,.xlsx,.xls,.zip" className="sr-only" disabled={!!busy} onChange={e => { upload(e.target.files); e.target.value = ''; }} />
          </label>
          {!!files.length && <div className="space-y-2">
            {files.map(f => (
              <div key={f.id} className="flex items-center gap-3 flex-wrap text-sm border border-border rounded-xl p-3">
                <span className="text-foreground font-bold flex-1 min-w-40 truncate">{f.sheet}</span>
                <select aria-label={`What ${f.sheet} contains`} className={inputCls} value={f.category} onChange={e => changeCategory(f, e.target.value as File_['category'])}>
                  {[...CATEGORIES, 'ignore' as const].map(c => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
                </select>
                <span className="text-muted">{f.rows.toLocaleString()} rows</span>
                <button type="button" className="text-torqued-red font-bold text-xs" onClick={() => run('Removing…', async () => setFiles((await api(`/api/mechanic/import/${current.id}/remove-file`, { fileId: f.id })).files))}>Remove</button>
              </div>
            ))}
          </div>}
          <div className="flex gap-2 flex-wrap">
            <Button size="sm" variant="outline" className={outline} onClick={() => go('export')}>Back</Button>
            {!!files.length && <Button size="sm" variant="outline" className={outline} onClick={() => go('columns')}>Check columns</Button>}
            <Button size="sm" className="bg-torqued-red text-white" disabled={!!busy || !files.some(f => f.category !== 'ignore')} onClick={() => needsColumns ? go('columns') : check()}>Next</Button>
          </div>
        </Card>
      )}

      {step === 'columns' && (<>
        <p className="text-sm text-muted">Match your columns to Torqued’s. Fields marked * are needed.</p>
        {files.filter(f => f.category !== 'ignore').map(f => (
          <Card key={f.id} className="p-6 space-y-3">
            <h3 className="text-lg font-bold text-foreground">{f.sheet} <span className="text-muted text-sm">· {CATEGORY_LABEL[f.category]}</span></h3>
            {!!missingFor(f).length && <p className="text-sm font-bold text-torqued-red">Still needed: {missingFor(f).map(g => g.map(x => fields[f.category]?.find(s => s.field === x)?.label).join(' or ')).join(', ')}</p>}
            {(fields[f.category] || []).map(spec => {
              const header = f.mapping[spec.field] || '';
              const at = f.headers.indexOf(header);
              const needed = (required[f.category] || []).some(g => g.includes(spec.field));
              return (
                <div key={spec.field} className="grid gap-2 md:grid-cols-[1fr_1fr_1.4fr] items-center text-sm">
                  <span className="text-foreground">{spec.label}{needed ? ' *' : ''}</span>
                  <select aria-label={`Column for ${spec.label}`} className={inputCls} value={header}
                    onChange={e => { const m = { ...f.mapping }; if (e.target.value) m[spec.field] = e.target.value; else delete m[spec.field]; setFile(f.id, { mapping: m }); }}>
                    <option value="">Not imported</option>
                    {f.headers.map(h => <option key={h} value={h}>{h}</option>)}
                  </select>
                  <span className="text-muted text-xs truncate">{at >= 0 ? f.samples.map(r => r[at]).filter(Boolean).join(' · ') : ''}</span>
                </div>
              );
            })}
          </Card>
        ))}
        <div className="flex gap-2">
          <Button size="sm" variant="outline" className={outline} onClick={() => go('upload')}>Back</Button>
          <Button size="sm" className="bg-torqued-red text-white" disabled={!!busy || needsColumns} onClick={check}>Preview</Button>
        </div>
      </>)}

      {step === 'preview' && preview && (<>
        <Card className="p-6 space-y-3">
          <h3 className="text-lg font-bold text-foreground">What will be imported</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {CATEGORIES.filter(c => preview.counts[c]).map(c => <div key={c} className="border border-border rounded-xl p-3 text-center">
              <p className="text-2xl font-black text-foreground">{preview.counts[c].toLocaleString()}</p><p className="text-[10px] font-bold uppercase text-muted">{CATEGORY_LABEL[c]}</p></div>)}
          </div>
          {!!preview.outsideRange && <p className="text-sm text-muted">{preview.outsideRange.toLocaleString()} jobs, invoices or quotes are outside your date range and will be left behind.</p>}
          {!!preview.merged && <p className="text-sm text-muted">{preview.merged.toLocaleString()} records are already in Torqued. Only their blank fields will be filled.</p>}
        </Card>
        {!!preview.warnings.length && <Card className="p-6 space-y-2">
          <h3 className="text-lg font-bold text-foreground">Worth checking</h3>
          {preview.warnings.map((w: any) => <p key={w.code} className="text-sm text-foreground"><b>{w.count}</b> · {w.label}</p>)}
          <Button size="sm" variant="outline" className={outline} onClick={downloadProblems}>Download the list</Button>
        </Card>}
        {!!preview.samples.length && <Card className="p-6 space-y-3">
          <h3 className="text-lg font-bold text-foreground">Spot check against MechanicDesk</h3>
          {preview.samples.map((v: any) => (
            <div key={v.rego} className="border border-border rounded-xl p-3 text-sm">
              <p className="font-bold text-foreground">{v.rego} <span className="font-normal text-muted">{v.vehicle}{v.owner ? ` · ${v.owner}` : ''}</span></p>
              {v.history.length ? v.history.map((h: any, i: number) => <p key={i} className="text-xs text-muted">{nz(h.date) || 'No date'} · {h.type} {h.number} {h.description ? `· ${h.description}` : ''}{h.total_cents !== null ? ` · $${(h.total_cents / 100).toFixed(2)}` : ''}</p>)
                : <p className="text-xs text-muted">No history in this range.</p>}
            </div>
          ))}
        </Card>}
        <Card className="p-6 space-y-3">
          <label className="flex gap-3 items-start text-sm text-foreground">
            <input type="checkbox" className="mt-1" checked={agreed} onChange={e => setAgreed(e.target.checked)} />
            I confirm I’m authorised to transfer this customer data to Torqued, which will hold it on my workshop’s behalf.
          </label>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className={outline} onClick={() => go('upload')}>Back</Button>
            <Button size="sm" className="bg-torqued-red text-white" disabled={!agreed || !!busy} onClick={startImport}>Import</Button>
          </div>
        </Card>
      </>)}

      {step === 'running' && (
        <Card className="p-6 space-y-3">
          <h3 className="text-lg font-bold text-foreground">Importing…</h3>
          <div className="h-2 bg-border rounded-full overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={progress?.total || 1} aria-valuenow={progress?.done || 0}>
            <div className="h-full bg-torqued-red transition-all" style={{ width: `${progress ? Math.round(100 * progress.done / progress.total) : 3}%` }} />
          </div>
          <p className="text-sm text-muted">{progress ? `${progress.done.toLocaleString()} of ${progress.total.toLocaleString()} records.` : 'Starting.'} Keep this page open until it finishes. We’ll email you too.</p>
          {error && <Button size="sm" className="bg-torqued-red text-white" onClick={startImport}>Retry</Button>}
          {current?.status === 'failed' && <Button size="sm" variant="outline" className={outline} onClick={() => undo(current)}>Undo what was imported</Button>}
        </Card>
      )}

      {step === 'done' && current && (
        <Card className="p-6 space-y-4">
          <h3 className="text-lg font-bold text-foreground">Your data is in Torqued</h3>
          <p className="text-sm text-foreground">{CATEGORIES.filter(c => current.stats?.counts?.[c]).map(c => `${current.stats.counts[c].toLocaleString()} ${CATEGORY_LABEL[c].toLowerCase()}`).join(' · ')}</p>
          <p className="text-sm text-muted">You can undo this import for 14 days.</p>
          <div className="flex gap-2 flex-wrap">
            <Button size="sm" className="bg-torqued-red text-white" onClick={() => go('start')}>Look at my records</Button>
            <Button size="sm" variant="outline" className={outline} onClick={() => onDone('widget')}>Set up online booking</Button>
            <Button size="sm" variant="outline" className={outline} onClick={() => onDone('profile')}>Invite staff</Button>
            <Button size="sm" variant="outline" className={outline} onClick={() => undo(current)}>Undo this import</Button>
          </div>
        </Card>
      )}
    </div>
  );
}
