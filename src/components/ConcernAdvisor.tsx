import React, { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Clock, HelpCircle } from 'lucide-react';
import { cn } from '../utils';

// Diagnostic Inspection: warning lights, fault codes, and careful AI guidance once the
// customer stops typing. It suggests what it *could* be — the workshop does the diagnosis.

export const WARNING_LIGHTS = [
  'Engine light (steady)', 'Engine light (flashing)', 'Oil pressure (red)', 'Temperature (red)', 'Brake warning',
  'Battery / charging', 'ABS', 'Airbag / SRS', 'Tyre pressure', 'Glow plug / DPF', 'Transmission', 'Power steering',
] as const;

export const FAULT_CODE = /\b[PBCU][0-9A-F]{4}(?:[0-9A-F]{2})?\b/gi;
export const parseFaultCodes = (s: string): string[] => [...new Set((s.match(FAULT_CODE) || []).map(c => c.toUpperCase()))];

/** What the workshop receives: the customer's own words plus lights and codes (never the AI's guesses). */
export function concernForWorkshop(text: string, lights: string[], codes: string): string {
  return [text.trim(), lights.length ? `Warning lights: ${lights.join(', ')}` : '', codes.trim() ? `Fault codes: ${parseFaultCodes(codes).join(', ') || codes.trim()}` : ''].filter(Boolean).join('\n');
}

interface Advice {
  urgency: 'stop' | 'soon' | 'routine' | 'unknown';
  urgencyReason: string;
  summary: string;
  codes?: { code: string; meaning: string | null }[];
  possibleCauses: { name: string; why: string }[];
  questions: string[];
}

const URGENCY = {
  stop: { label: 'Stop driving and get it checked', cls: 'bg-torqued-red/10 border-torqued-red/40 text-torqued-red', Icon: AlertTriangle },
  soon: { label: 'Book soon', cls: 'bg-amber-500/10 border-amber-500/40 text-amber-600 dark:text-amber-400', Icon: Clock },
  routine: { label: 'Doesn’t sound urgent', cls: 'bg-emerald-500/10 border-emerald-500/40 text-emerald-600 dark:text-emerald-400', Icon: CheckCircle2 },
  unknown: { label: 'We need a bit more detail', cls: 'bg-background border-border text-foreground', Icon: HelpCircle },
};

