// Insurance is hidden until an admin switches it on. Staff who have signed in on /insurance keep their admin
// key for the tab (never in localStorage) and send it with each request, which is what opens the pages to them.
import { useEffect, useState } from 'react';
import { customerFetch } from './customerFetch';

const KEY = 'torqued_mbi_staff';
export const INTENT_KEY = 'torqued_mbi_intent';   // 'quote' | 'claim': where the customer portal opens
export const getStaffKey = () => { try { return sessionStorage.getItem(KEY) || ''; } catch { return ''; } };
export const setStaffKey = (k: string) => { try { k ? sessionStorage.setItem(KEY, k) : sessionStorage.removeItem(KEY); } catch { /* blocked */ } };

const withStaff = (init: RequestInit = {}): RequestInit => {
  const k = getStaffKey();
  if (!k) return init;
  const headers = new Headers(init.headers || {});
  headers.set('X-Admin-Key', k);
  return { ...init, headers };
};
export const mbiFetch = (url: string, init: RequestInit = {}) => customerFetch(url, withStaff(init));

export interface MbiStatus { ready: boolean; open: boolean; staff: boolean }
export async function loadMbiStatus(): Promise<MbiStatus> {
  try {
    const r = await fetch('/api/mbi/status', withStaff());
    if (!r.ok) return { ready: false, open: false, staff: false };
    return await r.json();
  } catch { return { ready: false, open: false, staff: false }; }
}

/** Whether to show insurance at all: it is switched on, or a signed-in admin is previewing. */
export function useMbiAccess() {
  const [s, setS] = useState<MbiStatus | null>(null);
  useEffect(() => { let live = true; loadMbiStatus().then(v => { if (live) setS(v); }); return () => { live = false; }; }, []);
  return { loading: s === null, visible: !!s && s.ready && (s.open || s.staff), preview: !!s && !s.open && s.staff };
}

/** Open a PDF the server builds (it needs the sign-in headers, so a plain link won't do). */
export async function openPdf(url: string, fetcher: (u: string) => Promise<Response> = mbiFetch): Promise<string | null> {
  const win = window.open('', '_blank');   // opened first, so the click isn't blocked as a pop-up
  try {
    const r = await fetcher(url);
    if (!r.ok) { win?.close(); return (await r.json().catch(() => ({}))).error || 'Could not make the document.'; }
    const href = URL.createObjectURL(await r.blob());
    if (win) win.location.href = href; else window.location.href = href;
    return null;
  } catch { win?.close(); return 'Could not connect.'; }
}

export const money = (n: number | null | undefined) => n == null ? '—' : `$${Number(n).toLocaleString('en-NZ', { minimumFractionDigits: Number.isInteger(Number(n)) ? 0 : 2, maximumFractionDigits: 2 })}`;
