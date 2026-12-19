// Booking widget settings, live preview, services and the snippet to paste.
import React, { useEffect, useRef, useState } from 'react';
import { Card } from './Card';
import { Button } from './Button';
import { api, inputCls } from './ImportedRecords';
import { contrast, slugify, textOn, type WidgetSettings as Settings } from '../lib/widget';
import { widgetSubheadline } from '../lib/payments';

interface JobType { id: string; name: string; description: string | null; price_cents: number | null; online: boolean; }
const outline = 'text-foreground border-border';
const label = 'text-[10px] font-black uppercase tracking-widest text-muted block mb-1';

export function WidgetSettings({ onUpgrade }: { onUpgrade: () => void }) {
  const [s, setS] = useState<Settings | null>(null);
  const [types, setTypes] = useState<JobType[]>([]);
  const [allowed, setAllowed] = useState(true);
  const [live, setLive] = useState<Settings | null>(null);   // what's saved
  const [domains, setDomains] = useState('');
  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [mobile, setMobile] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const frame = useRef<HTMLIFrameElement>(null);
  const [ready, setReady] = useState(0);

  useEffect(() => {
    api('/api/mechanic/widget').then(d => { setS(d.settings); setLive(d.saved ? d.settings : null); setTypes(d.jobTypes); setAllowed(d.allowed); setDomains(d.settings.allowed_domains.join('\n')); })
      .catch(e => setError(e.message));
  }, []);
  useEffect(() => {
    const onMessage = (e: MessageEvent) => { if (e.origin === window.location.origin && e.data?.type === 'torqued:preview-ready') setReady(n => n + 1); };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);
  useEffect(() => {
    if (!s || !ready) return;
    const shown = types.filter(t => t.online && (!s.services_shown?.length || s.services_shown.includes(t.id)));
    const next = [1, 2, 3, 4].map(i => new Date(Date.now() + i * 864e5));
    frame.current?.contentWindow?.postMessage({ type: 'torqued:preview', config: {
      name: s.display_name, logo: s.logo_url, primary: s.primary_colour, primaryText: textOn(s.primary_colour), accent: s.accent_colour, font: s.font_choice, corners: s.corner_style,
      showPrices: s.show_prices, badge: true, headline: s.headline || `Book with ${s.display_name} online`,
      subheadline: widgetSubheadline(s.subheadline, [], s.show_prices && shown.some(t => t.price_cents != null)),
      services: shown.map(t => ({ id: t.id, name: t.name, description: t.description, priceCents: s.show_prices ? t.price_cents : null })),
      days: next.map(d => ({ date: d.toISOString().slice(0, 10), label: d.toLocaleDateString('en-NZ', { weekday: 'short', day: 'numeric', month: 'short' }), times: ['08:00', '08:30', '09:00', '09:30'] })), turnstileKey: null,
    } }, window.location.origin);
  }, [s, types, ready]);

  if (!s) return <div className="space-y-6">{error ? <p role="alert" className="text-sm font-bold text-torqued-red">{error}</p> : <p className="text-sm text-muted">Loading…</p>}</div>;

  const set = (patch: Partial<Settings>) => setS(v => ({ ...v!, ...patch }));
  const act = async (work: () => Promise<void>) => {
    setBusy(true); setError(''); setNotice('');
    try { await work(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); }
  };
  const save = (enabled = s.enabled) => act(async () => {
    const d = await api('/api/mechanic/widget', { settings: { ...s, enabled, allowed_domains: domains.split(/[\s,]+/).filter(Boolean) } });
    setS(d.settings); setLive(d.settings); setDomains(d.settings.allowed_domains.join('\n'));
    setNotice(d.settings.enabled ? 'Saved. Your booking page is live.' : 'Saved. The booking page is off.');
  });
  const jobType = (body: object) => act(async () => setTypes((await api('/api/mechanic/widget/job-type', body)).jobTypes));
  const copy = (text: string) => navigator.clipboard?.writeText(text).then(() => setNotice('Copied.'));

  const slug = live?.slug || s.slug;
  const origin = window.location.origin;
  const link = `${origin}/book/${slug}`;
  const snippets = [
    ['On a page', `<div id="torqued-booking" data-workshop="${slug}"></div>\n<script src="${origin}/widget/v1/embed.js" async></script>`],
    ['Floating “Book now” button', `<div id="torqued-booking" data-workshop="${slug}" data-variant="button" data-colour="${s.primary_colour}"></div>\n<script src="${origin}/widget/v1/embed.js" async></script>`],
    ['If your site builder removes scripts', `<iframe src="${link}?embed=1" title="Book online" style="width:100%;max-width:600px;height:900px;border:0"></iframe>`],
    ['Link for Facebook or Google Business', link],
  ];
  const lowContrast = contrast(s.primary_colour, '#ffffff') < 4.5;

  return (
    <div className="space-y-6">
      {!allowed && <Card className="p-6 space-y-3">
        <p className="text-sm text-foreground">Online booking is on the <b>Pro</b> and <b>Max</b> plans. You can set it up and preview it now.</p>
        <Button size="sm" className="bg-torqued-red text-white" onClick={onUpgrade}>See Pro plan</Button>
      </Card>}
      {error && <p role="alert" className="text-sm font-bold text-torqued-red">{error}</p>}
      {notice && <p role="status" className="text-sm font-bold text-emerald-500">{notice}</p>}

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="space-y-6">
          <Card className="p-6 space-y-4">
            <h3 className="text-lg font-bold text-foreground">Look</h3>
            <label className="block"><span className={label}>Name customers know you by</span><input className={`${inputCls} w-full`} value={s.display_name} onChange={e => set({ display_name: e.target.value })} /></label>
            <label className="block"><span className={label}>Web address: {origin.replace(/^https?:\/\//, '')}/book/…</span><input className={`${inputCls} w-full`} value={s.slug} onChange={e => set({ slug: e.target.value.toLowerCase() })} onBlur={() => set({ slug: slugify(s.slug) })} /></label>
            <label className="block"><span className={label}>Logo link (https)</span><input className={`${inputCls} w-full`} placeholder="https://…/logo.png" value={s.logo_url || ''} onChange={e => set({ logo_url: e.target.value })} /></label>
            <div className="grid grid-cols-2 gap-3">
              {([['primary_colour', 'Button colour'], ['accent_colour', 'Heading colour']] as const).map(([key, text]) => (
                <label key={key} className="block"><span className={label}>{text}</span><input type="color" className="w-full h-10 bg-transparent cursor-pointer" value={s[key]} onChange={e => set({ [key]: e.target.value })} /></label>
              ))}
              <label className="block"><span className={label}>Font</span><select className={`${inputCls} w-full`} value={s.font_choice} onChange={e => set({ font_choice: e.target.value as Settings['font_choice'] })}><option value="system">Standard</option><option value="serif">Serif</option><option value="rounded">Rounded</option></select></label>
              <label className="block"><span className={label}>Corners</span><select className={`${inputCls} w-full`} value={s.corner_style} onChange={e => set({ corner_style: e.target.value as Settings['corner_style'] })}><option value="square">Square</option><option value="rounded">Rounded</option><option value="pill">Pill</option></select></label>
            </div>
            {lowContrast && <p className="text-xs font-bold text-amber-500">That button colour is hard to see against white. Choose a darker one.</p>}
            <label className="block"><span className={label}>Headline</span><input className={`${inputCls} w-full`} placeholder={`Book with ${s.display_name} online`} value={s.headline || ''} onChange={e => set({ headline: e.target.value })} /></label>
            <label className="block"><span className={label}>Line under it</span><input className={`${inputCls} w-full`} placeholder="Instant quotes" value={s.subheadline || ''} onChange={e => set({ subheadline: e.target.value })} /></label>
            <p className="text-xs text-muted">Claims like “instant quotes” or “flexible payments” only show while they’re true.</p>
          </Card>

          <Card className="p-6 space-y-3">
            <h3 className="text-lg font-bold text-foreground">Services customers can book</h3>
            {types.map(t => (
              <div key={t.id} className="flex items-center gap-2 flex-wrap text-sm">
                <label className="flex items-center gap-2 flex-1 min-w-40 text-foreground"><input type="checkbox" checked={t.online} disabled={busy} onChange={e => jobType({ id: t.id, online: e.target.checked })} /> {t.name}</label>
                <input aria-label={`Price for ${t.name}`} className={`${inputCls} w-28`} inputMode="decimal" placeholder="Quote" defaultValue={t.price_cents != null ? (t.price_cents / 100).toFixed(2) : ''}
                  onBlur={e => { const v = e.target.value.trim(); const was = t.price_cents != null ? (t.price_cents / 100).toFixed(2) : ''; if (v !== was) jobType({ id: t.id, price: v }); }} />
                <button type="button" className="text-xs font-bold text-torqued-red" onClick={() => jobType({ id: t.id, delete: true })}>Remove</button>
              </div>
            ))}
            <form className="flex gap-2 flex-wrap" onSubmit={e => { e.preventDefault(); if (!newName.trim()) return; jobType({ name: newName, price: newPrice, online: true }); setNewName(''); setNewPrice(''); }}>
              <input aria-label="New service name" className={`${inputCls} flex-1 min-w-40`} placeholder="e.g. Warrant of Fitness" value={newName} onChange={e => setNewName(e.target.value)} />
              <input aria-label="New service price" className={`${inputCls} w-28`} inputMode="decimal" placeholder="Price" value={newPrice} onChange={e => setNewPrice(e.target.value)} />
              <Button size="sm" variant="outline" className={outline} disabled={busy || !newName.trim()}>Add</Button>
            </form>
            <label className="flex items-center gap-2 text-sm text-foreground"><input type="checkbox" checked={s.show_prices} onChange={e => set({ show_prices: e.target.checked })} /> Show prices (incl. GST)</label>
          </Card>

          <Card className="p-6 space-y-3">
            <h3 className="text-lg font-bold text-foreground">Payment and security</h3>
            <p className="text-sm text-muted">Customers pay at your workshop. Deposits, card, Afterpay and Klarna need Stripe Connect, which isn’t set up yet.</p>
            <label className="block"><span className={label}>Only allow these websites to show the widget (one per line; empty = any)</span>
              <textarea className={`${inputCls} w-full h-20 py-2`} placeholder="yourworkshop.co.nz" value={domains} onChange={e => setDomains(e.target.value)} /></label>
          </Card>

          <div className="flex gap-2 flex-wrap">
            <Button size="sm" className="bg-torqued-red text-white" disabled={busy} onClick={() => save()}>Save</Button>
            {allowed && <Button size="sm" variant="outline" className={outline} disabled={busy} onClick={() => save(!live?.enabled)}>{live?.enabled ? 'Turn booking page off' : 'Save and turn on'}</Button>}
          </div>
        </div>

        <div className="space-y-6">
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-foreground">Preview</h3>
              <div className="flex gap-1">{([['Desktop', false], ['Mobile', true]] as const).map(([t, m]) => <button key={t} type="button" aria-pressed={mobile === m} onClick={() => setMobile(m)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold ${mobile === m ? 'bg-torqued-red text-white' : 'text-muted'}`}>{t}</button>)}</div>
            </div>
            <iframe ref={frame} title="Widget preview" src="/book/preview?preview=1" className="bg-white rounded-xl border border-border mx-auto block h-[640px]" style={{ width: mobile ? 375 : '100%', maxWidth: '100%' }} />
          </Card>
          {live && <Card className="p-6 space-y-4">
            <h3 className="text-lg font-bold text-foreground">Add it to your website</h3>
            {!live.enabled && <p className="text-sm font-bold text-amber-500">Turn the booking page on before you add it.</p>}
            {snippets.map(([title, code]) => <div key={title}>
              <span className={label}>{title}</span>
              <pre className="bg-background border border-border rounded-xl p-3 text-[11px] text-foreground whitespace-pre-wrap break-all">{code}</pre>
              <button type="button" className="text-xs font-bold text-torqued-red" onClick={() => copy(code)}>Copy</button>
            </div>)}
            <div className="text-xs text-muted space-y-1">
              <p><b>Wix:</b> Add → Embed Code → Embed HTML, and paste the iframe.</p>
              <p><b>Squarespace:</b> add a Code block and paste the “On a page” snippet (needs a Business plan or higher; otherwise use an Embed block with the link).</p>
              <p><b>WordPress:</b> add a Custom HTML block and paste the “On a page” snippet.</p>
              <p><b>Shopify:</b> Online Store → Pages → your page → “&lt;&gt;” view, and paste the “On a page” snippet.</p>
            </div>
          </Card>}
        </div>
      </div>
    </div>
  );
}
