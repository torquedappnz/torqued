// Pick a drop-off day from a month calendar, then a time. Value is 'YYYY-MM-DDTHH:mm' (NZ wall clock).
import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const pad = (n: number) => String(n).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const clock = (t: string) => { const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? 'am' : 'pm'}`; };
// Half hours through a usual day, for a day the workshop's opening hours don't cover.
const USUAL = Array.from({ length: 18 }, (_, i) => `${pad(8 + Math.floor(i / 2))}:${i % 2 ? '30' : '00'}`);

export function BookingDatePicker({ mechanicId, value, onChange }: { mechanicId: string; value: string; onChange: (v: string) => void }) {
  const [day, time] = [value.slice(0, 10), value.slice(11, 16)];
  const today = iso(new Date());
  const [month, setMonth] = useState(() => { const d = day ? new Date(`${day}T00:00:00`) : new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });
  const [open, setOpen] = useState<Record<string, string[]>>({});
  useEffect(() => {
    fetch(`/api/mechanic/${encodeURIComponent(mechanicId)}/dropoff-slots`).then(r => r.ok ? r.json() : null)
      .then(d => setOpen(Object.fromEntries((d?.days || []).map((x: any) => [x.date, x.times])))).catch(() => {});
  }, [mechanicId]);

  const known = Object.keys(open).sort();
  // Within the days the server listed, a missing one is a day the workshop is shut.
  const shut = (d: string) => known.length > 0 && d >= known[0] && d <= known[known.length - 1] && !open[d];
  const first = (month.getDay() + 6) % 7;
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const move = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1));
  const atStart = iso(month) <= today.slice(0, 8) + '01';

  return (
    <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <div>
        <div className="flex items-center justify-between mb-2">
          <button type="button" aria-label="Previous month" disabled={atStart} onClick={() => move(-1)} className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:bg-card disabled:opacity-30"><ChevronLeft size={16} /></button>
          <p className="text-sm font-bold text-foreground">{month.toLocaleDateString('en-NZ', { month: 'long', year: 'numeric' })}</p>
          <button type="button" aria-label="Next month" onClick={() => move(1)} className="w-8 h-8 rounded-lg flex items-center justify-center text-muted hover:bg-card"><ChevronRight size={16} /></button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center">
          {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map(d => <span key={d} className="text-[10px] font-bold uppercase text-muted py-1">{d}</span>)}
          {Array.from({ length: first }, (_, i) => <span key={`gap${i}`} />)}
          {Array.from({ length: days }, (_, i) => {
            const d = iso(new Date(month.getFullYear(), month.getMonth(), i + 1));
            const on = d === day;
            return (
              <button key={d} type="button" disabled={d < today} aria-pressed={on} title={shut(d) ? 'You’re closed this day' : undefined}
                onClick={() => onChange(`${d}T${time || (open[d] || USUAL)[0]}`)}
                className={`h-9 rounded-lg text-sm font-semibold transition-colors disabled:opacity-25 ${on ? 'bg-torqued-red text-white' : shut(d) ? 'text-muted/60 hover:bg-card' : 'text-foreground hover:bg-card'} ${d === today && !on ? 'ring-1 ring-torqued-red/50' : ''}`}>
                {i + 1}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-muted h-8 flex items-center mb-2">
          {day ? new Date(`${day}T00:00:00`).toLocaleDateString('en-NZ', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Drop-off time'}
        </p>
        {!day ? <p className="text-sm text-muted">Pick a day first.</p> : <>
          {shut(day) && <p className="text-xs font-semibold text-amber-600 mb-2">You’re closed that day. You can still book it.</p>}
          <div className="grid grid-cols-3 gap-1.5 max-h-44 overflow-y-auto">
            {(open[day] || USUAL).map(t => (
              <button key={t} type="button" aria-pressed={t === time} onClick={() => onChange(`${day}T${t}`)}
                className={`h-8 rounded-lg text-xs font-semibold border ${t === time ? 'bg-torqued-red text-white border-torqued-red' : 'border-border text-foreground hover:border-torqued-red'}`}>{clock(t)}</button>
            ))}
          </div>
          <label className="mt-2 flex items-center gap-2 text-xs text-muted">Other time
            <input type="time" value={time} onChange={e => { if (e.target.value) onChange(`${day}T${e.target.value}`); }} className="bg-background border border-border rounded-lg px-2 h-8 text-xs text-foreground" />
          </label>
        </>}
      </div>
    </div>
  );
}
