// The workshop picks a pre-priced job and gets the price a customer would be quoted. Anything
// without a set price is added as a line of its own to price by hand.
import React, { useEffect, useState } from 'react';
import { pricedJobs, type PricedJob } from '../lib/jobPricing';

interface Props {
  rego?: string; make?: string; model?: string; year?: number | string; isEV?: boolean;
  mechanicId: string;
  selected: string[];
  onToggle: (job: PricedJob) => void;
  onManual?: (name: string) => void;
}

// Other words people search for.
const ALSO: Record<string, string> = {
  oil: 'oil change filter', full: 'full major service', wof: 'warrant', timing: 'cambelt timing belt chain', timing_chain_full: 'cambelt',
  brakes_front_pads: 'discs', brakes_front_rotors: 'discs brake', brakes_rear_pads: 'discs', brakes_rear_rotors: 'discs brake',
  transmission: 'gearbox auto fluid atf cvt', diag_inspection: 'fault scan check engine light', spark_plugs: 'tune up',
  cabin_filter: 'pollen', coolant_flush: 'radiator antifreeze', brake_fluid: 'bleed', water_pump: 'thermostat', ppi: 'ppi pre purchase',
};
const matches = (job: PricedJob, query: string) => {
  const text = `${job.name} ${ALSO[job.id] || ''}`.toLowerCase();
  return query.toLowerCase().split(/\s+/).filter(Boolean).every(word => text.includes(word));
};

export function PricedJobs({ rego, make, model, year, isEV, mechanicId, selected, onToggle, onManual }: Props) {
  const plate = (rego || '').trim().toUpperCase();
  const car = plate.length >= 2 || !!(make?.trim() && model?.trim());
  const [state, setState] = useState<{ key: string; jobs: PricedJob[] }>({ key: '', jobs: [] });
  const [search, setSearch] = useState('');
  const query = new URLSearchParams({ mechanic: mechanicId, ...(plate ? { rego: plate } : {}),
    ...(make?.trim() ? { make: make.trim() } : {}), ...(model?.trim() ? { model: model.trim() } : {}), ...(year ? { year: String(year) } : {}) }).toString();

  useEffect(() => {
    if (!car) return;
    let current = true;
    const wait = setTimeout(() => {
      fetch(`/api/fleet-prices?${query}`).then(r => r.json())
        .then(d => { if (current) setState({ key: query, jobs: pricedJobs(d, isEV) }); })
        .catch(() => { if (current) setState({ key: query, jobs: [] }); });
    }, 500);
    return () => { current = false; clearTimeout(wait); };
  }, [query, car, isEV]);

  const loading = car && state.key !== query;
  const offered = car && !loading
    ? state.jobs.filter(job => !job.needs || selected.includes(job.id) || job.needs.some(id => selected.includes(id))) : [];
  const typed = search.trim();
  const found = offered.filter(job => matches(job, typed));
  // What's picked stays in view whatever is searched for.
  const shown = [...offered.filter(j => selected.includes(j.id)), ...found.filter(j => !selected.includes(j.id))];
  const picked = offered.filter(j => selected.includes(j.id));
  const addManual = () => { if (typed && onManual) { onManual(typed); setSearch(''); } };

  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-xs font-bold uppercase tracking-wide text-muted">Priced jobs</p>
        {!!picked.length && <p className="text-xs font-semibold text-foreground">{picked.length} picked · ${picked.reduce((t, j) => t + j.total, 0).toLocaleString('en-NZ')}</p>}
      </div>
      <input value={search} onChange={e => setSearch(e.target.value)} aria-label="Search jobs"
        onKeyDown={e => { if (e.key !== 'Enter') return; e.preventDefault(); if (found.length === 1) { onToggle(found[0]); setSearch(''); } else if (!found.length) addManual(); }}
        placeholder="Search jobs, e.g. brakes or oil change" className="w-full bg-background border border-border rounded-lg px-3 h-9 text-sm text-foreground outline-none focus:border-torqued-red" />
      {loading && <p className="text-xs text-muted" role="status">Working out prices…</p>}
      {!!shown.length && (
        <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
          {shown.map(job => {
            const on = selected.includes(job.id);
            return (
              <button key={job.id} type="button" aria-pressed={on} onClick={() => onToggle(job)} title={job.lines.map(l => `${l.label} $${l.amount}`).join(' · ')}
                className={`px-2.5 h-8 rounded-lg text-xs font-semibold border transition-colors ${on ? 'bg-torqued-red text-white border-torqued-red' : 'border-border text-foreground hover:border-torqued-red'}`}>
                {job.name} <span className={on ? 'text-white/80' : 'text-muted'}>${job.total.toLocaleString('en-NZ')}</span>
              </button>
            );
          })}
        </div>
      )}
      {typed && !loading && !found.length && onManual ? (
        <button type="button" onClick={addManual} className="w-full text-left rounded-lg border border-dashed border-torqued-red/50 px-3 py-2 text-sm text-foreground hover:bg-torqued-red/5">
          No set price for “{typed}”. <span className="font-bold text-torqued-red">Quote it manually →</span>
        </button>
      ) : !loading && !offered.length ? (
        <p className="text-xs text-muted">{!car ? 'Enter a rego, or a make and model, to see set prices.' : 'No set prices for this car.'} Type a job above to quote it manually.</p>
      ) : null}
    </div>
  );
}
