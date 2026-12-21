import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import { renderPpiReport } from '../lib/ppiReport';
import { CHECKLIST } from '../lib/ppiChecklist';
import { Card } from './Card';
import { Button } from './Button';
import { cn } from '../utils';
import { mechanicFetch } from '../lib/mechanicFetch';

type Status = 'pass' | 'attention' | 'fail' | 'na';
// Each item note can be a plain observation or a recommendation to the buyer.
type NoteType = 'note' | 'recommendation';
const NOTE_TYPE_LABEL: Record<NoteType, string> = { note: 'Note', recommendation: 'Recommendation' };
const STATUS_META: Record<Status, { label: string; color: string }> = {
  pass: { label: 'Pass', color: 'bg-emerald-500 text-white' },
  attention: { label: 'Attention', color: 'bg-amber-500 text-white' },
  fail: { label: 'Fail', color: 'bg-torqued-red text-white' },
  na: { label: 'N/A', color: 'bg-muted/30 text-muted' },
};

const fetchDataUrl = (src: string): Promise<string | null> =>
  fetch(src).then(r => r.blob()).then(b => new Promise<string | null>(res => {
    const fr = new FileReader(); fr.onloadend = () => res(fr.result as string); fr.onerror = () => res(null); fr.readAsDataURL(b);
  })).catch(() => null);