export const ConcernAdvisor: React.FC<{
  concern: string;
  lights: string[]; setLights: (l: string[]) => void;
  codes: string; setCodes: (c: string) => void;
  vehicle: { make?: string; model?: string; year?: number; variant?: string } | null;
  mileage?: string;
  ownerId?: string | null;
}> = ({ concern, lights, setLights, codes, setCodes, vehicle, mileage, ownerId }) => {
  const [advice, setAdvice] = useState<Advice | null>(null);
  const [status, setStatus] = useState<'idle' | 'thinking' | 'error' | 'off'>('idle');
  const askedFor = useRef('');

  const enough = concern.trim().length >= 12 || lights.length > 0 || parseFaultCodes(codes).length > 0;
  const key = JSON.stringify([concern.trim().replace(/\s+/g, ' '), lights, parseFaultCodes(codes), vehicle?.make, vehicle?.model]);

  useEffect(() => {
    if (status === 'off') return;
    if (!enough) { setAdvice(null); setStatus('idle'); askedFor.current = ''; return; }
    if (key === askedFor.current) return;
    const ctrl = new AbortController();
    // Wait until they've finished typing.
    const t = setTimeout(async () => {
      askedFor.current = key;
      setStatus('thinking');
      try {
        const r = await fetch('/api/ai/diagnostic-advice', {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal,
          body: JSON.stringify({ concern: concern.trim(), lights, codes: parseFaultCodes(codes), vehicle, mileage, ownerId }),
        });
        const d = await r.json().catch(() => ({}));
        if (d.disabled) { setStatus('off'); setAdvice(null); return; }
        if (!r.ok || !d.advice) throw new Error('no advice');
        setAdvice(d.advice); setStatus('idle');
      } catch {
        if (ctrl.signal.aborted) { if (askedFor.current === key) askedFor.current = ''; return; }
        setAdvice(null); setStatus('error');
      }
    }, 1500);
    return () => { clearTimeout(t); ctrl.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enough]);

  const badCodes = codes.trim() && !parseFaultCodes(codes).length;
  const u = advice ? URGENCY[advice.urgency] : null;

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <p className="text-sm font-semibold text-foreground" id="lights-label">Any warning lights? <span className="font-normal text-muted">Optional</span></p>
        <div className="flex flex-wrap gap-2" role="group" aria-labelledby="lights-label">
          {WARNING_LIGHTS.map(l => {
            const on = lights.includes(l);
            return (
              <button key={l} type="button" aria-pressed={on} onClick={() => setLights(on ? lights.filter(x => x !== l) : [...lights, l])}
                className={cn('h-9 px-3 rounded-xl border text-sm transition-colors', on ? 'border-torqued-red bg-torqued-red/10 text-torqued-red font-semibold' : 'border-border bg-card text-foreground hover:border-foreground/30')}>{l}</button>
            );
          })}
        </div>
      </div>
      <div className="space-y-2">
        <label htmlFor="fault-codes" className="text-sm font-semibold text-foreground block">Fault codes from a scan tool <span className="font-normal text-muted">Optional</span></label>
        <input id="fault-codes" value={codes} onChange={e => setCodes(e.target.value.toUpperCase())} placeholder="e.g. P0301, P0420" autoCapitalize="characters" autoComplete="off"
          className="w-full bg-background border border-border rounded-xl px-4 h-11 text-sm text-foreground outline-none focus:border-torqued-red/50" />
        {badCodes && <p className="text-xs text-muted">Codes are a letter and four digits, like P0301.</p>}
      </div>

      <div aria-live="polite">
        {status === 'thinking' && (
          <div className="flex items-center gap-3 py-3 px-4 bg-card rounded-2xl border border-border">
            <div className="w-4 h-4 border-2 border-torqued-red/30 border-t-torqued-red rounded-full animate-spin shrink-0" />
            <p className="text-sm text-muted">Reading what you’ve told us…</p>
          </div>
        )}
        {status === 'error' && <p className="text-sm text-muted">We couldn’t load guidance just now. You can still book — your mechanic will see everything above.</p>}
        {status === 'idle' && advice && u && (
          <section className="bg-card border border-border rounded-3xl p-5 space-y-4" aria-label="What it could be">
            <div className={cn('rounded-xl border px-3 py-2.5 flex items-start gap-2.5', u.cls)}>
              <u.Icon size={18} className="shrink-0 mt-0.5" aria-hidden />
              <p className="text-sm"><span className="font-bold">{u.label}.</span> {advice.urgencyReason}</p>
            </div>
            {advice.summary && <p className="text-sm text-foreground leading-relaxed">{advice.summary}</p>}
            {!!advice.codes?.length && (
              <ul className="space-y-1">
                {advice.codes.map(c => <li key={c.code} className="text-sm text-muted"><span className="font-semibold text-foreground tabular-nums">{c.code}</span> {c.meaning ? `— ${c.meaning}` : '— specific to the maker; your mechanic will look it up'}</li>)}
              </ul>
            )}
            {advice.possibleCauses.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-bold text-foreground">It could be</p>
                <ul className="space-y-2">
                  {advice.possibleCauses.map((c, i) => (
                    <li key={i} className="text-sm leading-relaxed pl-4 border-l-2 border-border"><span className="font-semibold text-foreground">{c.name}</span>{c.why && <span className="text-muted"> — {c.why}</span>}</li>
                  ))}
                </ul>
              </div>
            )}
            {advice.questions.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-sm font-bold text-foreground">Add this above if you know it</p>
                <ul className="list-disc pl-5 space-y-1 text-sm text-muted">{advice.questions.map((q, i) => <li key={i}>{q}</li>)}</ul>
              </div>
            )}
            <p className="text-xs text-muted border-t border-border pt-3">AI guidance from what you’ve typed, not a diagnosis. Different faults can look the same, so your mechanic will test the car before recommending repairs.</p>
          </section>
        )}
      </div>
    </div>
  );
};
