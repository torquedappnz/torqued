// The workshop picks a pre-priced job and gets the price a customer would be quoted.
import React, { useEffect, useState } from 'react';
import { pricedJobs, type PricedJob } from '../lib/jobPricing';

interface Props {
  rego?: string; make?: string; model?: string; year?: number | string; isEV?: boolean;
  mechanicId: string;
  selected: string[];
  onToggle: (job: PricedJob) => void;
}

export function PricedJobs({ rego, make, model, year, isEV, mechanicId, selected, onToggle }: Props) {
  const plate = (rego || '').trim().toUpperCase();
  const car = plate.length >= 2 || !!(make?.trim() && model?.trim());
  const [state, setState] = useState<{ key: string; jobs: PricedJob[] }>({ key: '', jobs: [] });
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
  return (
    <div className="space-y-2">
      <p className="text-xs font-bold uppercase tracking-wide text-muted">Priced jobs</p>
      {!car ? <p className="text-xs text-muted">Enter a rego, or a make and model, to see set prices.</p>
        : loading ? <p className="text-xs text-muted" role="status">Working out prices…</p>
        : !state.jobs.length ? <p className="text-xs text-muted">No set prices for this car. Add the work as parts and labour.</p>
        : <>
          <div className="flex flex-wrap gap-2">
            {state.jobs.filter(job => !job.needs || selected.includes(job.id) || job.needs.some(id => selected.includes(id))).map(job => {
              const on = selected.includes(job.id);
              return (
                <button key={job.id} type="button" aria-pressed={on} onClick={() => onToggle(job)} title={job.lines.map(l => `${l.label} $${l.amount}`).join(' · ')}
                  className={`px-3 h-10 rounded-xl text-sm font-semibold border transition-colors ${on ? 'bg-torqued-red text-white border-torqued-red' : 'border-border text-foreground hover:border-torqued-red'}`}>
                  {job.name} <span className={on ? 'text-white/80' : 'text-muted'}>${job.total.toLocaleString('en-NZ')}</span>
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted">The price a customer is quoted, with your labour rate, shop fee and stock. Labour and shop fee are included.</p>
        </>}
    </div>
  );
}