export const PrePurchaseInspection: React.FC<{
  mechanicId?: string;
  workshopName?: string;
  workshopAddress?: string;
  initialRego?: string;
  initialCustomerName?: string;
  initialCustomerEmail?: string;
  initialMileage?: string;
  logo?: string;
  bookingId?: string;               // the booked job this inspection is for, if any
  onInvoice?: (jobId: string) => void;
  onCompleted?: () => void;
  onPrint?: (sheet: { rego: string; vehicle: string; name: string; email: string; mileage: string; saved: { category: string; item: string; status: string; note?: string }[]; comments: string }) => void;
}> = ({ mechanicId, workshopName, workshopAddress, initialRego, initialCustomerName, initialCustomerEmail, initialMileage, logo, bookingId, onInvoice, onCompleted, onPrint }) => {
  const [loading, setLoading] = useState(!!bookingId);
  // Saving again updates the same inspection instead of adding a copy.
  const [saved, setSaved] = useState<{ rego: string; id?: string; jobId?: string }>({ rego: '' });
  const [rego, setRego] = useState(initialRego || '');
  const [vehicle, setVehicle] = useState<{ make?: string; model?: string; submodel?: string; engine?: string; year?: number } | null>(null);
  const [looking, setLooking] = useState(false);
  const [mileage, setMileage] = useState(initialMileage || '');
  const [custName, setCustName] = useState(initialCustomerName || '');
  const [custEmail, setCustEmail] = useState(initialCustomerEmail || '');
  const [statuses, setStatuses] = useState<Record<string, Status>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [noteTypes, setNoteTypes] = useState<Record<string, NoteType>>({});
  const [comments, setComments] = useState('');
  const [recommendations, setRecommendations] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [started, setStarted] = useState(false);
  const [mileageRequired, setMileageRequired] = useState(false);
  const [drafting, setDrafting] = useState(false);
  const [draftErr, setDraftErr] = useState<string | null>(null);

  // Opened from a job: carry on with what was saved for it, else start from the job's details.
  useEffect(() => {
    if (!bookingId) { if (initialRego) lookup(initialRego); return; }
    mechanicFetch(`/api/mechanic/ppi-report?draft=1&bookingId=${encodeURIComponent(bookingId)}`)
      .then(r => r.ok ? r.json() : Promise.reject(new Error('unavailable')))
      .then(({ ppi }) => {
        if (!ppi) { if (initialRego) lookup(initialRego); return; }
        const marks: Record<string, Status> = {}, said: Record<string, string> = {}, kinds: Record<string, NoteType> = {};
        for (const c of ppi.checklist || []) {
          const key = `${c.category}::${c.item}`;
          const status = (Object.keys(STATUS_META) as Status[]).find(k => STATUS_META[k].label === c.status);
          if (status && (status !== 'na' || c.note)) marks[key] = status;
          if (c.note) { said[key] = c.note; kinds[key] = c.noteType === 'recommendation' ? 'recommendation' : 'note'; }
        }
        setStatuses(marks); setNotes(said); setNoteTypes(kinds);
        setRego(ppi.rego || ''); setMileage(ppi.mileage != null ? String(ppi.mileage) : initialMileage || '');
        setVehicle({ make: ppi.make, model: ppi.model, submodel: ppi.submodel, engine: ppi.engine });
        setCustName(ppi.customer_name || initialCustomerName || ''); setCustEmail(ppi.customer_email || initialCustomerEmail || '');
        setComments(ppi.inspector_comments || ''); setRecommendations(ppi.recommendations || '');
        setSaved({ rego: ppi.rego || '', id: ppi.id, jobId: ppi.status === 'completed' ? bookingId : undefined });
        setStarted(true);
      })
      // Never show a blank form over saved work: a later save would be a second copy.
      .catch(() => setSavedMsg('Couldn’t load the saved inspection. Open it from the job again.'))
      .finally(() => setLoading(false));
  }, []);

  const lookup = async (plateOverride?: string) => {
    const plate = (plateOverride || rego).toUpperCase().trim();
    if (!plate) return;
    setLooking(true); setVehicle(null);
    try {
      const r = await mechanicFetch(`/api/vehicles/${encodeURIComponent(plate)}`);
      if (r.ok) {
        const d = await r.json();
        setVehicle({ make: d.make, model: d.model, submodel: d.variant || d.submodel, engine: d.engine || d.engine_code, year: d.year });
        if (d.mileage && !mileage) setMileage(String(d.mileage));
      } else {
        setVehicle({});
      }
      // Auto-fill customer details from most recent booking for this rego
      if (mechanicId) {
        const custRes = await mechanicFetch(`/api/mechanic/customer-lookup?mechanicId=${encodeURIComponent(mechanicId)}&rego=${encodeURIComponent(plate)}`).then(r => r.ok ? r.json() : null).catch(() => null);
        if (custRes?.customer) {
          if (custRes.customer.customer_name && !custName) setCustName(custRes.customer.customer_name);
          if (custRes.customer.email && !custEmail) setCustEmail(custRes.customer.email);
          if (custRes.customer.mileage_in && !mileage) setMileage(String(custRes.customer.mileage_in));
        }
      }
      setStarted(true);
    } catch { setVehicle({}); setStarted(true); }
    finally { setLooking(false); }
  };

  const buildChecklist = () => CHECKLIST.flatMap(g => g.items.map(item => ({
    category: g.category, item, status: STATUS_META[statuses[`${g.category}::${item}`] || 'na'].label, note: notes[`${g.category}::${item}`] || '',
    noteType: (noteTypes[`${g.category}::${item}`] || 'note') as NoteType,
  })));

  // Draft the inspector's comments from the ticked results and notes (AI).
  const markedCount = Object.values(statuses).filter(s => s && s !== 'na').length;
  const draftComments = async () => {
    if (comments.trim() && !window.confirm('Replace your current comments with an AI draft?')) return;
    setDrafting(true); setDraftErr(null);
    try {
      const r = await mechanicFetch('/api/ai/ppi-comments', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mechanicId, vehicle, mileage, items: buildChecklist() }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.comments) throw new Error(d.error || 'Could not draft comments.');
      setComments(d.comments);
    } catch (e: any) { setDraftErr(e?.message || 'Could not draft comments.'); }
    finally { setDrafting(false); }
  };

  const report = async () => renderPpiReport(new jsPDF({ unit: 'mm', format: 'a4', compress: true }), {
    workshop: workshopName || 'Torqued Workshop', address: workshopAddress,
    logo: (logo ? await fetchDataUrl(logo) : null) || await fetchDataUrl('/torqued-logo.png'),
    customerName: custName, customerEmail: custEmail,
    vehicle: [vehicle?.year, vehicle?.make, vehicle?.model].filter(Boolean).join(' '), rego, mileage,
    checklist: buildChecklist(), comments, recommendations,
  });

  const save = async (complete: boolean) => {
    if (!mechanicId) return;
    if (complete && !mileage.trim()) { setMileageRequired(true); setSavedMsg('Please enter the odometer reading before completing.'); return; }
    setMileageRequired(false); setSaving(true); setSavedMsg(null);
    let pdfBase64: string | null = null;
    if (complete) {
      try { pdfBase64 = (await report()).output('datauristring').split(',')[1]; }
      catch (e) { console.warn('PDF gen failed', e); }
    }
    try {
      const r = await mechanicFetch('/api/mechanic/ppi', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mechanicId, workshopName, rego: rego.toUpperCase().trim(), bookingId,
          id: saved.rego === rego.toUpperCase().trim() ? saved.id : undefined,
          make: vehicle?.make, model: vehicle?.model, submodel: vehicle?.submodel, engine: vehicle?.engine,
          customerName: custName, customerEmail: custEmail, mileage,
          checklist: buildChecklist(), inspectorComments: comments, recommendations, complete, pdfBase64,
        }),
      });
      const d = await r.json();
      if (r.ok) { setSaved({ rego: rego.toUpperCase().trim(), id: d.ppi?.id, jobId: d.jobId || undefined }); if (complete) onCompleted?.(); }
      if (r.ok) setSavedMsg(complete ? (custEmail ? '✓ Inspection completed & report emailed to customer. It’s under Completed jobs.' : '✓ Inspection completed. It’s under Completed jobs.') : '✓ Progress saved.');
      else setSavedMsg(d.error || 'Could not save.');
    } catch { setSavedMsg('Could not connect.'); }
    finally { setSaving(false); }
  };

  const downloadPDF = async () => {
    (await report()).save(`Torqued-PPI-${rego.toUpperCase()}.pdf`);
  };

  const inp = 'w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted outline-none focus:border-torqued-red';

  return (
    <div className="space-y-6 max-w-3xl pb-12">
      <Card className="p-6 bg-card border-border space-y-4">
        <div>
          <h3 className="text-lg font-black tracking-tight">Pre-Purchase Inspection</h3>
          <p className="text-xs text-muted mt-1">Enter the vehicle's plate to begin. $199 flat fee · excludes high-voltage (hybrid/EV) battery testing.</p>
        </div>
        <div className="flex gap-3">
          <input value={rego} onChange={e => setRego(e.target.value.toUpperCase())} onKeyDown={e => e.key === 'Enter' && lookup()}
            placeholder="Number plate" className={`${inp} font-mono tracking-widest flex-1`} />
          <Button onClick={() => lookup()} disabled={looking || !rego.trim()} className="bg-torqued-red text-white shrink-0">{looking ? 'Looking up…' : 'Start inspection'}</Button>
        </div>
        {started && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="sm:col-span-2 text-xs text-muted">
              {vehicle?.make ? <span className="text-foreground font-bold">{[vehicle.year, vehicle.make, vehicle.model, vehicle.submodel].filter(Boolean).join(' ')}{vehicle.engine ? ` · ${vehicle.engine}` : ''}</span> : 'Vehicle not found in registry — enter details manually below.'}
            </div>
            <input value={custName} onChange={e => setCustName(e.target.value)} placeholder="Customer name" className={inp} />
            <input value={custEmail} onChange={e => setCustEmail(e.target.value)} placeholder="Customer email (report will be emailed on completion)" className={inp} />
            <input value={mileage} onChange={e => { setMileage(e.target.value); setMileageRequired(false); }} placeholder="Odometer reading (km) *" inputMode="numeric" className={`${inp} ${mileageRequired ? 'border-torqued-red ring-1 ring-torqued-red' : ''}`} />
          </div>
        )}
      </Card>

      {loading && <p className="text-sm text-muted" role="status">Opening the inspection…</p>}
      {!started && savedMsg && <p className="text-sm font-bold text-torqued-red" role="alert">{savedMsg}</p>}

      {started && (
        <>
          {CHECKLIST.map(group => (
            <Card key={group.category} className="p-5 bg-card border-border space-y-3">
              <h4 className="text-sm font-black uppercase tracking-widest text-torqued-red">{group.category}</h4>
              <div className="space-y-3">
                {group.items.map(item => {
                  const key = `${group.category}::${item}`;
                  const st = statuses[key] || 'na';
                  return (
                    <div key={key} className="space-y-1.5 border-b border-border pb-3 last:border-0 last:pb-0">
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <span className="text-sm text-foreground">{item}</span>
                        <div className="flex gap-1">
                          {(Object.keys(STATUS_META) as Status[]).map(s => (
                            <button key={s} onClick={() => setStatuses(p => ({ ...p, [key]: s }))}
                              className={cn('text-[10px] font-black uppercase px-2 py-1 rounded transition-all', st === s ? STATUS_META[s].color : 'bg-background border border-border text-muted hover:text-foreground')}>
                              {STATUS_META[s].label}
                            </button>
                          ))}
                        </div>
                      </div>
                      {(statuses[key] !== undefined || !!notes[key]) && (
                        <div className="flex items-center gap-2">
                          <input value={notes[key] || ''} onChange={e => setNotes(p => ({ ...p, [key]: e.target.value }))}
                            placeholder={(noteTypes[key] || 'note') === 'recommendation' ? 'Add a recommendation for the buyer…' : st === 'pass' ? 'Add a note (optional)…' : 'Add a note (what you found)…'}
                            className="flex-1 min-w-0 bg-background border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-torqued-red" />
                          <div className="flex shrink-0 rounded-lg overflow-hidden border border-border" role="group" aria-label="Note type">
                            {(['note', 'recommendation'] as NoteType[]).map(t => (
                              <button key={t} type="button" onClick={() => setNoteTypes(p => ({ ...p, [key]: t }))}
                                className={cn('text-[10px] font-black uppercase px-2 py-1.5 transition-all',
                                  (noteTypes[key] || 'note') === t ? (t === 'recommendation' ? 'bg-amber-500 text-white' : 'bg-foreground text-background') : 'bg-background text-muted hover:text-foreground')}>
                                {t === 'note' ? 'Note' : 'Recommend'}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </Card>
          ))}

          <Card className="p-5 bg-card border-border space-y-3">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h4 className="text-sm font-black uppercase tracking-widest text-torqued-red">Inspector's Comments</h4>
              <button type="button" onClick={draftComments} disabled={drafting || markedCount === 0}
                title={markedCount === 0 ? 'Mark some checklist items first' : undefined}
                className="h-9 px-3.5 rounded-xl border border-border text-sm font-semibold text-foreground hover:border-torqued-red/40 disabled:opacity-40 transition-colors">
                {drafting ? 'Drafting…' : comments.trim() ? 'Redraft with AI' : 'Draft with AI'}
              </button>
            </div>
            <textarea value={comments} onChange={e => setComments(e.target.value)} rows={5} placeholder="Overall condition, anything notable about the vehicle… or tap “Draft with AI” to write this from the results above." className={`${inp} min-h-[110px]`} />
            {draftErr && <p className="text-xs font-semibold text-torqued-red" role="alert">{draftErr}</p>}
            <p className="text-xs text-muted">AI drafts from your Pass / Attention / Fail results and notes — check it before completing. Items marked “Recommend” are listed under Recommendations in the report automatically.</p>
          </Card>

          {savedMsg && <p className={cn('text-sm font-bold', savedMsg.startsWith('✓') ? 'text-emerald-500' : 'text-torqued-red')}>{savedMsg}</p>}
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" className="border-border text-foreground" disabled={saving} onClick={() => save(false)}>Save progress</Button>
            <Button className="bg-torqued-red text-white" disabled={saving} onClick={() => save(true)}>Complete inspection</Button>
            <Button variant="outline" className="border-border text-foreground" onClick={downloadPDF}>Download PDF report</Button>
            {onPrint && <Button variant="outline" className="border-border text-foreground" onClick={() => onPrint({
              rego: rego.toUpperCase(), vehicle: [vehicle?.year, vehicle?.make, vehicle?.model].filter(Boolean).join(' '),
              name: custName, email: custEmail, mileage, saved: buildChecklist(), comments,
            })}>Print checklist</Button>}
            {saved.jobId && saved.rego === rego.toUpperCase().trim() && onInvoice && (
              <Button variant="outline" className="border-border text-foreground" onClick={() => onInvoice(saved.jobId!)}>Download tax invoice</Button>
            )}
          </div>
        </>
      )}
    </div>
  );
};
