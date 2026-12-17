import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { KeyRound, Search, MapPin, ChevronRight, Info, Lock, CheckCircle2, Star, Calendar, CreditCard, Car, History, Wrench, AlertTriangle, Plus, Edit2, ArrowLeft, Clock, Sun, Moon, Monitor, Download, Ticket, Mail, Send, Smartphone, X, Upload, Sparkles, Camera, Settings, Trash2, Repeat } from 'lucide-react';
import { jsPDF } from 'jspdf';
import { Logo } from '../components/Logo';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { Card } from '../components/Card';
import { SERVICES, MOCK_MECHANICS, MOCK_VEHICLE, MOCK_VEHICLES } from '../constants';
import { Vehicle, Mechanic, Service, Job, UserServiceItem } from '../types';
import { cn } from '../utils';
import { useTheme } from '../context/ThemeContext';

import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { customerFetch, CUSTOMER_SESSION_KEY, CUSTOMER_AUTH_EXPIRED_EVENT } from '../lib/customerFetch';
import { ConcernAdvisor, concernForWorkshop, parseFaultCodes } from '../components/ConcernAdvisor';
import { cityFromCoords, cityFromText } from '../lib/nzCities';
import { authPasskey, registerPasskey, passkeysSupported, hasPasskey, listPasskeys, deletePasskey, describePasskey } from '../lib/passkey';

const BRAND_LOGOS: Record<string, string> = {
  volkswagen: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Volkswagen_logo_2019.svg/120px-Volkswagen_logo_2019.svg.png',
  vw: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Volkswagen_logo_2019.svg/120px-Volkswagen_logo_2019.svg.png',
  toyota: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9d/Toyota_carlogo.svg/120px-Toyota_carlogo.svg.png',
  lexus: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Lexus_division_emblem.svg/120px-Lexus_division_emblem.svg.png',
  audi: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/92/Audi-Logo_2016.svg/120px-Audi-Logo_2016.svg.png',
  skoda: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e8/ŠKODA_AUTO_logo.svg/120px-ŠKODA_AUTO_logo.svg.png',
  ford: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Ford_logo_flat.svg/120px-Ford_logo_flat.svg.png',
  nissan: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/2a/Nissan_2020_logo.svg/120px-Nissan_2020_logo.svg.png',
  honda: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/38/Honda.svg/120px-Honda.svg.png',
  mazda: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/10/Mazda_logo.svg/120px-Mazda_logo.svg.png',
  hyundai: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Hyundai_Motor_Company_logo.svg/120px-Hyundai_Motor_Company_logo.svg.png',
  kia: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/Kia-logo.svg/120px-Kia-logo.svg.png',
  subaru: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/Subaru_logo.svg/120px-Subaru_logo.svg.png',
  mitsubishi: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8e/Mitsubishi_logo.svg/120px-Mitsubishi_logo.svg.png',
  suzuki: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/Suzuki_logo_2.svg/120px-Suzuki_logo_2.svg.png',
  mercedes: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/Mercedes-Logo.svg/120px-Mercedes-Logo.svg.png',
  'mercedes-benz': 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/90/Mercedes-Logo.svg/120px-Mercedes-Logo.svg.png',
  bmw: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/BMW.svg/120px-BMW.svg.png',
  tesla: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bb/Tesla_T_symbol.svg/120px-Tesla_T_symbol.svg.png',
  byd: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/99/BYD_Auto_logo.svg/120px-BYD_Auto_logo.svg.png',
  holden: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/41/Holden_logo.svg/120px-Holden_logo.svg.png',
  isuzu: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/9d/Isuzu_logo.svg/120px-Isuzu_logo.svg.png',
  jeep: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5c/Jeep_logo.svg/120px-Jeep_logo.svg.png',
  land_rover: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Land_Rover_logo_2020.svg/120px-Land_Rover_logo_2020.svg.png',
  'land rover': 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a3/Land_Rover_logo_2020.svg/120px-Land_Rover_logo_2020.svg.png',
  peugeot: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8e/Peugeot_2021_logo.svg/120px-Peugeot_2021_logo.svg.png',
  volvo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/5/5a/Volvo_logo.svg/120px-Volvo_logo.svg.png',
};

function getCarBrandLogo(make: string): string | null {
  if (!make) return null;
  return BRAND_LOGOS[make.toLowerCase().trim()] || null;
}

// Turn a quote's line items into a short job summary, e.g. "Brake Service".
function summariseQuote(qi: any, isDiag: boolean): string {
  const parts: string[] = Array.isArray(qi?.parts) ? qi.parts.filter((p: any) => p?.name).map((p: any) => String(p.name)) : [];
  const text = (parts.join(' ') + ' ' + (qi?.notes || '')).toLowerCase();
  const categories: [RegExp, string][] = [
    [/brake|rotor|caliper|pad|disc/, 'Brake Service'],
    [/control arm|bush|suspension|strut|shock|ball joint|tie rod/, 'Suspension Repair'],
    [/clutch|flywheel/, 'Clutch Repair'],
    [/cambelt|timing belt|timing chain/, 'Cambelt Service'],
    [/spark plug|ignition coil/, 'Spark Plugs & Ignition'],
    [/oil|filter|service/, 'Vehicle Service'],
    [/battery|alternator|starter/, 'Electrical Repair'],
    [/radiator|coolant|water pump|thermostat/, 'Cooling System Repair'],
    [/transmission|gearbox/, 'Transmission Service'],
    [/exhaust|muffler|catalytic/, 'Exhaust Repair'],
    [/wof|warrant/, 'WoF Repairs'],
  ];
  for (const [re, label] of categories) if (re.test(text)) return label;
  if (parts.length === 1) return parts[0];
  if (parts.length > 1) return `${parts[0]} + ${parts.length - 1} more`;
  return isDiag ? 'Repair Quote' : 'Your Quote';
}

type HealthInsight = { title: string; detail: string; severity: 'good' | 'due' | 'overdue' | 'info'; noRecord?: boolean };
// localStorage-backed AI insights cache — persists across page refreshes.
// Only invalidated when historyVersion increments (history add/edit/delete).
const HEALTH_CACHE_PREFIX = 'torqued_health:v2:';
const HEALTH_CACHE_MS = 24 * 60 * 60 * 1000;   // things fall due over time, and workshops add records
// Answers saved by the old version could call a service overdue with nothing on file.
try { Object.keys(localStorage).filter(k => k.startsWith('torqued_health:') && !k.startsWith(HEALTH_CACHE_PREFIX)).forEach(k => localStorage.removeItem(k)); } catch { /* storage blocked */ }
function readHealthCache(key: string): { insights: HealthInsight[]; hasHistory: boolean } | null {
  try {
    const raw = localStorage.getItem(HEALTH_CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed?.insights) && Date.now() - (parsed.ts || 0) < HEALTH_CACHE_MS) return parsed;
  } catch {}
  return null;
}
function writeHealthCache(key: string, data: { insights: HealthInsight[]; hasHistory: boolean }) {
  try { localStorage.setItem(HEALTH_CACHE_PREFIX + key, JSON.stringify({ ...data, ts: Date.now() })); } catch {}
}
// Purge stale cache keys for a rego when a new version is written
function pruneHealthCache(rego: string, currentVersion: number) {
  try {
    Object.keys(localStorage)
      .filter(k => k.startsWith(HEALTH_CACHE_PREFIX + rego + ':') && !k.endsWith(':' + currentVersion))
      .forEach(k => localStorage.removeItem(k));
  } catch {}
}

// Map a health-insight title to a bookable SERVICES id (best-effort).
// Vehicle health rows: a one-line description and a status tag.
function shortInsight(detail: any): string {
  const d = String(detail || '').replace(/\s+/g, ' ').trim();
  const first = (d.split(/(?<=[.!?])\s+/).find(x => !/^recommend/i.test(x)) || d).trim();
  return first.length > 140 ? first.slice(0, 137).replace(/\s+\S*$/, '') + '…' : first;
}
// The "No record" label already says it, so the line only gives the interval.
function insightDetail(i: HealthInsight): string {
  const d = shortInsight(i.detail);
  return i.noRecord ? d.replace(/^No record on file; u/, 'U') : d;
}
function insightPill(severity: string, noRecord?: boolean): { t: string; c: string } {
  return noRecord ? { t: 'No record', c: 'bg-background text-muted border-border' }
    : severity === 'overdue' ? { t: 'Overdue', c: 'bg-torqued-red/10 text-torqued-red border-torqued-red/30' }
    : severity === 'due' ? { t: 'Due soon', c: 'bg-amber-500/10 text-amber-600 border-amber-500/30' }
    : severity === 'good' ? { t: 'Up to date', c: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30' }
    : { t: 'Note', c: 'bg-background text-muted border-border' };
}

function insightToServiceId(title: string): string | null {
  const t = title.toLowerCase();
  if (t.includes('spark plug') || t.includes('ignition coil')) return 'spark_plugs';
  if (t.includes('cambelt') || t.includes('timing belt') || t.includes('timing chain')) return 'timing';
  if (t.includes('brake fluid')) return 'brake_fluid';
  if (t.includes('coolant')) return 'coolant_flush';
  if (t.includes('cabin filter') || t.includes('pollen filter')) return 'cabin_filter';
  if (t.includes('transmission')) return 'transmission';
  if (t.includes('battery')) return 'battery';
  if (t.includes('water pump')) return 'water_pump';
  if (t.includes('front brake')) return 'brakes_front_pads';
  if (t.includes('rear brake')) return 'brakes_rear_pads';
  if (t.includes('brake')) return 'brakes_front_pads';
  if (t.includes('oil') || t.includes('service')) return 'oil';
  if (t.includes('wof') || t.includes('warrant')) return 'wof';
  return null;
}

// ── ProfileView ──────────────────────────────────────────────────────────────
interface ProfileViewProps {
  userName: string | null; setUserName: (n: string) => void;
  customerEmail: string | null;
  customerOwnerId: string | null;
  location: string; setLocation: (l: string) => void;
  user: any; updateProfile: (p: any) => Promise<any>;
  rego: string; vehicle: any; garageVehicles: any[];
  passkeyCardState: string; setPasskeyCardState: (s: any) => void;
  mechanicAccess: any[]; accessLoading: boolean;
  loadMechanicAccess: () => void; revokeMechanicAccess: (id: string) => void;
  clearCustomerSession: () => void; logout: () => void;
  setView: (v: string) => void;
  onVehicleTransferred?: (rego: string) => void;
  onEmailChanged?: (email: string, pkGrant: string | null, token: string | null) => void;
}

// ── EVQuoteRequest ────────────────────────────────────────────────────────────
const EVQuoteRequest: React.FC<{
  vehicle: any; rego: string; realMechanics: any[];
  customerEmail: string | null; customerOwnerId: string | null;
  userName: string | null;
  customerCoords: { lat: number; lng: number } | null;
  requestLocation: () => void;
  locationAsked: boolean;
  onSubmitted: (job: any) => void;
}> = ({ vehicle, rego, realMechanics, customerEmail, customerOwnerId, userName, customerCoords, requestLocation, locationAsked, onSubmitted }) => {
  const [evStep, setEvStep] = React.useState<'details' | 'mechanic' | 'done'>('details');
  const [concern, setConcern] = React.useState('');
  const [mechId, setMechId] = React.useState('');
  const [busy, setBusy] = React.useState(false);

  React.useEffect(() => {
    if (realMechanics.length === 1 && !mechId) setMechId(realMechanics[0].id);
  }, [realMechanics]);

  const submit = async () => {
    if (!concern.trim() || !mechId) return;
    setBusy(true);
    const bookingId = (crypto as any).randomUUID ? crypto.randomUUID() : `ev_${Date.now()}`;
    const mech = realMechanics.find((m: any) => m.id === mechId);
    const payload = {
      id: bookingId,
      mechanicId: mechId,
      vehicleId: (vehicle?.rego || rego || '').toUpperCase(),
      serviceIds: ['diag_inspection'],
      totalPrice: 0,
      paymentMethod: 'TBD',
      paymentStatus: 'pending',
      status: 'pending',
      date: null,
      customerName: userName || '',
      email: customerEmail || '',
      description: `[EV Quote Request] ${concern.trim()}`,
      customerId: customerOwnerId || undefined,
    };
    try {
      const r = await customerFetch('/api/bookings/persist', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingData: payload, userId: customerOwnerId }),
      });
      if (r.ok) {
        setEvStep('done');
        onSubmitted({
          id: bookingId, mechanicId: mechId,
          mechanicName: mech?.name || 'Your mechanic',
          serviceIds: ['diag_inspection'],
          date: null, status: 'pending',
          paymentStatus: 'pending', paymentMethod: 'TBD',
          totalPrice: 0,
          description: `[EV Quote Request] ${concern.trim()}`,
        });
      }
    } catch {}
    setBusy(false);
  };

  if (evStep === 'done') return (
    <div className="p-6 bg-emerald-500/10 border border-emerald-500/20 rounded-2xl text-center space-y-2">
      <p className="text-lg font-black text-emerald-400">Quote request sent ✓</p>
      <p className="text-sm text-muted">Your mechanic will review this and send you a quote. You'll receive an email when it's ready.</p>
    </div>
  );

  if (evStep === 'mechanic') return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button onClick={() => setEvStep('details')} className="text-muted hover:text-foreground transition-all">
          <ArrowLeft size={18} />
        </button>
        <div>
          <p className="text-sm font-black">Choose your workshop</p>
          <p className="text-xs text-muted">Select a Torqued mechanic to send this quote request to.</p>
        </div>
      </div>
      {!customerCoords && realMechanics.length === 0 && (
        <div className="p-4 bg-card border border-border rounded-xl flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-bold flex items-center gap-1.5"><MapPin size={14} className="text-torqued-red" /> Find workshops near you</p>
            <p className="text-xs text-muted mt-0.5">{locationAsked ? 'Location unavailable — showing all workshops.' : 'Allow location to see the closest mechanics near you.'}</p>
          </div>
          {!locationAsked && <button onClick={requestLocation} className="shrink-0 h-8 px-3 rounded-lg bg-torqued-red text-white text-xs font-bold">Use my location</button>}
        </div>
      )}
      <div className="space-y-2">
        {!customerCoords && realMechanics.length === 0 && locationAsked && (
          <p className="text-xs text-muted text-center py-4">Loading nearby workshops…</p>
        )}
        {customerCoords && realMechanics.length === 0 && (
          <p className="text-xs text-muted text-center py-4">Loading nearby workshops…</p>
        )}
        {realMechanics.map((m: any) => (
          <button
            key={m.id}
            onClick={() => setMechId(m.id)}
            className={cn(
              'w-full flex items-center gap-4 p-4 rounded-2xl border text-left transition-all',
              mechId === m.id
                ? 'border-torqued-red bg-torqued-red/8'
                : 'border-border bg-card hover:border-torqued-red/40'
            )}
          >
            <div className="w-10 h-10 rounded-xl bg-torqued-red/10 flex items-center justify-center shrink-0 text-torqued-red font-black text-sm">
              {(m.name || '?').charAt(0).toUpperCase()}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-bold text-sm truncate">{m.name}</p>
              {m.address && <p className="text-xs text-muted truncate">{m.address}</p>}
            </div>
            {mechId === m.id && <CheckCircle2 size={18} className="text-torqued-red shrink-0" />}
          </button>
        ))}
      </div>
      <button
        onClick={submit}
        disabled={busy || !mechId}
        className="w-full h-12 rounded-2xl bg-torqued-red text-white text-[10px] font-black uppercase tracking-widest disabled:opacity-50 transition-all"
      >
        {busy ? 'Sending…' : 'Request Quote →'}
      </button>
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="text-sm font-black">What do you need quoted?</p>
        <p className="text-xs text-muted">Describe the work — your mechanic will send you a price. No inspection fee.</p>
      </div>
      <textarea
        value={concern}
        onChange={e => setConcern(e.target.value)}
        placeholder="e.g. Annual service, tyre rotation, software check, brake pad inspection…"
        rows={4}
        className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted outline-none focus:border-torqued-red resize-none transition-all"
        autoFocus
      />
      <button
        onClick={() => setEvStep('mechanic')}
        disabled={!concern.trim()}
        className="w-full h-12 rounded-2xl bg-torqued-red text-white text-[10px] font-black uppercase tracking-widest disabled:opacity-50 transition-all"
      >
        Next — Choose Workshop →
      </button>
    </div>
  );
};

const ProfileView: React.FC<ProfileViewProps> = (props) => {
  const { userName, setUserName, customerEmail, customerOwnerId, location, setLocation, user, updateProfile,
    rego, vehicle, garageVehicles, passkeyCardState, setPasskeyCardState,
    mechanicAccess, accessLoading, loadMechanicAccess, revokeMechanicAccess,
    clearCustomerSession, logout, onVehicleTransferred, onEmailChanged } = props;

  const [editName, setEditName] = React.useState(userName || '');
  const [editEmail, setEditEmail] = React.useState(customerEmail || '');
  const [editLocation, setEditLocation] = React.useState(location || '');
  const [saving, setSaving] = React.useState(false);
  const [saved, setSaved] = React.useState(false);
  const [passkeys, setPasskeys] = React.useState<any[]>([]);
  const customerCanAddPasskey = () => { try { const v = JSON.parse(localStorage.getItem('torqued_customer_session') || 'null'); return !!(v?.pkGrant && v?.email); } catch { return false; } };
  const [passkeysLoading, setPasskeysLoading] = React.useState(false);
  const [removingId, setRemovingId] = React.useState<string | null>(null);
  const [locating, setLocating] = React.useState(false);
  // Transfer ownership state
  const [txRego, setTxRego] = React.useState('');
  const [txEmail, setTxEmail] = React.useState('');
  const [txLoading, setTxLoading] = React.useState(false);
  const [txResult, setTxResult] = React.useState<{ ok: boolean; message: string } | null>(null);

  const useMyLocation = () => {
    if (!navigator.geolocation) { alert('Geolocation is not supported on this device.'); return; }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(async (pos) => {
      try {
        const { latitude, longitude } = pos.coords;
        const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${latitude}&longitude=${longitude}&localityLanguage=en`);
        const d = await r.json();
        const place = [d.city || d.locality, d.principalSubdivision].filter(Boolean).join(', ');
        if (place) setEditLocation(place);
      } catch { alert('Could not resolve your location.'); }
      finally { setLocating(false); }
    }, () => { setLocating(false); alert('Location permission denied.'); }, { enableHighAccuracy: true, timeout: 10000 });
  };

  React.useEffect(() => { setEditName(userName || ''); }, [userName]);
  React.useEffect(() => { setEditEmail(customerEmail || ''); }, [customerEmail]);
  React.useEffect(() => { setEditLocation(location || ''); }, [location]);

  React.useEffect(() => {
    if (!customerEmail) return;
    if (!customerCanAddPasskey()) { setPasskeys([]); return; }
    setPasskeysLoading(true);
    listPasskeys('customer').then(setPasskeys).catch(() => setPasskeys([])).finally(() => setPasskeysLoading(false));
  }, [customerEmail]);

  const removePasskey = async (id: string) => {
    if (!customerEmail) return;
    setRemovingId(id);
    try { await deletePasskey('customer', id); setPasskeys(prev => prev.filter(p => p.id !== id)); }
    catch (e: any) { alert(e?.message || 'Could not remove the passkey.'); }
    setRemovingId(null);
  };

  const addPasskey = async () => {
    if (!customerEmail) return;
    setPasskeyCardState('adding');
    try {
      await registerPasskey('customer', customerEmail, { displayName: userName || customerEmail });
      setPasskeyCardState('added');
      setPasskeys(await listPasskeys('customer'));
    } catch { setPasskeyCardState('error'); }
  };

  // A new email only takes effect once the code we send to it is entered.
  const [emailPending, setEmailPending] = React.useState<string | null>(null);
  const [emailCode, setEmailCode] = React.useState('');
  const [emailBusy, setEmailBusy] = React.useState(false);
  const [emailMsg, setEmailMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const postEmailChange = async (path: string, body: object): Promise<any | null> => {
    setEmailBusy(true); setEmailMsg(null);
    try {
      const r = await customerFetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const d = await r.json().catch(() => ({}));
      if (r.ok && d.success) return d;
      setEmailMsg({ ok: false, text: d.error || 'Something went wrong. Please try again.' });
    } catch { setEmailMsg({ ok: false, text: 'Could not connect. Please try again.' }); }
    finally { setEmailBusy(false); }
    return null;
  };
  const sendEmailCode = async (email: string) => {
    if (!await postEmailChange('/api/customer/email-change', { email })) return;
    setEmailPending(email); setEmailCode('');
  };
  const confirmEmailCode = async () => {
    const d = await postEmailChange('/api/customer/email-change/confirm', { code: emailCode });
    if (!d) return;
    setEmailPending(null); setEmailCode('');
    setEmailMsg({ ok: true, text: 'Your email has been changed.' });
    onEmailChanged?.(d.email, d.pkGrant || null, d.customerToken || null);
  };

  const saveProfile = async () => {
    setSaving(true);
    setUserName(editName);
    setLocation(editLocation);
    let ok = false;
    try {
      // Verified customers save through the server; anyone with a Supabase login saves directly.
      if (customerOwnerId) {
        const r = await customerFetch('/api/customer/save-profile', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: editName, homeLocation: editLocation }),
        });
        ok = (await r.json().catch(() => ({}))).ok === true;
      } else if (user) {
        await updateProfile({ name: editName, homeLocation: editLocation });
        ok = true;
      }
    } catch { ok = false; }
    setSaving(false);
    if (!ok) { alert('Could not save profile — please try again.'); return; }
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
    const email = editEmail.trim();
    if (customerOwnerId && email && email.toLowerCase() !== (customerEmail || '').trim().toLowerCase()) await sendEmailCode(email);
  };

  return (
    <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8 max-w-lg">
      <div className="space-y-1">
        <h2 className="text-3xl font-black tracking-tight">My Profile</h2>
        <p className="text-sm text-muted">Manage your account details and security.</p>
      </div>

      {/* Account details */}
      <Card className="p-6 bg-card border-border space-y-5">
        <p className="text-[10px] font-black uppercase tracking-widest text-muted">Account Details</p>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-muted">Display Name</label>
            <input value={editName} onChange={e => setEditName(e.target.value)}
              className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground outline-none focus:border-torqued-red transition-all"
              placeholder="Your name" />
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-muted">Email Address</label>
            <input value={editEmail} onChange={e => setEditEmail(e.target.value)}
              className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground outline-none focus:border-torqued-red transition-all"
              placeholder="your@email.com" />
            {emailPending ? (
              <div className="p-4 bg-background border border-border rounded-xl space-y-3">
                <p className="text-xs text-muted leading-relaxed">We sent a 6-digit code to <strong className="text-foreground">{emailPending}</strong>. Enter it to start using that email. Until then, you still sign in with <strong className="text-foreground">{customerEmail}</strong>.</p>
                <input value={emailCode} onChange={e => setEmailCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  type="tel" inputMode="numeric" autoComplete="one-time-code" aria-label="6-digit code" placeholder="000000"
                  className="w-full text-center text-xl font-black tracking-[0.4em] bg-card border border-border rounded-xl px-3 py-2.5 text-foreground outline-none focus:border-torqued-red transition-all" />
                <button type="button" onClick={confirmEmailCode} disabled={emailBusy || emailCode.length !== 6}
                  className="w-full py-2.5 rounded-xl bg-torqued-red text-white text-sm font-black disabled:opacity-40 transition-all">
                  {emailBusy ? 'One moment…' : 'Confirm new email'}
                </button>
                <div className="flex justify-between text-xs font-bold">
                  <button type="button" disabled={emailBusy} onClick={() => sendEmailCode(emailPending)} className="text-torqued-red disabled:opacity-40">Resend code</button>
                  <button type="button" disabled={emailBusy} onClick={() => { setEmailPending(null); setEmailMsg(null); setEditEmail(customerEmail || ''); }} className="text-muted hover:text-foreground">Keep my current email</button>
                </div>
              </div>
            ) : <p className="text-[10px] text-muted">If you change this, we'll send a code to the new address to confirm it.</p>}
            {emailMsg && <p role="status" className={`text-xs font-bold ${emailMsg.ok ? 'text-emerald-500' : 'text-torqued-red'}`}>{emailMsg.text}</p>}
          </div>
          <div className="space-y-1.5">
            <label className="text-[10px] font-black uppercase tracking-widest text-muted">City / Location</label>
            <div className="flex gap-2">
              <input value={editLocation} onChange={e => setEditLocation(e.target.value)}
                className="flex-1 bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground outline-none focus:border-torqued-red transition-all"
                placeholder="e.g. Dunedin, Wellington" />
              <button type="button" onClick={useMyLocation} disabled={locating}
                className="shrink-0 px-3 rounded-xl border border-border text-torqued-red text-xs font-bold flex items-center gap-1.5 hover:bg-torqued-red/5 disabled:opacity-50 transition-all">
                <MapPin size={14} /> {locating ? 'Locating…' : 'Use GPS'}
              </button>
            </div>
            <p className="text-[10px] text-muted">Used to find nearby workshops for your quotes. Tap "Use GPS" for live location.</p>
          </div>
        </div>
        <button
          onClick={saveProfile}
          disabled={saving}
          className="w-full h-11 rounded-2xl bg-torqued-red text-white text-[10px] font-black uppercase tracking-widest disabled:opacity-60 transition-all"
        >
          {saving ? 'Saving…' : saved ? '✓ Saved' : 'Save Changes'}
        </button>
      </Card>

      {/* Passkeys */}
      {passkeysSupported() && (
        <Card className="p-6 bg-card border-border space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted">Passkeys</p>
            <button
              onClick={addPasskey}
              disabled={passkeyCardState === 'adding' || !customerCanAddPasskey()}
              title={!customerCanAddPasskey() ? 'Verify with an emailed code first' : undefined}
              className="text-[10px] font-black uppercase tracking-widest text-torqued-red hover:opacity-70 disabled:opacity-40 transition-all"
            >
              {passkeyCardState === 'adding' ? 'Adding…' : '+ Add Passkey'}
            </button>
          </div>
          {passkeyCardState === 'error' && <p className="text-xs text-torqued-red font-bold">Could not add passkey — try again.</p>}
          {passkeyCardState === 'added' && <p className="text-xs text-emerald-500 font-bold">Passkey added successfully.</p>}
          {passkeysLoading ? (
            <p className="text-xs text-muted">Loading passkeys…</p>
          ) : passkeys.length === 0 ? (
            <div className="p-4 bg-background rounded-xl border border-border text-center space-y-2">
              <p className="text-sm font-bold">No passkeys yet</p>
              <p className="text-xs text-muted">Add a passkey to sign in instantly without an email code.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {passkeys.map(pk => (
                <div key={pk.id} className="flex items-center justify-between p-3 bg-background border border-border rounded-xl">
                  <div className="space-y-0.5">
                    <p className="text-sm font-bold">🔑 {pk.device_name || 'Passkey'}</p>
                    <p className="text-[10px] text-muted">{describePasskey(pk)}</p>
                  </div>
                  <button
                    onClick={() => removePasskey(pk.id)}
                    disabled={removingId === pk.id}
                    className="text-[10px] font-black uppercase tracking-widest text-torqued-red hover:opacity-70 disabled:opacity-40 transition-all"
                  >
                    {removingId === pk.id ? 'Removing…' : 'Remove'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {/* Mechanic Access */}
      <Card className="p-6 bg-card border-border space-y-4">
        <div className="flex items-center justify-between">
          <p className="text-[10px] font-black uppercase tracking-widest text-muted">Mechanic Access</p>
          <button onClick={loadMechanicAccess} disabled={accessLoading} className="text-[10px] font-black uppercase tracking-widest text-torqued-red hover:opacity-70 disabled:opacity-40">
            {accessLoading ? 'Loading…' : 'Refresh'}
          </button>
        </div>
        {mechanicAccess.length === 0 ? (
          <p className="text-xs text-muted text-center py-3">No mechanics currently have access to your profile.</p>
        ) : (
          <div className="space-y-3">
            {mechanicAccess.map((m: any) => (
              <div key={m.mechanicId} className="p-4 bg-background border border-border rounded-xl space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-0.5">
                    <p className="text-sm font-bold text-foreground">{m.mechanicName}</p>
                    {m.mechanicAddress && <p className="text-xs text-muted">{m.mechanicAddress}</p>}
                    {m.mechanicPhone && <p className="text-xs text-muted">{m.mechanicPhone}</p>}
                  </div>
                  <div className="text-right shrink-0 space-y-1">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-muted">Access since</p>
                    <p className="text-xs text-foreground font-bold">{m.accessStarted ? new Date(m.accessStarted).toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Unknown'}</p>
                  </div>
                </div>
                <div className="space-y-1 border-t border-border pt-2">
                  {m.vehicles?.length > 0 && (
                    <p className="text-xs text-muted">Vehicle{m.vehicles.length > 1 ? 's' : ''}: <span className="text-foreground font-bold">{m.vehicles.join(', ')}</span></p>
                  )}
                  <p className="text-xs text-muted">Data: <span className="text-foreground">{(m.dataTypes?.length ? m.dataTypes : ['Service history', 'Job records']).join(' · ')}</span></p>
                  <p className="text-xs text-muted">{m.bookingCount || 0} booking{(m.bookingCount || 0) !== 1 ? 's' : ''} through Torqued</p>
                </div>
                <button
                  onClick={() => revokeMechanicAccess(m.mechanicId)}
                  className="w-full h-8 rounded-xl border border-torqued-red/30 text-torqued-red text-[10px] font-black uppercase tracking-widest hover:bg-torqued-red/5 transition-all"
                >
                  Revoke Access
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Transfer Vehicle Ownership */}
      {(customerOwnerId || user) && garageVehicles.length > 0 && (
        <Card className="p-5 space-y-4 bg-card border-border">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-muted mb-1">Transfer Vehicle Ownership</p>
            <p className="text-xs text-muted leading-relaxed">Transfer a vehicle and its full service history to another Torqued user. If they don't have an account yet, they'll receive an invite link to join and claim the vehicle.</p>
          </div>

          {txResult ? (
            <div className={cn("p-4 rounded-2xl space-y-2", txResult.ok ? "bg-emerald-500/10 border border-emerald-500/20" : "bg-torqued-red/10 border border-torqued-red/20")}>
              <p className={cn("text-sm font-bold", txResult.ok ? "text-emerald-400" : "text-torqued-red")}>{txResult.ok ? '✓ Done' : '✗ Failed'}</p>
              <p className="text-xs text-muted leading-relaxed">{txResult.message}</p>
              <button onClick={() => { setTxResult(null); setTxEmail(''); setTxRego(''); }} className="text-xs font-bold text-muted underline">Transfer another vehicle</button>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-muted uppercase tracking-widest">Vehicle</label>
                <select
                  value={txRego}
                  onChange={e => setTxRego(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-sm font-medium focus:outline-none focus:border-torqued-red/50 transition-colors appearance-none"
                >
                  <option value="">Select a vehicle…</option>
                  {garageVehicles.map(v => (
                    <option key={v.rego} value={v.rego}>{v.year} {v.make} {v.model} ({v.rego})</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-muted uppercase tracking-widest">New Owner's Email</label>
                <input
                  type="email"
                  value={txEmail}
                  onChange={e => setTxEmail(e.target.value)}
                  placeholder="new.owner@email.com"
                  className="w-full px-3 py-2.5 rounded-xl bg-background border border-border text-sm font-medium focus:outline-none focus:border-torqued-red/50 transition-colors"
                />
                <p className="text-[11px] text-muted leading-relaxed">If they don't have a Torqued account, they'll receive an invite email with a secure link to claim the vehicle.</p>
              </div>
              <div className="p-3 bg-amber-500/8 border border-amber-500/20 rounded-xl">
                <p className="text-[11px] text-amber-400 leading-relaxed">⚠ This is permanent. You will lose access to this vehicle and its service history once transferred.</p>
              </div>
              <button
                disabled={txLoading || !txRego || !txEmail.trim().includes('@')}
                onClick={async () => {
                  setTxLoading(true);
                  try {
                    const r = await customerFetch('/api/customer/transfer-vehicle', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ rego: txRego, recipientEmail: txEmail.trim() }),
                    });
                    const d = await r.json();
                    if (!r.ok) {
                      setTxResult({ ok: false, message: d.error || 'Transfer failed — please try again.' });
                    } else if (d.invited) {
                      setTxResult({ ok: true, message: `Invite sent to ${txEmail.trim()}. They'll receive an email with a secure link to join Torqued and claim ${txRego}. The vehicle stays in your garage until they accept.` });
                    } else {
                      setTxResult({ ok: true, message: `${txRego} has been transferred to ${d.recipientName || txEmail.trim()}. It has been removed from your garage.` });
                      onVehicleTransferred?.(txRego);
                    }
                  } catch {
                    setTxResult({ ok: false, message: 'Network error — please try again.' });
                  } finally {
                    setTxLoading(false);
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-torqued-red text-white text-sm font-black hover:bg-red-600 transition-all disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {txLoading ? <><div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Transferring…</> : 'Transfer Ownership'}
              </button>
            </div>
          )}
        </Card>
      )}

      {/* Sign out */}
      <button
        onClick={() => { clearCustomerSession(); logout(); }}
        className="w-full h-11 rounded-2xl border border-border text-sm font-bold text-muted hover:text-torqued-red hover:border-torqued-red/30 hover:bg-torqued-red/5 transition-all"
      >
        Sign Out
      </button>
    </motion.div>
  );
};

// Maps a raw /api/mechanics (or /api/mechanic/public/:id) record into the shape
// used throughout the booking flow. Shared by the mechanic-list fetch and the
// direct-booking-link landing screen so both paths behave identically.
function mapMechanicRecord(m: any): Mechanic {
  return {
    id: m.id,
    name: m.name || 'Workshop',
    logo: `https://ui-avatars.com/api/?name=${encodeURIComponent(m.name || 'W')}&background=FF1800&color=fff&bold=true`,
    suburb: m.address ? String(m.address).split(',').slice(-1)[0].trim() : 'NZ',
    address: m.address || undefined,
    mapsUrl: m.latitude && m.longitude
      ? `https://www.google.com/maps?q=${m.latitude},${m.longitude}`
      : m.address
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(m.address)}`
        : undefined,
    distance: 999,
    rating: m.rating || 5.0,
    reviews: m.review_count || 0,
    labourRate: m.labour_rate || undefined,
    nextAvailable: 'Tomorrow, 8am',
    // Pro/Max workshops get promoted placement (server sets promoted=false for Starter)
    isFeatured: m.promoted !== false,
    estimatedPrice: 0,
    technicians: m.technicians || 1,
    partsLeadDays: m.parts_lead_days ?? 1,
    latitude: m.latitude ?? undefined,
    longitude: m.longitude ?? undefined,
    offersPpi: !!m.offers_ppi,
    wofDisabled: !!m.wof_disabled,
  } as any;
}

// Timing prices depend on which engine was matched, so a new answer replaces them outright.
const withoutTimingPrices = (prices: Record<string, number>) => {
  const { timing: _timing, timing_chain_full: _chain, ...rest } = prices;
  return rest;
};

export const CustomerPortal: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const { theme, setTheme } = useTheme();
  const { user, userProfile, logout, registerVehicle, updateProfile } = useAuth();

  const loadImageDataUrl = (src: string): Promise<string | null> =>
    new Promise((resolve) => {
      fetch(src)
        .then(r => r.blob())
        .then(blob => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.onerror = () => resolve(null);
          reader.readAsDataURL(blob);
        })
        .catch(() => resolve(null));
    });

  // Exports the full reviewed/edited service history log (Vehicle Health → Review/Edit)
  // as a PDF — one row per record: date, provider, source, mileage, work done.
  const generateServiceHistoryPDF = async () => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const marginX = 15;
    const pageWidth = 210, pageHeight = 297;
    const sourceLabel = (st?: string, work?: string) => /^pre-purchase inspection/i.test(work || '') ? 'Torqued PPI' : st === 'torqued_job' ? 'Torqued booking' : st === 'ai_autoscan' ? 'Scanned' : 'Manual entry';
    const vehicleDesc = vehicle ? [vehicle.year, vehicle.make, vehicle.model, vehicle.variant || null].filter(Boolean).join(' ') : 'Vehicle';
    const rego = (vehicle?.rego || '').toUpperCase();

    // ── Header ──
    const logo = await loadImageDataUrl('/torqued-logo.png');
    if (logo) doc.addImage(logo, 'PNG', marginX, 8, 52, 17.4);
    doc.setFillColor(255, 24, 0); doc.rect(0, 30, pageWidth, 2, 'F');
    doc.setTextColor(21, 4, 2); doc.setFont('Helvetica', 'bold'); doc.setFontSize(11);
    doc.text('SERVICE HISTORY', pageWidth - 15, 16, { align: 'right' });
    doc.setFont('Helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(80, 80, 80);
    doc.text(`Generated ${new Date().toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' })}`, pageWidth - 15, 22, { align: 'right' });

    doc.setTextColor(21, 4, 2); doc.setFont('Helvetica', 'bold'); doc.setFontSize(9.5);
    doc.text('VEHICLE', marginX, 44);
    doc.setFont('Helvetica', 'normal'); doc.setFontSize(9);
    doc.text(vehicleDesc, marginX, 50);
    doc.text(`Rego: ${rego}`, marginX, 55);

    // ── Table ──
    const cols = [
      { key: 'rego', label: 'Rego / Car', w: 24 },
      { key: 'date', label: 'Date', w: 20 },
      { key: 'provider', label: 'Provider', w: 38 },
      { key: 'source', label: 'Source', w: 26 },
      { key: 'mileage', label: 'Mileage', w: 20 },
      { key: 'work', label: 'Work Done', w: 52 },
    ];
    const tableX = marginX;
    const colX: number[] = [];
    { let x = tableX; for (const c of cols) { colX.push(x); x += c.w; } }

    let y = 66;
    const drawHeader = () => {
      doc.setFillColor(21, 4, 2);
      doc.rect(tableX, y - 4.5, cols.reduce((s, c) => s + c.w, 0), 6.5, 'F');
      doc.setFont('Helvetica', 'bold'); doc.setFontSize(7.5); doc.setTextColor(255, 255, 255);
      cols.forEach((c, i) => doc.text(c.label, colX[i] + 1.5, y));
      y += 5;
      doc.setFont('Helvetica', 'normal'); doc.setTextColor(21, 4, 2);
    };
    drawHeader();

    const sorted = [...manualHistory].sort((a, b) => parseServiceDate(b.date) - parseServiceDate(a.date));
    const carDesc = [vehicle?.make, vehicle?.model].filter(Boolean).join(' ') || rego;
    doc.setFontSize(7.5);
    for (const item of sorted) {
      const cellText: Record<string, string> = {
        rego: `${rego}${carDesc ? ` / ${carDesc}` : ''}`,
        date: item.date || '—',
        provider: item.provider || '—',
        source: sourceLabel(item.source_type, item.service),
        mileage: item.mileage ? `${Number(item.mileage).toLocaleString()} km` : '—',
        work: item.service || '—',
      };
      const wrapped = cols.map(c => doc.splitTextToSize(cellText[c.key], c.w - 3));
      const rowHeight = Math.max(...wrapped.map(w => w.length)) * 3.6 + 2;

      if (y + rowHeight > pageHeight - 20) {
        doc.addPage();
        y = 20;
        drawHeader();
        doc.setFontSize(7.5);
      }
      doc.setDrawColor(226, 232, 240);
      doc.line(tableX, y + rowHeight - 2, tableX + cols.reduce((s, c) => s + c.w, 0), y + rowHeight - 2);
      cols.forEach((c, i) => doc.text(wrapped[i], colX[i] + 1.5, y));
      y += rowHeight;
    }

    if (sorted.length === 0) {
      doc.setTextColor(150, 150, 150); doc.text('No service history records on file.', tableX + 1.5, y);
    }

    doc.setFont('Helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(150, 150, 150);
    doc.text('Exported via Torqued — NZ\'s smarter way to get your car sorted.', marginX, pageHeight - 12);

    doc.save(`Torqued-Service-History-${rego || 'vehicle'}.pdf`);
  };

  // One branded document in the Torqued QUOTE design language. It becomes an INVOICE
  // once paid, and grows BOOKING/PAYMENT + CANCELLATION sections only when relevant.
  const generateBookingPDF = async (job: Job) => {
    const j = job as any;
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });

    const detail = jobDetail[job.id] || {};
    const qi = j.quoteItems || detail.quoteItems || null;
    const isPaid = job.paymentStatus === 'confirmed';
    const isCompleted = job.status === 'completed';
    const isBooked = isPaid || (!!job.date && ['booked', 'in_progress', 'completed'].includes(job.status));
    const isInvoice = isPaid || isCompleted;
    const docTitle = isInvoice ? 'TAX INVOICE' : 'SERVICE QUOTE';

    const mechName  = j.mechanicName || 'Your Workshop';
    const mechAddr  = j.mechanicAddress || '';
    const noticeHrs = j.cancellationNoticeHours ?? 24;
    const refundPct = j.cancellationRefundPct ?? 50;
    const cName  = job.customerName || userProfile?.name || '';
    const cEmail = job.email || userProfile?.email || customerEmail || '';
    const rego = (job.vehicleId || vehicle?.rego || '').toUpperCase();
    const vehicleDesc = vehicle ? [vehicle.year, vehicle.make, vehicle.model, (vehicle as any).variant || null].filter(Boolean).join(' ') : '';
    const mileage = vehicle?.mileage || null;

    let bookingDateStr = '';
    if (job.date) { const d = new Date(job.date); bookingDateStr = isNaN(d.getTime()) ? String(job.date) : d.toLocaleDateString('en-NZ', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }

    const parts = qi && Array.isArray(qi.parts) ? qi.parts.filter((p: any) => p.name) : [];
    const services = qi && Array.isArray(qi.services) ? qi.services.filter((s: any) => s.name) : [];
    const labourTotal = qi ? (qi.labourHours || 0) * (qi.labourRate || 0) : 0;
    const other = qi && Array.isArray(qi.other) ? qi.other.filter((o: any) => o.name || o.label) : [];
    const shopFee = qi ? Number(qi.shopFee) || 0 : 0;
    const discount = qi ? qi.discount || 0 : 0;
    const total = detail.total > 0 ? detail.total : (j.quotedPrice ?? job.totalPrice);
    const notes = qi?.notes || j.quoteNote || j.description || '';

    // ── Header (Torqued quote style) ──
    const logo = await loadImageDataUrl('/torqued-logo.png');
    if (logo) doc.addImage(logo, 'PNG', 15, 8, 52, 17.4);
    doc.setFillColor(255, 24, 0); doc.rect(0, 30, 210, 2, 'F');
    doc.setTextColor(21, 4, 2); doc.setFont('Helvetica', 'bold'); doc.setFontSize(11);
    doc.text(docTitle, 195, 16, { align: 'right' });
    doc.setFont('Helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(80, 80, 80);
    doc.text(`Ref #${job.id.toUpperCase()}`, 195, 22, { align: 'right' });
    doc.text(new Date().toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' }), 195, 27, { align: 'right' });

    // ── Workshop / Customer / Vehicle ──
    doc.setTextColor(21, 4, 2); doc.setFontSize(9.5);
    doc.setFont('Helvetica', 'bold'); doc.text('WORKSHOP', 15, 44);
    doc.setFont('Helvetica', 'normal'); doc.text(mechName, 15, 50);
    if (mechAddr) doc.splitTextToSize(mechAddr, 90).forEach((ln: string, i: number) => doc.text(ln, 15, 55 + i * 5));
    doc.setFont('Helvetica', 'bold'); doc.text('CUSTOMER', 115, 44);
    doc.setFont('Helvetica', 'normal');
    if (cName) doc.text(cName, 115, 50);
    if (cEmail) doc.text(cEmail.length > 32 ? cEmail.slice(0, 30) + '…' : cEmail, 115, cName ? 55 : 50);
    doc.setFont('Helvetica', 'bold'); doc.text('VEHICLE', 165, 44);
    doc.setFont('Helvetica', 'normal');
    let vY = 50;
    if (vehicleDesc) { doc.splitTextToSize(vehicleDesc, 40).forEach((ln: string) => { doc.text(ln, 165, vY); vY += 5; }); }
    doc.text(rego, 165, vY); vY += 5;
    if (mileage) doc.text(`${Number(mileage).toLocaleString()} km`, 165, vY);

    let y = 72;
    const row = (label: string, amt: string, bold = false) => { doc.setFont('Helvetica', bold ? 'bold' : 'normal'); const ll = doc.splitTextToSize(label, 150); doc.text(ll, 15, y); if (amt) doc.text(amt, 195, y, { align: 'right' }); y += 6.5 + (ll.length - 1) * 4.5; };
    // Indented, muted sub-line under a service's bold total — parts/fluid/labour/fee.
    const subRow = (label: string, amt: number) => {
      doc.setFont('Helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(110, 110, 110);
      const ll = doc.splitTextToSize(label, 138); doc.text(ll, 20, y); doc.text(`$${Number(amt).toFixed(2)}`, 195, y, { align: 'right' });
      y += 4.8 + (ll.length - 1) * 4; doc.setFontSize(9); doc.setTextColor(21, 4, 2);
    };
    const heading = (label: string) => { doc.setFont('Helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(255, 24, 0); doc.text(label, 15, y); doc.setDrawColor(226, 232, 240); doc.line(15, y + 2, 195, y + 2); y += 9; doc.setFontSize(9); doc.setTextColor(21, 4, 2); };

    // ── Itemised ──
    heading(isInvoice ? 'ITEMISED INVOICE' : 'ITEMISED QUOTE');
    if (services.length > 0) {
      // Per-service breakdown (parts/fluid/labour/shop fee or freight) — same
      // itemisation the customer saw on the Job Breakdown card, not one flat
      // total per job.
      services.forEach((s: any) => {
        row(s.name, `$${Number(s.total || 0).toFixed(2)}`, true);
        (s.lines || []).forEach((ln: any) => subRow(ln.label, ln.amount));
        y += 1.5;
      });
      other.forEach((o: any) => row(o.name || o.label, `$${Number(o.amount || 0).toFixed(2)}`));
      if (discount > 0) row('Discount', `-$${discount.toFixed(2)}`);
    } else if (qi) {
      parts.forEach((p: any) => row(`${p.name}  x${p.qty || 1}`, `$${((p.qty || 1) * (p.unitPrice || 0)).toFixed(2)}`));
      if (labourTotal > 0) row(`Labour (${qi.labourHours}h @ $${qi.labourRate}/hr)`, `$${labourTotal.toFixed(2)}`);
      other.forEach((o: any) => row(o.name || o.label, `$${Number(o.amount || 0).toFixed(2)}`));
      if (shopFee > 0) row('Workshop fee (freight, sundries & consumables)', `$${shopFee.toFixed(2)}`);
      if (discount > 0) row('Discount', `-$${discount.toFixed(2)}`);
    } else {
      const isEVQuoteJob = (job.description || '').startsWith('[EV Quote Request]');
      if (isEVQuoteJob) {
        row('Prequalified Quote Request', '');
        const rawDesc = (job.description || '').replace('[EV Quote Request] ', '');
        if (rawDesc) row(rawDesc, '');
      } else {
        job.serviceIds.forEach((sid: string) => row(SERVICES.find((s: any) => s.id === sid)?.name || sid, ''));
      }
    }
    y += 2; doc.setDrawColor(226, 232, 240); doc.line(15, y, 195, y); y += 7;
    doc.setFontSize(12); doc.setTextColor(255, 24, 0); row('TOTAL (GST incl.)', `$${Number(total).toFixed(2)}`, true);

    // ── Booking & payment (only when relevant) ──
    if (isBooked) {
      y += 4; heading('BOOKING & PAYMENT');
      if (bookingDateStr) row('Drop-off', bookingDateStr);
      row('Payment method', job.paymentMethod || 'Card');
      row('Payment status', isPaid ? 'PAID IN FULL' : 'Awaiting payment');
      if (isCompleted) row('Job status', 'Completed');
    }

    // ── Notes ──
    if (notes) {
      y += 4; doc.setFont('Helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(21, 4, 2); doc.text('Notes', 15, y);
      y += 5; doc.setFont('Helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(80, 80, 80);
      doc.splitTextToSize(notes.trim(), 180).forEach((line: string) => { doc.text(line, 15, y); y += 4.5; });
    }

    // ── Cancellation policy (only for upcoming, not-yet-completed jobs) ──
    if (isBooked && !isCompleted) {
      y += 6; doc.setFont('Helvetica', 'bold'); doc.setFontSize(9); doc.setTextColor(21, 4, 2); doc.text('Cancellation policy', 15, y);
      y += 5; doc.setFont('Helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(80, 80, 80);
      const policyText = `Full refund if cancelled ${noticeHrs}+ hours before drop-off (excluding weekends & public holidays). Cancellations within ${noticeHrs} hours receive a ${refundPct}% refund per ${mechName}'s policy.`;
      doc.splitTextToSize(policyText, 180).forEach((line: string) => { doc.text(line, 15, y); y += 4.5; });
    }

    // ── QR "book" block — only for an open, unbooked quote ──
    if (!isBooked) {
      const quoteUrl = `https://torqued.site/customer?quote=${encodeURIComponent(job.id)}`;
      const qr = await loadImageDataUrl('https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=' + encodeURIComponent(quoteUrl));
      if (qr) doc.addImage(qr, 'PNG', 15, 240, 32, 32);
      doc.setTextColor(21, 4, 2); doc.setFont('Helvetica', 'bold'); doc.setFontSize(11);
      doc.text('Book on your own terms with Torqued', 52, 250);
      doc.setFont('Helvetica', 'normal'); doc.setFontSize(9); doc.setTextColor(100, 100, 100);
      doc.text('Scan the QR code to accept this quote and book instantly.', 52, 256);
    } else {
      doc.setTextColor(21, 4, 2); doc.setFont('Helvetica', 'bold'); doc.setFontSize(11);
      doc.text(isCompleted ? 'Thank you — this job is complete.' : 'Thank you — your booking is confirmed.', 15, 252);
    }

    // ── Footer ──
    doc.setFont('Helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(150, 150, 150);
    doc.text(`${isInvoice ? 'Tax invoice' : 'Quote'} provided via Torqued — NZ's smarter way to get your car sorted. Prices include 15% GST.`, 15, 285);

    doc.save(`Torqued-${isInvoice ? 'Invoice' : 'Quote'}-${job.id.toUpperCase()}.pdf`);
  };
  const [step, setStep] = useState(1);
  const [rego, setRego] = useState('');
  const [isSearchingRego, setIsSearchingRego] = useState(false);
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [mileage, setMileage] = useState<string>('');
  const [quotePath, setQuotePath] = useState<'service' | 'fault' | null>('service');
  const [selectedServices, setSelectedServices] = useState<string[]>([]);
  const [faultCode, setFaultCode] = useState('');
  const [aiTranslation, setAiTranslation] = useState('');
  const [location, setLocation] = useState('');
  const [radius, setRadius] = useState('10km');
  const [selectedMechanic, setSelectedMechanic] = useState<Mechanic | null>(null);
  const [paymentOption, setPaymentOption] = useState<'full' | 'deposit'>('full');
  const [paymentMethod, setPaymentMethod] = useState<string | null>(null);
  const [view, setView] = useState<'quote' | 'dashboard' | 'profile'>('quote');
  const [activeJobs, setActiveJobs] = useState<Job[]>([]);
  // Split the garage job list: current/upcoming work vs finished history
  const [jobsView, setJobsView] = useState<'active' | 'past'>('active');
  const [isEditingDate, setIsEditingDate] = useState<string | null>(null);
  const [newDate, setNewDate] = useState('');
  const [userServiceItems, setUserServiceItems] = useState<UserServiceItem[]>([
    { id: '1', name: 'WOF Inspection', lastDoneDate: '2025-05-10', intervalMonths: 12 },
    { id: '2', name: 'Timing Belt', lastDoneMileage: 0, intervalMileage: 120000 },
  ]);
  const [isAddingServiceItem, setIsAddingServiceItem] = useState(false);
  const [newServiceItemName, setNewServiceItemName] = useState('');
  const [newServiceItemMileage, setNewServiceItemMileage] = useState('');
  const [suggestedJobs, setSuggestedJobs] = useState<string[]>([]);

  // Scheduling state
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    // Default to next weekday 2 business days from today
    const d = new Date();
    let added = 0;
    while (added < 2) {
      d.setDate(d.getDate() + 1);
      const day = d.getDay();
      if (day !== 0 && day !== 6) added++;
    }
    return d.toISOString().slice(0, 10);
  });
  const [selectedTime, setSelectedTime] = useState<string>('09:00');
  // Real next-available drop-off dates computed server-side from the workshop's
  // availability + parts lead time + business-day calendar.
  const [availableDates, setAvailableDates] = useState<{ date: string; day: string; label: string }[]>([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [estimatedReadyTime, setEstimatedReadyTime] = useState<string>('5:00 PM');
  const [collectNextDay, setCollectNextDay] = useState(false);
  
  // New user / history state
  const [isNewVehicle, setIsNewVehicle] = useState(false);
  const [purchaseDate, setPurchaseDate] = useState('');
  const [purchaseMileage, setPurchaseMileage] = useState('');
  const [manualHistory, setManualHistory] = useState<{date: string, service: string, provider: string, mileage?: string, price?: string, notes?: string, source_type?: string, id?: string, ai_summary?: string | null}[]>([]);
  const [showHistoryEntry, setShowHistoryEntry] = useState(false);
  const [showHistorySheet, setShowHistorySheet] = useState(false);
  const [entryDate, setEntryDate] = useState('');
  const [entryService, setEntryService] = useState('');
  const [entryProvider, setEntryProvider] = useState('');
  const [entryMileage, setEntryMileage] = useState('');
  const [entryPrice, setEntryPrice] = useState('');
  const [entryNotes, setEntryNotes] = useState('');
  const [isParsingReceipt, setIsParsingReceipt] = useState(false);
  const [receiptError, setReceiptError] = useState<string | null>(null);

  // Mechanic access permissions
  const [mechanicAccess, setMechanicAccess] = useState<Array<{ mechanicId: string; mechanicName: string; mechanicEmail: string; grantedAt: string; accessType: string }>>([]);
  const [accessLoading, setAccessLoading] = useState(false);
  // Multi-file drag-and-drop service-history import
  type ParsedRecord = { id: string; date: string; service: string; provider: string; mileage: string; price: string; notes: string; fileName: string };
  const [parsedBatch, setParsedBatch] = useState<ParsedRecord[]>([]);
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [batchSaving, setBatchSaving] = useState(false);
  const [showBatchReview, setShowBatchReview] = useState(false);
  const [isDiagnosticMode, setIsDiagnosticMode] = useState(false);
  const [diagnosticComment, setDiagnosticComment] = useState('');
  const [diagLights, setDiagLights] = useState<string[]>([]);
  const [diagCodes, setDiagCodes] = useState('');
  const [evQuoteConcern, setEvQuoteConcern] = useState('');
  const [brakeRotorCheckMode, setBrakeRotorCheckMode] = useState(false);
  const [isDiagnosticSimulatedComplete, setIsDiagnosticSimulatedComplete] = useState(false);
  const [isRepairFromDiagnostic, setIsRepairFromDiagnostic] = useState(false);
  const [insurancePolicyNumber, setInsurancePolicyNumber] = useState('');
  const [hasMBI, setHasMBI] = useState(false);
  const [mbiStatus, setMbiStatus] = useState<'none' | 'pre-approved' | 'not-claimed'>('none');
  const [claimNumber, setClaimNumber] = useState('');
  const [dob, setDob] = useState('');
  const [userName, setUserName] = useState<string | null>(null);
  const [isClaimApproved, setIsClaimApproved] = useState(false);

  // Verification states for registered plates
  const [showVerificationRequired, setShowVerificationRequired] = useState(false);
  const [verifiedEmailTarget, setVerifiedEmailTarget] = useState<string | null>(null);
  const [plateMatchError, setPlateMatchError] = useState<string | null>(null);

  // New customer registration
  const [showNewCustomerForm, setShowNewCustomerForm] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerEmail, setNewCustomerEmail] = useState('');
  // Manual vehicle entry fallback when rego lookup returns 404
  const [showManualVehicle, setShowManualVehicle] = useState(false);
  const [manualYear, setManualYear] = useState('');
  const [manualMake, setManualMake] = useState('');
  const [manualModel, setManualModel] = useState('');
  const [manualSubmodel, setManualSubmodel] = useState('');
  const [manualVehicleLoading, setManualVehicleLoading] = useState(false);
  const [manualVehicleError, setManualVehicleError] = useState<string | null>(null);
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newCustomerError, setNewCustomerError] = useState<string | null>(null);
  const [newCustomerLoading, setNewCustomerLoading] = useState(false);
  const [returningCustomerName, setReturningCustomerName] = useState<string | null>(null);
  // The customer's real email (from onboarding/verification) — used for Stripe checkout
  const [customerEmail, setCustomerEmail] = useState<string>('');
  // Per-vehicle service pricing loaded from the DB for the active vehicle
  const [vehiclePrices, setVehiclePrices] = useState<Record<string, number>>({});
  // Vehicle oil spec (from vehicle_specs) — used to calculate mechanic package price for this vehicle
  const [vehicleOilCapacity, setVehicleOilCapacity] = useState<number | null>(null);
  const [vehicleOilType, setVehicleOilType] = useState<string | null>(null);
  // Mechanic's service packages fetched when a mechanic is selected
  const [mechanicPackages, setMechanicPackages] = useState<any[]>([]);
  // The customer's garage — all vehicles on their account
  const [garageVehicles, setGarageVehicles] = useState<Vehicle[]>([]);
  const [customerOwnerId, setCustomerOwnerId] = useState<string | null>(null);
  // ── My Garage session gate: verified via passkey or magic link, valid 48h, this browser only ──
  const SESSION_KEY = CUSTOMER_SESSION_KEY;
  const SESSION_TTL = 48 * 60 * 60 * 1000;
  const [customerVerifiedAt, setCustomerVerifiedAt] = useState<number | null>(null);
  const garageUnlocked = customerVerifiedAt != null && (Date.now() - customerVerifiedAt) < SESSION_TTL;
  const readCustomerSession = (): any | null => { try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch { return null; } };
  // If the browser's storage is full the session wouldn't save, and the next refresh would
  // sign the customer out — so make room by dropping the cached health insights.
  const writeCustomerSession = (session: any) => {
    const json = JSON.stringify(session);
    try { localStorage.setItem(SESSION_KEY, json); return; } catch { /* storage full */ }
    try {
      Object.keys(localStorage).filter(k => k.startsWith(HEALTH_CACHE_PREFIX)).forEach(k => localStorage.removeItem(k));
      localStorage.setItem(SESSION_KEY, json);
    } catch { /* storage blocked (private window) */ }
  };
  // emptyConfirmed: the account really has no cars (last one removed, or the server said so).
  // Otherwise an empty list never overwrites cars already saved for the same customer.
  // token: the server's proof that this customer verified. Pass it at sign-in; leave it out to
  // keep the current one. Without one the garage stays locked, because every garage request needs it.
  const persistCustomerSession = (s: { ownerId: string | null; email: string; rego: string; vehicles: any[]; token?: string | null; pkGrant?: string | null; emptyConfirmed?: boolean }) => {
    const at = Date.now();
    const { emptyConfirmed, ...next } = s;
    const prev = readCustomerSession();
    const same = !!prev && !!next.ownerId && prev.ownerId === next.ownerId;
    const token = next.token || (same ? prev.token : null) || null;
    if (!token) return;
    setCustomerVerifiedAt(at);
    setVerifyAgain(false);
    const email = next.email || (same ? prev.email : '') || '';
    let vehicles = !next.vehicles.length && !emptyConfirmed && same ? (prev.vehicles ?? []) : next.vehicles;
    // Signing in again: keep cars that never made it to the account, so they can still be saved.
    if (next.token && same) {
      const waiting = (prev.vehicles ?? []).filter((v: any) => (prev.unsaved ?? []).includes(v.rego) && !vehicles.some((x: any) => x.rego === v.rego));
      if (waiting.length) vehicles = [...vehicles, ...waiting];
    }
    writeCustomerSession({
      ...next, email, token, vehicles,
      unsaved: same ? (prev.unsaved ?? []) : [],
      // Keep the passkey grant from an earlier verification unless a new one was issued.
      pkGrant: next.pkGrant || (prev?.email && prev.email === email ? prev.pkGrant : null) || null,
      verifiedAt: at,
    });
  };
  // Ask the customer to verify once more: the server turned the session down, or it was saved
  // before sessions had a token. Their plate is filled in and their cars stay saved.
  const [verifyAgain, setVerifyAgain] = useState(false);
  const askToVerifyAgain = (s: any) => {
    setCustomerVerifiedAt(null); setCustomerOwnerId(null); setGarageVehicles([]);
    setVerifyAgain(true);
    if (s?.email) setCustomerEmail(s.email);
    const plate = s?.rego || s?.vehicles?.[0]?.rego;
    if (plate) setRego(prev => prev || plate);
  };
  useEffect(() => {
    const onExpired = () => {
      const s = readCustomerSession();
      if (s) writeCustomerSession({ ...s, token: null });
      askToVerifyAgain(s);
    };
    window.addEventListener(CUSTOMER_AUTH_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(CUSTOMER_AUTH_EXPIRED_EVENT, onExpired);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const customerOwnerIdRef = useRef<string | null>(null);
  customerOwnerIdRef.current = customerOwnerId;
  const customerEmailRef = useRef('');
  customerEmailRef.current = customerEmail;
  const garageVehiclesRef = useRef<Vehicle[]>([]);
  garageVehiclesRef.current = garageVehicles;
  // Whatever is in the garage survives a refresh, not just what was there at sign-in.
  useEffect(() => {
    if (!garageUnlocked || !garageVehicles.length) return;
    const s = readCustomerSession();
    if (!s) return;
    // Cars still waiting to be saved to the account stay until the sync below has retried them.
    const waiting = (s.vehicles ?? []).filter((v: any) => (s.unsaved ?? []).includes(v.rego) && !garageVehicles.some(g => g.rego === v.rego));
    writeCustomerSession({ ...s, vehicles: [...garageVehicles, ...waiting] });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [garageVehicles, garageUnlocked]);
  // Save a car to the account. If that fails (bad connection), remember it and retry on the next load.
  const saveCarToAccount = async (ownerId: string, v: Vehicle): Promise<'saved' | 'taken' | 'failed'> => {
    let result: 'saved' | 'taken' | 'failed' = 'failed';
    try {
      const r = await customerFetch('/api/customer/add-vehicle', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rego: v.rego, make: v.make, model: v.model, year: v.year, variant: v.variant }),
      });
      result = r.ok ? 'saved' : r.status === 409 ? 'taken' : 'failed';
    } catch { /* offline */ }
    const s = readCustomerSession();
    if (s && s.ownerId === ownerId) {
      const rest = (s.unsaved ?? []).filter((x: string) => x !== v.rego);
      writeCustomerSession({ ...s, unsaved: result === 'failed' ? [...rest, v.rego] : rest });
    }
    // Someone else's car: fine to quote, but it isn't one of "My vehicles".
    if (result === 'taken') setGarageVehicles(prev => prev.filter(g => g.rego !== v.rego));
    return result;
  };
  // A customer can add a passkey once they've verified their email code (or used a passkey).
  const customerCanAddPasskey = () => {
    try { const v = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); return !!(v?.pkGrant && v?.email); } catch { return false; }
  };
  const [offerPasskey, setOfferPasskey] = useState<null | 'ask' | 'adding' | 'done' | 'error'>(null);
  const [offerPasskeyMsg, setOfferPasskeyMsg] = useState<string | null>(null);
  const addCustomerPasskey = async () => {
    if (!customerEmail) return;
    setOfferPasskey('adding'); setOfferPasskeyMsg(null);
    try {
      const r = await registerPasskey('customer', customerEmail, { displayName: userName || customerEmail });
      setOfferPasskey('done');
      setOfferPasskeyMsg(r.alreadyRegistered ? 'This device already has your passkey — you\'re all set.' : r.synced ? 'Passkey saved and synced to your other devices.' : 'Passkey saved on this device.');
    } catch (e: any) { setOfferPasskey('error'); setOfferPasskeyMsg(e?.message || 'Could not add a passkey.'); }
  };
  const clearCustomerSession = () => {
    setCustomerVerifiedAt(null); setCustomerOwnerId(null); setCustomerEmail(''); setGarageVehicles([]); setVerifyAgain(false); setUserName(null);
    try { localStorage.removeItem(SESSION_KEY); } catch {}
  };
  // Real mechanics from the DB (so bookings route to a real mechanic account)
  const [realMechanics, setRealMechanics] = useState<Mechanic[]>([]);

  // Fleet quote lookup state (vehicle_models + parts_data)
  const [fleetQuoteState, setFleetQuoteState] = useState<'loading' | 'instant' | 'fallback' | null>(null);
  const [fleetQuoteRange, setFleetQuoteRange] = useState<{ low: number; high: number } | null>(null);
  const [fleetVehicleId, setFleetVehicleId] = useState<string | null>(null);
  const [fleetPricesRaw, setFleetPricesRaw] = useState<Record<string, any>>({});
  const [waterPumpInDB, setWaterPumpInDB] = useState(false);
  const [differentialInDB, setDifferentialInDB] = useState(false);
  const [differentialApplicable, setDifferentialApplicable] = useState(false);
  const [vehicleTimingDrive, setVehicleTimingDrive] = useState<'belt' | 'chain' | 'na' | null>(null);
  const isEV = vehicle?.make?.toLowerCase() === 'tesla' ||
               !!vehicle?.fuelType?.toLowerCase()?.includes('electric') ||
               (vehicleTimingDrive === 'na' && !!vehicle?.make);
  const [fleetShopFee, setFleetShopFee] = useState<number | null>(null);
  const [waterPumpRecommended, setWaterPumpRecommended] = useState(false);
  const [waterPump, setWaterPump] = useState<{ partsLow: number; partsHigh: number; labourExtra: number; low: number; high: number } | null>(null);
  const [timingIntervalKm, setTimingIntervalKm] = useState<number | null>(null);
  const [addWaterPump, setAddWaterPump] = useState(false);
  const [customServiceQuery, setCustomServiceQuery] = useState('');
  const [customSearchResults, setCustomSearchResults] = useState<Array<{ id: string; name: string; indicativePrice: number }>>([]);
  const [customSearchDone, setCustomSearchDone] = useState(false);
  const [customSearchLoading, setCustomSearchLoading] = useState(false);
  const [editingMileage, setEditingMileage] = useState(false);

  // Service log inline editing
  const [editingLogIdx, setEditingLogIdx] = useState<number | null>(null);
  const [editLogDate, setEditLogDate] = useState('');
  const [editLogService, setEditLogService] = useState('');
  const [editLogProvider, setEditLogProvider] = useState('');
  const [editLogMileage, setEditLogMileage] = useState('');
  const [editLogPrice, setEditLogPrice] = useState('');
  const [editLogNotes, setEditLogNotes] = useState('');

  // "Job not listed here" quote request
  const [showUnlistedQuote, setShowUnlistedQuote] = useState(false);
  const [carjamVehicle, setCarjamVehicle] = useState<{
    make: string; model: string; year: number; variant: string;
    vin: string | null; engineCc: number | null; transmissionType: string | null;
    fuelType: string | null; stolenFlag: boolean; latestOdometer: number | null;
    power: number | null; rawMake: string;
    // legacy compat
    bodyType?: string; fuel?: string;
  } | null>(null);
  const [carjamStolenWarning, setCarjamStolenWarning] = useState(false);
  const [vehicleModelSpec, setVehicleModelSpec] = useState<{ id?: string | null; engine_code: string | null; engine_cc: number | null; fuel: string | null; transmission: string | null; timing_drive: string | null; submodel?: string | null } | null>(null);
  const [vehicleModelOptions, setVehicleModelOptions] = useState<any[]>([]);
  const [showSubmodelPicker, setShowSubmodelPicker] = useState(false);
  const [quoteFallbackCategoryId, setQuoteFallbackCategoryId] = useState<number | null>(null);

  const [mechanicsLoading, setMechanicsLoading] = useState(true);
  const [approxCoords, setApproxCoords] = useState<{ lat: number; lng: number } | null>(null);
  useEffect(() => {
    fetch('/api/mechanics')
      .then(r => r.json())
      .then(d => {
        setRealMechanics((d.mechanics || []).map(mapMechanicRecord));
        setApproxCoords(d.approx || null);
        setMechanicsLoading(false);
      })
      .catch(() => { setMechanicsLoading(false); });
  }, []);

  // Consumer location for distance-based mechanic search (Google/device location services)
  const [customerCoords, setCustomerCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationAsked, setLocationAsked] = useState(false);

  // ── Customer AI assistant (diagnostic + maintenance chat) ──
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'assistant'; text: string; image?: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [chatPhoto, setChatPhoto] = useState<string | null>(null);
  const chatStarters = [
    'When are my spark plugs due?',
    'Grinding noise when I brake — what is it?',
    'My car is overdue a service, what do I need?',
    'A warning light is on — is it safe to drive?',
  ];
  const sendChat = async (text: string, photo?: string | null) => {
    const t = text.trim();
    const img = photo ?? chatPhoto;
    if (!t && !img || chatBusy) return;
    const userMsg: { role: 'user'; text: string; image?: string } = { role: 'user', text: t || 'What can you see in this photo?' };
    if (img) userMsg.image = img;
    const next = [...chatMessages, userMsg];
    setChatMessages(next);
    setChatInput('');
    setChatPhoto(null);
    setChatBusy(true);
    try {
      const res = await customerFetch('/api/ai/customer-assistant', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: next.map(m => ({ role: m.role, content: m.text, ...(m.image ? { image: m.image } : {}) })),
          rego: vehicle?.rego,
          lat: customerCoords?.lat, lng: customerCoords?.lng,
        }),
      });
      const d = await res.json();
      setChatMessages(m => [...m, { role: 'assistant', text: res.ok ? (d.reply || 'Sorry, I could not answer that.') : (d.error || 'Assistant unavailable.') }]);
    } catch {
      setChatMessages(m => [...m, { role: 'assistant', text: 'The assistant is unavailable right now. Please try again.' }]);
    } finally {
      setChatBusy(false);
    }
  };
  const requestLocation = () => {
    setLocationAsked(true);
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      pos => setCustomerCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => { /* denied — fall back to showing all mechanics */ },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 600000 },
    );
  };
  const haversineKm = (a: { lat: number; lng: number }, b: { lat: number; lng: number }) => {
    const R = 6371, toRad = (d: number) => d * Math.PI / 180;
    const dLat = toRad(b.lat - a.lat), dLng = toRad(b.lng - a.lng);
    const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)) * 10) / 10;
  };
  // Mechanics with a real distance from the consumer (when location known)
  const mechanicsByDistance = useMemo(() => {
    if (!customerCoords) return realMechanics;
    return realMechanics
      .map(m => (m.latitude != null && m.longitude != null && m.latitude !== 0 && m.longitude !== 0)
        ? { ...m, distance: haversineKm(customerCoords, { lat: m.latitude, lng: m.longitude }) }
        : m)
      // Promoted (Pro/Max) workshops first, then nearest — Starter stays listed
      .sort((a, b) => (Number(!!b.isFeatured) - Number(!!a.isFeatured)) || (a.distance - b.distance));
  }, [realMechanics, customerCoords]);

  // Every workshop has its own labour rate and shop fee, so each one's full price list for this
  // car is fetched once and totals are worked out from it — they always match what's ticked.
  // Arrived on one workshop's own booking link → only that workshop's prices apply.
  const [directBookProfile, setDirectBookProfile] = useState<Mechanic | null>(null);
  const priceKey = vehicle?.rego ? `${vehicle.rego}|${vehicleModelSpec?.id || ''}` : '';
  const [shopPrices, setShopPrices] = useState<{ key: string; byShop: Record<string, Record<string, number>> }>({ key: '', byShop: {} });
  const shopPriceAsked = useRef<Set<string>>(new Set());
  // The customer's city: shared location, then their saved home, then a guess from the connection.
  const customerCity = (customerCoords && cityFromCoords(customerCoords.lat, customerCoords.lng)) || cityFromText(location) || (approxCoords && cityFromCoords(approxCoords.lat, approxCoords.lng)) || null;
  const cityShops = useMemo(() => {
    if (directBookProfile) return { city: null, shops: [directBookProfile] };
    const inCity = customerCity ? mechanicsByDistance.filter(m => (cityFromCoords(m.latitude, m.longitude) || cityFromText(m.address)) === customerCity) : [];
    return { city: inCity.length ? customerCity : null, shops: (inCity.length ? inCity : mechanicsByDistance).slice(0, 12) };
  }, [mechanicsByDistance, customerCity, directBookProfile]);
  useEffect(() => {
    if (!priceKey || step < 2) return;
    // Step 2 needs the customer's city; the workshop list needs everyone on it.
    (step >= 4 ? mechanicsByDistance : cityShops.shops).forEach(async (m) => {
      const ask = `${priceKey}|${m.id}`;
      if (!m.id || shopPriceAsked.current.has(ask)) return;
      shopPriceAsked.current.add(ask);
      try {
        const r = await fetch(`/api/fleet-prices?rego=${encodeURIComponent(vehicle!.rego)}&mechanic=${encodeURIComponent(m.id)}${vehicleModelSpec?.id ? `&vehicleModelId=${encodeURIComponent(vehicleModelSpec.id)}` : ''}`);
        if (!r.ok) throw new Error(String(r.status));
        const fp = await r.json();
        // Each service's .high already includes the workshop's shop fee where it applies.
        const list: Record<string, number> = {};
        for (const [id, p] of Object.entries(fp?.prices ?? {}) as [string, any][]) if (Number(p?.high) > 0) list[id] = Number(p.high);
        setShopPrices(prev => ({ key: priceKey, byShop: { ...(prev.key === priceKey ? prev.byShop : {}), [m.id]: list } }));
      } catch { shopPriceAsked.current.delete(ask); /* that card keeps the general estimate */ }
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [priceKey, step >= 2, step >= 4, mechanicsByDistance, cityShops]);
  const shopPriceLists = shopPrices.key === priceKey ? shopPrices.byShop : {};
  const shopDoes = (m: Mechanic, id: string) => !(id === 'wof' && (m as any).wofDisabled) && !(id === 'ppi' && (m as any).offersPpi === false);
  // Cheapest price for one service at a workshop in the customer's city.
  const fromPrice = (id: string): number | null => {
    const prices = cityShops.shops.filter(m => shopDoes(m, id)).map(m => shopPriceLists[m.id]?.[id]).filter((n): n is number => n > 0);
    return prices.length ? Math.min(...prices) : null;
  };
  const shopTotal = (m: Mechanic): number => {
    const list = shopPriceLists[m.id];
    if (!list) return 0;
    let t = selectedServices.reduce((sum, id) => sum + (list[id] || 0), 0);
    if (addWaterPump && waterPump && (selectedServices.includes('timing') || selectedServices.includes('timing_chain_full'))) t += list['thermostat_housing'] || waterPump.high;
    return t;
  };
  const mechanicPrices: Record<string, number> = {};
  for (const m of [...mechanicsByDistance, ...cityShops.shops]) { const t = shopTotal(m); if (t > 0) mechanicPrices[m.id] = t; }
  // The cheapest single workshop for everything ticked — a total someone can actually book.
  const cheapestShop = cityShops.shops.filter(m => mechanicPrices[m.id] && selectedServices.every(id => shopDoes(m, id))).sort((x, y) => mechanicPrices[x.id] - mechanicPrices[y.id])[0] || null;

  // "Learn more" expansion on a mechanic-list card — lazy-loads bio/phone (public
  // profile endpoint) and operating hours (availability endpoint) only once per
  // mechanic, the first time its card is expanded.
  const [expandedMechanicId, setExpandedMechanicId] = useState<string | null>(null);
  const [mechanicDetails, setMechanicDetails] = useState<Record<string, {
    bio: string | null; phone: string | null;
    slots: { day_of_week: number; start_time: string; end_time: string }[];
    loading: boolean;
  }>>({});
  const toggleMechanicDetails = async (mechanicId: string) => {
    if (expandedMechanicId === mechanicId) { setExpandedMechanicId(null); return; }
    setExpandedMechanicId(mechanicId);
    if (mechanicDetails[mechanicId]) return;
    setMechanicDetails(prev => ({ ...prev, [mechanicId]: { bio: null, phone: null, slots: [], loading: true } }));
    try {
      const [profileRes, availRes] = await Promise.all([
        fetch(`/api/mechanic/public/${mechanicId}`).then(r => r.json()).catch(() => null),
        fetch(`/api/mechanic/availability?mechanicId=${encodeURIComponent(mechanicId)}`).then(r => r.json()).catch(() => null),
      ]);
      setMechanicDetails(prev => ({
        ...prev,
        [mechanicId]: {
          bio: profileRes?.mechanic?.bio || null,
          phone: profileRes?.mechanic?.phone || null,
          slots: availRes?.slots || [],
          loading: false,
        },
      }));
    } catch {
      setMechanicDetails(prev => ({ ...prev, [mechanicId]: { bio: null, phone: null, slots: [], loading: false } }));
    }
  };
  const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const formatHour = (t: string) => {
    const [h, m] = t.split(':').map(Number);
    const period = h >= 12 ? 'pm' : 'am';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return m ? `${h12}:${String(m).padStart(2, '0')}${period}` : `${h12}${period}`;
  };

  // OTP Verification States
  const [showOTPModal, setShowOTPModal] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpSentEmail, setOtpSentEmail] = useState('');
  const [otpVerificationError, setOtpVerificationError] = useState('');
  const [otpResendCooldown, setOtpResendCooldown] = useState(0);
  const [otpResendMsg, setOtpResendMsg] = useState<string | null>(null);
  // Magic-link verification state
  const [magicVerifying, setMagicVerifying] = useState(false);
  // Pending vehicle claim (from transfer invite link ?claim=<token>)
  const [claimToken, setClaimToken] = useState<string | null>(() => new URLSearchParams(window.location.search).get('claim'));
  const [claimInfo, setClaimInfo] = useState<{ rego: string; vehicleLabel: string; recipientEmail: string } | null>(null);
  const [claimOtpSent, setClaimOtpSent] = useState(false);
  const [claimOtp, setClaimOtp] = useState('');
  const [claimLoading, setClaimLoading] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claimCodeError, setClaimCodeError] = useState<string | null>(null);
  const [claimDone, setClaimDone] = useState(false);

  // Restore a recent (≤48h) verified session on this browser
  useEffect(() => {
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      if (!raw) return;
      const s = JSON.parse(raw);
      // A session with no account and no cars is a leftover from a bad sign-in: start clean.
      const blank = !s.ownerId && !(Array.isArray(s.vehicles) && s.vehicles.length);
      if (!blank && s.verifiedAt && (Date.now() - s.verifiedAt) < SESSION_TTL) {
        if (s.token) {
          setCustomerVerifiedAt(s.verifiedAt);
          if (s.ownerId) setCustomerOwnerId(s.ownerId);
          if (s.email) setCustomerEmail(s.email);
          if (Array.isArray(s.vehicles) && s.vehicles.length) {
            setGarageVehicles(s.vehicles.map((r: any) => ({ id: r.rego, rego: r.rego, make: r.make, model: r.model, year: r.year, variant: r.variant ?? undefined, mileage: r.mileage ?? 0, thumbnail: r.thumbnail ?? undefined })));
          }
        } else askToVerifyAgain(s);
        // A returning, verified customer should land on their garage — not the quote flow —
        // unless they arrived via a special link (standalone quote, payment return, etc.).
        const sp = new URLSearchParams(window.location.search);
        if (!sp.get('quote') && !sp.get('session_id') && !sp.get('reschedule_accept') && !sp.get('vt')) {
          setView('dashboard');
        }
      } else {
        localStorage.removeItem(SESSION_KEY);
      }
    } catch {}
  }, []);

  // Load ALL of this customer's real bookings (multiple jobs, persistent across refresh)
  const loadCustomerBookings = async () => {
    if (!customerOwnerId) return;
    try {
      const res = await customerFetch('/api/customer/bookings');
      const { bookings } = await res.json();
      if (!Array.isArray(bookings)) return;
      const mapped: Job[] = bookings
        .filter((r: any) => !['cancelled', 'declined'].includes(r.status))
        .map((r: any) => ({
          id: r.id, vehicleId: r.vehicle_rego || '', serviceIds: r.service_ids || [],
          mechanicId: r.mechanic_id || '', status: r.status || 'booked',
          paymentStatus: r.payment_status === 'confirmed' ? 'confirmed' : r.payment_status || 'pending',
          paymentMethod: r.payment_method || '', date: r.date || '',
          totalPrice: parseFloat(r.total_price) || 0,
          quotedPrice: r.quoted_price != null ? parseFloat(r.quoted_price) : undefined,
          quoteNote: r.quote_note || undefined,
          quoteItems: r.quote_items || undefined,
          depositPaid: r.deposit_paid ?? undefined,
          description: r.description || undefined, customerName: r.customer_name || undefined,
          email: r.email || undefined, phone: r.phone || undefined,
          // Mechanic profile fields — enriched server-side
          transactionId: r.transaction_id || undefined,
          mechanicName: r.mechanic_name || undefined,
          mechanicAddress: r.mechanic_address || undefined,
          mechanicPhone: r.mechanic_phone || undefined,
          cancellationNoticeHours: r.cancellation_notice_hours ?? 24,
          cancellationRefundPct: r.cancellation_partial_refund_pct ?? 50,
        } as any));
      setActiveJobs(mapped);
    } catch { /* keep local jobs */ }
  };
  // Sync the vehicle list from the server when the garage unlocks. The saved list only changes
  // on a real answer: if the request fails, the cars already on screen stay put.
  useEffect(() => {
    if (!garageUnlocked || !customerOwnerId) return;
    const ownerId = customerOwnerId;
    let cancelled = false;   // signed out (or switched account) before the answer arrived
    (async () => {
      const stored = readCustomerSession();
      const unsaved: string[] = stored?.ownerId === ownerId ? (stored.unsaved ?? []) : [];
      const stillUnsaved = new Set<string>();
      for (const car of (stored?.vehicles ?? []).filter((v: any) => unsaved.includes(v.rego))) {
        if (await saveCarToAccount(ownerId, car) === 'failed') stillUnsaved.add(car.rego);
        if (cancelled) return;
      }
      const before = new Set(garageVehiclesRef.current.map(v => v.rego));
      const r = await customerFetch('/api/customer/vehicles');
      const d = r.ok ? await r.json() : null;
      if (cancelled || !Array.isArray(d?.vehicles)) return;
      const fresh: Vehicle[] = d.vehicles.map((v: any) => ({ id: v.rego, rego: v.rego, make: v.make, model: v.model, year: v.year, variant: v.variant ?? undefined, mileage: v.mileage ?? 0, thumbnail: v.thumbnail ?? undefined }));
      const onAccount = new Set(fresh.map(v => v.rego));
      // Keep cars added while we were asking, and any that still couldn't be saved.
      const merged = [...fresh, ...garageVehiclesRef.current.filter(v => !onAccount.has(v.rego) && (!before.has(v.rego) || stillUnsaved.has(v.rego)))];
      setGarageVehicles(merged);
      persistCustomerSession({ ownerId, email: customerEmailRef.current, rego: merged[0]?.rego ?? '', vehicles: merged, emptyConfirmed: true });
    })().catch(() => {});
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [garageUnlocked, customerOwnerId]);

  useEffect(() => { if (garageUnlocked) loadCustomerBookings(); /* eslint-disable-next-line */ }, [garageUnlocked, customerOwnerId, garageVehicles.length]);

  // Auto-select the first non-archived vehicle when the garage opens so service history shows immediately
  useEffect(() => {
    if (!garageUnlocked || view !== 'garage') return;
    const first = garageVehicles.find(gv => !archivedRegos.includes(gv.rego));
    if (first && first.rego !== vehicle?.rego) loadVehicleByRego(first.rego);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [garageUnlocked, garageVehicles.length, view]);

  // Abandoned-booking recovery: verify-link can hand back the draft the
  // customer left mid-booking (jobs ticked + mechanic chosen). Landed here
  // (rather than inline in the verify effect below) so the actual resume —
  // re-selecting the mechanic — runs once selectedServices has re-rendered
  // with the resumed jobs, avoiding a stale-closure read of the old (empty)
  // selectedServices inside chooseMechanic.
  const [resumeMechanicProfile, setResumeMechanicProfile] = useState<Mechanic | null>(null);
  useEffect(() => {
    if (!resumeMechanicProfile || selectedServices.length === 0) return;
    chooseMechanic(resumeMechanicProfile);
    setResumeMechanicProfile(null);
  }, [resumeMechanicProfile, selectedServices]);

  // Verify a magic link on load (?vt=token)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const vt = params.get('vt');
    if (!vt) return;
    setMagicVerifying(true);
    window.history.replaceState({}, document.title, window.location.pathname);
    fetch(`/api/customer/verify-link?token=${encodeURIComponent(vt)}`)
      .then(r => r.json())
      .then(async (d) => {
        if (!d.success) { setPlateMatchError(d.error || 'Link invalid or expired.'); return; }
        if (d.email) setCustomerEmail(d.email);
        if (d.ownerId) setCustomerOwnerId(d.ownerId);
        if (Array.isArray(d.vehicles) && d.vehicles.length) {
          setGarageVehicles(d.vehicles.map((r: any) => ({ id: r.rego, rego: r.rego, make: r.make, model: r.model, year: r.year, variant: r.variant ?? undefined, mileage: r.mileage ?? 0, thumbnail: r.thumbnail ?? undefined })));
        }
        setRego(d.rego);
        persistCustomerSession({ ownerId: d.ownerId ?? null, email: d.email ?? '', rego: d.rego, vehicles: d.vehicles ?? [], token: d.customerToken ?? null, pkGrant: d.pkGrant ?? null });
        await loadVehicleByRego(d.rego);

        // Abandoned-booking recovery link — resume the booking flow itself
        // (jobs pre-ticked, mechanic pre-selected) instead of the plain garage
        // dashboard, so "Complete My Booking" actually completes the booking.
        if (d.resumeDraft?.serviceIds?.length) {
          setSelectedServices(d.resumeDraft.serviceIds);
          setView('quote');
          setStep(2);
          if (d.resumeDraft.mechanicId) {
            fetch(`/api/mechanic/public/${encodeURIComponent(d.resumeDraft.mechanicId)}`)
              .then(r => r.json())
              .then(mp => { if (mp?.mechanic) setResumeMechanicProfile(mapMechanicRecord(mp.mechanic)); })
              .catch(() => {});
          }
        } else {
          setView('dashboard');
        }
      })
      .catch(() => setPlateMatchError('Verification failed. Please try again.'))
      .finally(() => setMagicVerifying(false));
  }, []);
  // QR deep-link → review-and-pay with the mechanic's quote pre-loaded
  const [quoteReview, setQuoteReview] = useState<any | null>(null);
  const [quotePaying, setQuotePaying] = useState(false);
  const [quoteDate, setQuoteDate] = useState('');
  const [quoteMsg, setQuoteMsg] = useState<string | null>(null);
  const [quoteSlots, setQuoteSlots] = useState<{ days: { date: string; open: string; close: string; times: string[] }[]; ready: Record<string, string | null>; labourHours: number } | null>(null);
  const [quoteSlotsErr, setQuoteSlotsErr] = useState(false);
  const [quoteDay, setQuoteDay] = useState('');
  const [quoteManage, setQuoteManage] = useState<'' | 'reschedule' | 'cancel'>(() => {
    const m = new URLSearchParams(window.location.search).get('manage');
    return m === 'reschedule' || m === 'cancel' ? m : '';
  });
  // Drop-off days/times for quotes the customer can book themselves.
  useEffect(() => {
    if (!quoteReview?.id || !(quoteReview.allowBooking || (quoteReview.canManage && quoteManage === 'reschedule'))) return;
    if (quoteSlots) return;
    setQuoteSlotsErr(false);
    fetch(`/api/quote/${encodeURIComponent(quoteReview.id)}/slots`).then(r => r.ok ? r.json() : Promise.reject())
      .then(d => { setQuoteSlots(d); if (d.days?.[0]) setQuoteDay(cur => cur || d.days[0].date); })
      .catch(() => setQuoteSlotsErr(true));
  }, [quoteReview?.id, quoteReview?.allowBooking, quoteReview?.canManage, quoteManage]);
  const [quoteOnlyMode, setQuoteOnlyMode] = useState(() => !!new URLSearchParams(window.location.search).get('quote'));

  // Direct-booking link (?book=<mechanicId>) — a mechanic's own shareable link.
  // Shows a standalone "Book with [Name]" landing screen; once confirmed, the
  // customer goes through the normal flow but the mechanic-choice step is
  // skipped entirely and every price/booking is locked to this one mechanic.
  const [directBookMechanicIdParam] = useState(() => new URLSearchParams(window.location.search).get('book'));
  const [directBookConfirmed, setDirectBookConfirmed] = useState(false);
  const [directBookError, setDirectBookError] = useState(false);
  useEffect(() => {
    if (!directBookMechanicIdParam) return;
    window.history.replaceState({}, document.title, window.location.pathname);
    fetch(`/api/mechanic/public/${encodeURIComponent(directBookMechanicIdParam)}`)
      .then(r => r.json())
      .then(d => { if (d?.mechanic) setDirectBookProfile(mapMechanicRecord(d.mechanic)); else setDirectBookError(true); })
      .catch(() => setDirectBookError(true));
  }, [directBookMechanicIdParam]);

  useEffect(() => {
    // Load transfer claim info if arriving via invite link
    if (claimToken) {
      window.history.replaceState({}, document.title, window.location.pathname);
      fetch(`/api/customer/transfer-invite?token=${encodeURIComponent(claimToken)}`)
        .then(r => r.json())
        .then(d => { if (d.rego) setClaimInfo(d); else { setClaimError('This invite link is invalid or has expired.'); setClaimToken(null); } })
        .catch(() => { setClaimError('Could not load invite. Try again.'); setClaimToken(null); });
    }

    const params = new URLSearchParams(window.location.search);
    const qid = params.get('quote');
    if (!qid) return;
    window.history.replaceState({}, document.title, window.location.pathname);
    fetch(`/api/quote/${encodeURIComponent(qid)}`).then(r => r.json()).then(d => { if (d && d.id) setQuoteReview(d); else setQuoteOnlyMode(false); }).catch(() => setQuoteOnlyMode(false));
  }, []);
  const payQuote = async (kind: 'deposit' | 'full' = 'full') => {
    if (!quoteReview) return;
    setQuoteMsg(null);
    if (quoteReview.allowBooking && !quoteDate) { setQuoteMsg('Choose a drop-off date and time first.'); return; }
    setQuotePaying(true);
    try {
      // Stripe checkout is a full page navigation away and back — all in-memory
      // React state (quoteReview, quoteOnlyMode) is lost. Persist just enough to
      // rebuild the confirmation screen on return, or the customer lands on a
      // blank "Enter Your Car" with no sign their payment succeeded.
      localStorage.setItem('pending_quote_payment', JSON.stringify({
        id: quoteReview.id, rego: quoteReview.rego, vehicleLabel: quoteReview.vehicleLabel,
        mechanicName: quoteReview.mechanicName, serviceIds: quoteReview.serviceIds,
        note: quoteReview.note, total: quoteReview.total,
      }));
      // Phone/walk-in quotes: the server works out the deposit/balance and records the
      // customer's chosen date. Online quotes keep the original full-payment checkout.
      const res = quoteReview.isManual
        ? await fetch(`/api/quote/${encodeURIComponent(quoteReview.id)}/checkout`, {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ payKind: kind, date: quoteDate || undefined, customerEmail: customerEmail || undefined }),
          })
        : await customerFetch('/api/stripe/create-payment', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ amount: quoteReview.total, bookingId: quoteReview.id, customerEmail: customerEmail || undefined, description: `Torqued quote ${quoteReview.id}` }),
          });
      const session = await res.json();
      if (!res.ok) { setQuoteMsg(session?.error || 'Could not start checkout.'); localStorage.removeItem('pending_quote_payment'); setQuotePaying(false); return; }
      if (session?.url) { window.location.href = session.url; return; }
      localStorage.removeItem('pending_quote_payment');
      setQuotePaying(false);
    } catch { localStorage.removeItem('pending_quote_payment'); setQuotePaying(false); }
  };

  const bookQuote = async () => {
    if (!quoteReview) return;
    setQuoteMsg(null);
    if (!quoteDate) { setQuoteMsg('Choose a drop-off date and time first.'); return; }
    setQuotePaying(true);
    try {
      const r = await fetch(`/api/quote/${encodeURIComponent(quoteReview.id)}/book`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date: quoteDate }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setQuoteMsg(d.error || 'Could not book.'); return; }
      setQuoteReview((q: any) => ({ ...q, scheduled: true, allowBooking: false, date: d.date, estimatedReady: d.estimatedReady || null, justBooked: true }));
    } catch { setQuoteMsg('Could not book — check your connection and try again.'); }
    finally { setQuotePaying(false); }
  };
  // 'HH:mm' → '9:00 am'
  const fmtClock = (t: string) => { const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`; };
  // 'YYYY-MM-DD' → parts, read as a calendar date (no timezone shift)
  const dayParts = (iso: string) => { const d = new Date(`${iso}T00:00:00Z`); const f = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString('en-NZ', { timeZone: 'UTC', ...o }); return { wd: f({ weekday: 'short' }), day: f({ day: 'numeric' }), mon: f({ month: 'short' }), long: f({ weekday: 'long', day: 'numeric', month: 'long' }) }; };
  // Ready time, with the day only when it isn't the drop-off day
  const fmtReady = (ready: string, drop?: string) => {
    const [rd, rt] = String(ready).split('T');
    const same = drop && String(drop).slice(0, 10) === rd;
    return same ? fmtClock(rt.slice(0, 5)) : `${fmtClock(rt.slice(0, 5))} ${dayParts(rd).long}`;
  };
  type SlotData = { days: { date: string; open: string; close: string; times: string[] }[]; ready: Record<string, string | null>; labourHours: number };
  // Day chips → morning/afternoon times → drop-off + estimated ready. `value` is 'YYYY-MM-DDTHH:mm' or ''.
  const renderSlotPicker = (o: { slots: SlotData; dayIso: string; onDay: (iso: string) => void; value: string; onPick: (v: string) => void; dayLabel?: string }) => {
    const { slots, value } = o;
    const day = slots.days.find(d => d.date === o.dayIso) || slots.days[0];
    const ready = value ? slots.ready[value] : null;
    const am = day.times.filter(t => Number(t.slice(0, 2)) < 12);
    const pm = day.times.filter(t => Number(t.slice(0, 2)) >= 12);
    const timeBtn = (t: string) => {
      const v = `${day.date}T${t}`;
      return (
        <button key={t} type="button" role="radio" aria-checked={value === v} onClick={() => o.onPick(v)}
          className={cn('h-11 rounded-xl border text-sm font-semibold transition-colors', value === v ? 'bg-torqued-red border-torqued-red text-white' : 'border-border bg-background text-foreground hover:border-torqued-red/50')}>{fmtClock(t)}</button>
      );
    };
    return (
      <div className="space-y-5">
        <div className="space-y-2">
          <p className="text-sm font-bold text-foreground">1. Pick a {o.dayLabel || 'drop-off day'}</p>
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 snap-x" role="radiogroup" aria-label="Drop-off day">
            {slots.days.map((d, idx) => {
              const dp = dayParts(d.date); const on = d.date === day.date;
              return (
                <button key={d.date} type="button" role="radio" aria-checked={on} aria-label={dp.long}
                  onClick={() => o.onDay(d.date)}
                  className={cn('snap-start shrink-0 w-[4.25rem] rounded-2xl border py-2 text-center transition-colors', on ? 'bg-torqued-red border-torqued-red text-white' : 'border-border bg-background text-foreground hover:border-torqued-red/50')}>
                  <span className={cn('block text-[11px] font-semibold uppercase', on ? 'text-white/80' : 'text-muted')}>{idx === 0 ? 'Soonest' : dp.wd}</span>
                  <span className="block text-xl font-bold leading-tight">{dp.day}</span>
                  <span className={cn('block text-[11px]', on ? 'text-white/80' : 'text-muted')}>{idx === 0 ? `${dp.wd} ${dp.mon}` : dp.mon}</span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="space-y-2">
          <p className="text-sm font-bold text-foreground">2. Pick a drop-off time <span className="font-normal text-muted">· open {fmtClock(day.open)}–{fmtClock(day.close)}</span></p>
          <div className="space-y-2" role="radiogroup" aria-label="Drop-off time">
            {am.length > 0 && <div><p className="text-xs text-muted mb-1">Morning</p><div className="grid grid-cols-3 gap-2">{am.map(timeBtn)}</div></div>}
            {pm.length > 0 && <div><p className="text-xs text-muted mb-1">Afternoon</p><div className="grid grid-cols-3 gap-2">{pm.map(timeBtn)}</div></div>}
          </div>
        </div>
        {value && (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4" aria-live="polite">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Drop off</p>
                <p className="font-bold text-foreground">{dayParts(value.slice(0, 10)).wd} {dayParts(value.slice(0, 10)).day} {dayParts(value.slice(0, 10)).mon}</p>
                <p className="font-bold text-foreground">{fmtClock(value.slice(11, 16))}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Estimated ready</p>
                {ready ? (<>
                  <p className="font-bold text-emerald-700 dark:text-emerald-400">{fmtClock(ready.slice(11, 16))}</p>
                  <p className="text-sm text-foreground">{ready.slice(0, 10) === value.slice(0, 10) ? 'Same day' : `${dayParts(ready.slice(0, 10)).wd} ${dayParts(ready.slice(0, 10)).day} ${dayParts(ready.slice(0, 10)).mon}`}</p>
                </>) : <p className="text-sm text-muted">—</p>}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  };
  const renderDropoffPicker = () => {
    const q = quoteReview;
    if (!q?.allowBooking && !(q?.canManage && quoteManage === 'reschedule')) return null;
    if (quoteSlotsErr) return <p className="text-sm text-muted text-center">Couldn't load drop-off times — please refresh, or call the workshop to book.</p>;
    if (!quoteSlots) return <p className="text-sm text-muted text-center">Loading available times…</p>;
    if (!quoteSlots.days.length) return <p className="text-sm text-muted text-center">No online times are open right now — please call the workshop to book.</p>;
    return renderSlotPicker({
      slots: quoteSlots, dayIso: quoteDay, value: quoteDate,
      dayLabel: q.allowBooking ? 'drop-off day' : 'new drop-off day',
      onDay: iso => { setQuoteDay(iso); if (!quoteDate.startsWith(iso)) setQuoteDate(''); },
      onPick: v => { setQuoteDate(v); setQuoteMsg(null); },
    });
  };
  // The quote card — used by the standalone quote link and the in-portal modal.
  const renderQuoteCard = () => {
    const q = quoteReview;
    if (!q) return null;
    const label = q.vehicleLabel || q.rego || 'car';
    const vehicle = q.rego && !String(label).toUpperCase().includes(String(q.rego).toUpperCase()) ? `${label} (${q.rego})` : label;
    const lines: { label: string; amount: number }[] = Array.isArray(q.lines) ? q.lines : [];
    return (
      <div className="font-raleway space-y-6">
        <div className="space-y-2">
          <span className="torqued-badge text-[10px]">YOUR QUOTE IS READY</span>
          {q.customerName && <p className="text-lg font-bold text-foreground pt-1">Kia Ora {String(q.customerName).trim().split(/\s+/)[0]},</p>}
          <h2 className="text-2xl sm:text-[28px] leading-tight font-bold tracking-tight normal-case">Let's get your {vehicle} sorted</h2>
          {q.mechanicName && (
            <div className="text-sm text-muted space-y-0.5">
              <p>Quote from <span className="font-semibold text-foreground">{q.mechanicName}</span></p>
              {q.mechanicAddress && <p>{q.mechanicAddress}</p>}
              {q.mechanicPhone && <p><a href={`tel:${String(q.mechanicPhone).replace(/[^\d+]/g, '')}`} className="underline underline-offset-2 hover:text-foreground">{q.mechanicPhone}</a></p>}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-background p-4 space-y-2.5">
          {lines.length > 0 ? lines.map((l, i) => (
            <div key={i} className="flex justify-between gap-3 text-sm">
              <span className="text-foreground">{l.label}</span>
              <span className={cn('tabular-nums shrink-0', l.amount < 0 ? 'text-emerald-600' : 'text-foreground')}>{l.amount < 0 ? '−' : ''}${Math.abs(l.amount).toFixed(2)}</span>
            </div>
          )) : (q.serviceIds || []).map((id: string) => (
            <div key={id} className="flex justify-between text-sm">
              <span className="text-foreground">{serviceDisplayName(id, SERVICES.find(sv => sv.id === id)?.name || id)}</span>
              <span className="text-muted text-xs">Included</span>
            </div>
          ))}
          {(q.notes || (!lines.length && q.note)) && (
            <div className="border-t border-border pt-2.5">
              <p className="text-xs font-semibold uppercase tracking-wide text-muted mb-1">Notes from the workshop</p>
              <p className="text-sm text-foreground whitespace-pre-line">{q.notes || q.note}</p>
            </div>
          )}
          <div className="flex justify-between items-baseline border-t border-border pt-3">
            <span className="text-sm font-bold text-foreground">Total <span className="text-xs font-semibold text-muted">GST incl.</span></span>
            <span className="text-2xl font-bold text-torqued-red tabular-nums">${Number(q.total).toFixed(2)}</span>
          </div>
        </div>

        {q.allowBooking && renderDropoffPicker()}
        {renderQuoteManage()}
        {renderQuoteActions()}
        <p className="text-xs text-muted text-center">Flexible payment options (incl. Afterpay, Klarna) at checkout.</p>
      </div>
    );
  };
  const [quoteManageBusy, setQuoteManageBusy] = useState(false);
  const rescheduleQuote = async () => {
    if (!quoteReview || !quoteDate) { setQuoteMsg('Pick a new drop-off day and time first.'); return; }
    setQuoteManageBusy(true); setQuoteMsg(null);
    try {
      const r = await fetch(`/api/quote/${encodeURIComponent(quoteReview.id)}/reschedule`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ date: quoteDate }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setQuoteMsg(d.error || 'Could not reschedule.'); return; }
      setQuoteReview((q: any) => ({ ...q, date: d.date, estimatedReady: d.estimatedReady || null, justBooked: false, justPaid: false, justMoved: true }));
      setQuoteManage(''); setQuoteDate('');
    } catch { setQuoteMsg('Could not reschedule — check your connection and try again.'); }
    finally { setQuoteManageBusy(false); }
  };
  const cancelQuoteBooking = async () => {
    if (!quoteReview) return;
    setQuoteManageBusy(true); setQuoteMsg(null);
    try {
      const r = await fetch(`/api/quote/${encodeURIComponent(quoteReview.id)}/cancel`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { setQuoteMsg(d.error || 'Could not cancel.'); return; }
      setQuoteReview((q: any) => ({ ...q, cancelled: true, scheduled: false, canManage: false, allowBooking: false, justBooked: false, justPaid: false, justMoved: false }));
      setQuoteManage('');
    } catch { setQuoteMsg('Could not cancel — check your connection and try again.'); }
    finally { setQuoteManageBusy(false); }
  };
  // Booked drop-off: change it or cancel it (also where the email's buttons land).
  const renderQuoteManage = () => {
    const q = quoteReview;
    if (!q) return null;
    if (q.cancelled) return (
      <div className="rounded-2xl border border-border bg-background p-4 text-center space-y-1">
        <p className="font-bold text-foreground">This booking has been cancelled.</p>
        <p className="text-sm text-muted">{q.paid > 0 ? `The workshop will be in touch about the $${Number(q.paid).toFixed(2)} you've paid.` : 'Changed your mind? Call the workshop to book again.'}</p>
      </div>
    );
    if (!q.scheduled || !q.date) return null;
    const card = (
      <div className={cn('rounded-2xl border p-4 space-y-1', q.justBooked || q.justPaid || q.justMoved ? 'border-emerald-500/30 bg-emerald-500/10' : 'border-border bg-background')}>
        {(q.justBooked || q.justPaid || q.justMoved) && <p className="font-bold text-emerald-600">{q.justPaid ? '✓ Payment received — thank you' : q.justMoved ? '✓ Your booking has moved' : "✓ You're booked in"}</p>}
        <p className="text-sm text-foreground">Drop-off: <strong>{fmtQuoteWhen(q.date)}</strong></p>
        {q.estimatedReady && <p className="text-sm text-foreground">Estimated ready: <strong>{fmtReady(q.estimatedReady, q.date)}</strong></p>}
      </div>
    );
    if (!q.canManage) return card;
    if (quoteManage === 'cancel') return (
      <div className="space-y-3">
        {card}
        <div className="rounded-2xl border border-torqued-red/40 bg-torqued-red/5 p-4 space-y-3">
          <p className="text-sm text-foreground font-semibold">Cancel this booking?</p>
          {q.paid > 0 && <p className="text-sm text-muted">You've paid ${Number(q.paid).toFixed(2)}. The workshop will be in touch about it.</p>}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" className="border-border text-foreground" disabled={quoteManageBusy} onClick={() => setQuoteManage('')}>Keep booking</Button>
            <Button className="bg-torqued-red text-white" disabled={quoteManageBusy} onClick={cancelQuoteBooking}>{quoteManageBusy ? 'Cancelling…' : 'Yes, cancel'}</Button>
          </div>
        </div>
      </div>
    );
    if (quoteManage === 'reschedule') return (
      <div className="space-y-4">
        {card}
        {renderDropoffPicker()}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" className="border-border text-foreground" disabled={quoteManageBusy} onClick={() => { setQuoteManage(''); setQuoteDate(''); setQuoteMsg(null); }}>Keep current time</Button>
          <Button className="bg-torqued-red text-white" disabled={quoteManageBusy || !quoteDate} onClick={rescheduleQuote}>{quoteManageBusy ? 'Saving…' : 'Confirm new time'}</Button>
        </div>
      </div>
    );
    return (
      <div className="space-y-2">
        {card}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" className="border-border text-foreground" onClick={() => { setQuoteManage('reschedule'); setQuoteDate(''); setQuoteMsg(null); }}>Reschedule</Button>
          <Button variant="outline" className="border-border text-foreground" onClick={() => { setQuoteManage('cancel'); setQuoteMsg(null); }}>Cancel booking</Button>
        </div>
      </div>
    );
  };
  const fmtQuoteWhen = (d: any) => d ? new Date(d).toLocaleString('en-NZ', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }) : '';
  const renderQuoteActions = () => {
    const q = quoteReview;
    if (!q || q.cancelled || quoteManage) return quoteMsg ? <p className="text-sm text-torqued-red text-center font-semibold" role="alert">{quoteMsg}</p> : null;
    const money = (n: number) => `$${Number(n || 0).toFixed(2)}`;
    // Part (or all) of the job billed to an insurer / business: the customer sees and pays only their share.
    const covered = q.isManual && Number(q.accountShare) > 0 && q.billToName;
    const coveredAll = covered && !(Number(q.customerShare) > 0);
    const paidUp = q.paymentStatus === 'confirmed' || (q.isManual && q.total > 0 && !(q.balance > 0) && !coveredAll);
    if (!q.isManual) {
      return q.paymentStatus === 'confirmed'
        ? <div className="text-center text-emerald-500 font-bold text-sm py-2">✓ This quote has already been paid.</div>
        : <Button fullWidth size="lg" className="bg-torqued-red text-white" disabled={quotePaying} onClick={() => payQuote('full')}>{quotePaying ? 'Opening secure checkout…' : 'Review & pay securely'}</Button>;
    }
    const req = q.paymentRequirement || 'none';
    const depositDue = Number(q.depositOutstanding) || 0;
    const canBookFree = q.allowBooking && (req === 'none' || req === 'on_collection' || req === 'on_account' || coveredAll);
    return (
      <div className="space-y-3">
        {covered && (
          <div className="rounded-xl border border-border bg-background p-3 space-y-1 text-sm">
            <div className="flex justify-between gap-3"><span className="text-muted">Covered by {q.billToName}</span><span className="font-bold">{money(q.accountShare)}</span></div>
            <div className="flex justify-between gap-3"><span className="text-muted">Your share</span><span className="font-bold">{money(q.customerShare)}</span></div>
          </div>
        )}
        {q.paid > 0 && (
          <div className="rounded-xl border border-border bg-background p-3 space-y-1 text-sm">
            <div className="flex justify-between"><span className="text-muted">Paid so far</span><span className="font-bold">{money(q.paid)}</span></div>
            <div className="flex justify-between"><span className="text-muted">Balance</span><span className="font-bold">{money(q.balance)}</span></div>
          </div>
        )}
        {coveredAll ? (<>
          <p className="text-sm text-center text-muted">This job is billed to {q.billToName} — nothing for you to pay here.</p>
          {canBookFree && <Button fullWidth size="lg" className="bg-torqued-red text-white" disabled={quotePaying} onClick={bookQuote}>{quotePaying ? 'Booking…' : 'Book it in'}</Button>}
        </>) : paidUp ? <div className="text-center text-emerald-500 font-bold text-sm py-1">✓ {covered ? 'Your share is paid.' : 'Paid in full.'}</div> : (<>
          {req === 'deposit' && depositDue > 0 && <p className="text-xs text-muted text-center">The workshop asks for a {money(depositDue)} deposit {q.allowBooking ? 'to confirm your booking' : 'before work starts'}.</p>}
          {req === 'full_before' && <p className="text-xs text-muted text-center">Payment is needed before work starts.</p>}
          {req === 'on_collection' && <p className="text-xs text-muted text-center">Pay now, or when you collect your car.</p>}
          {depositDue > 0 ? (<>
            <Button fullWidth size="lg" className="bg-torqued-red text-white" disabled={quotePaying} onClick={() => payQuote('deposit')}>{quotePaying ? 'Opening secure checkout…' : `Pay ${money(depositDue)} deposit`}</Button>
            <Button fullWidth variant="outline" className="border-border text-foreground" disabled={quotePaying} onClick={() => payQuote('full')}>Pay in full — {money(q.balance)}</Button>
          </>) : (
            <Button fullWidth size="lg" className="bg-torqued-red text-white" disabled={quotePaying || !(q.balance > 0)} onClick={() => payQuote('full')}>{quotePaying ? 'Opening secure checkout…' : `Pay ${money(q.balance)} securely`}</Button>
          )}
          {req === 'on_account' && q.accountTerms && <p className="text-xs text-muted text-center">On account — {q.accountTerms}.</p>}
          {canBookFree && <Button fullWidth variant="outline" className="border-border text-foreground" disabled={quotePaying} onClick={bookQuote}>{req === 'on_account' ? 'Book now, charge to account' : 'Book now, pay at collection'}</Button>}
        </>)}
        {quoteMsg && <p className="text-sm text-torqued-red text-center font-semibold" role="alert">{quoteMsg}</p>}
      </div>
    );
  };

  // Verify a returning customer with a passkey. Magic link remains the fallback.
  const [passkeyError, setPasskeyError] = useState<string | null>(null);
  const [passkeyCardState, setPasskeyCardState] = useState<'idle' | 'adding' | 'added' | 'error'>('idle');
  const verifyWithPasskey = async (plate: string) => {
    setPasskeyError(null);
    setMagicVerifying(true);
    try {
      const r = await authPasskey('customer', plate);
      if (r.email) setCustomerEmail(r.email);
      if (r.ownerId) setCustomerOwnerId(r.ownerId);
      if (Array.isArray(r.vehicles) && r.vehicles.length) {
        setGarageVehicles(r.vehicles.map((v: any) => ({ id: v.rego, rego: v.rego, make: v.make, model: v.model, year: v.year, variant: v.variant ?? undefined, mileage: v.mileage ?? 0, thumbnail: v.thumbnail ?? undefined })));
      }
      setRego((r.rego || plate));
      persistCustomerSession({ ownerId: r.ownerId ?? null, email: r.email ?? '', rego: r.rego || plate, vehicles: r.vehicles ?? [], token: r.customerToken ?? null, pkGrant: r.pkGrant ?? null });
      setShowOTPModal(false); setOtpCode(''); setOtpVerificationError('');
      setView('dashboard');
      await loadVehicleByRego(r.rego || plate);
    } catch (e: any) {
      setPasskeyError(e?.message || 'Passkey sign-in failed — use the emailed code instead.');
    } finally {
      setMagicVerifying(false);
    }
  };

  // First booking → offer to create a passkey for faster future logins
  const [pkPrompted, setPkPrompted] = useState(false);
  useEffect(() => {
    if (step !== 7) return;
    const plate = (rego || vehicle?.rego || '').toUpperCase();
    if (!plate) return;
    // Paying for a booking doesn't prove whose car it is, so this only extends a session that's
    // already verified; anyone else verifies before opening My Garage.
    if (!garageUnlocked) {
      persistCustomerSession({ ownerId: customerOwnerId, email: customerEmail, rego: plate, vehicles: garageVehicles.length ? garageVehicles : vehicle ? [vehicle] : [] });
    }
    if (pkPrompted || !passkeysSupported()) return;
    setPkPrompted(true);
    const t = setTimeout(async () => {
      try {
        if (!customerEmail || !customerCanAddPasskey()) return;   // needs a verified email first
        if (await hasPasskey('customer', customerEmail)) return; // already has one
        setOfferPasskey('ask');
      } catch { /* cancelled — magic link still works */ }
    }, 1200);
    return () => clearTimeout(t);
  }, [step, pkPrompted, rego, vehicle]);

  // Review flow (opened from the review link in the completion email)
  const [reviewCtx, setReviewCtx] = useState<{ bookingId: string; mechanicId: string; reviewToken?: string } | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewDone, setReviewDone] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rb = params.get('review_booking');
    const m = params.get('m');
    if (rb && m) {
      setReviewCtx({ bookingId: rb, mechanicId: m, reviewToken: params.get('rt') || undefined });
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  // Service-history grant link: ?grant_history=<token>
  const [grantHistoryMode] = useState(() => !!new URLSearchParams(window.location.search).get('grant_history'));
  const [grantState, setGrantState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  useEffect(() => {
    const token = new URLSearchParams(window.location.search).get('grant_history');
    if (!token) return;
    window.history.replaceState({}, document.title, window.location.pathname);
    setGrantState('loading');
    fetch('/api/history/grant', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token }) })
      .then(r => r.json()).then(d => setGrantState(d.success ? 'done' : 'error')).catch(() => setGrantState('error'));
  }, []);

  // Workshop requests to view this customer's service history — actionable right
  // in My Garage (approve / decline / revoke), not only via the emailed link.
  type HistoryRequest = { id: string; rego: string; vehicleLabel: string; workshop: string; granted: boolean; expiresAt: string; requestedAt: string };
  const [historyRequests, setHistoryRequests] = useState<HistoryRequest[]>([]);
  const [historyRequestBusy, setHistoryRequestBusy] = useState<string | null>(null);
  const loadHistoryRequests = React.useCallback(async () => {
    if (!customerOwnerId) { setHistoryRequests([]); return; }
    try {
      const r = await customerFetch('/api/customer/history-requests');
      const d = await r.json();
      setHistoryRequests(Array.isArray(d.requests) ? d.requests : []);
    } catch { /* keep the last known list */ }
  }, [customerOwnerId]);
  useEffect(() => {
    if (!customerOwnerId || !garageUnlocked || view !== 'dashboard') return;
    loadHistoryRequests();
    const t = setInterval(loadHistoryRequests, 30000); // a workshop may request while they're on the page
    return () => clearInterval(t);
  }, [customerOwnerId, garageUnlocked, view, loadHistoryRequests]);
  const respondToHistoryRequest = async (id: string, action: 'approve' | 'decline' | 'revoke') => {
    if (!customerOwnerId) return;
    setHistoryRequestBusy(id);
    try {
      await customerFetch('/api/customer/history-requests/respond', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action }),
      });
    } catch { /* reload below shows the true state */ }
    await loadHistoryRequests();
    setHistoryRequestBusy(null);
  };

  // Handle reschedule accept links: ?reschedule_accept=<bookingId>&proposed=<datetime>
  // Captured before the query string is stripped so the standalone page can render.
  const [rescheduleMode] = useState(() => !!new URLSearchParams(window.location.search).get('reschedule_accept'));
  const [rescheduleAcceptState, setRescheduleAcceptState] = useState<'idle' | 'loading' | 'done' | 'error'>('idle');
  const [rescheduleAcceptDate, setRescheduleAcceptDate] = useState('');
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const bookingId = params.get('reschedule_accept');
    const proposed = params.get('proposed');
    if (!bookingId || !proposed) return;
    window.history.replaceState({}, document.title, window.location.pathname);
    setRescheduleAcceptState('loading');
    customerFetch('/api/mechanic/accept-reschedule', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookingId, proposedDate: proposed, token: params.get('t') }),
    })
      .then(r => r.json())
      .then(d => {
        if (d.success) { setRescheduleAcceptDate(d.dateStr || proposed); setRescheduleAcceptState('done'); }
        else setRescheduleAcceptState('error');
      })
      .catch(() => setRescheduleAcceptState('error'));
  }, []);
  const [isBookingLoading, setIsBookingLoading] = useState(false);

  // New state to tracking the last booked job for dynamic Step 7 messaging
  const [latestBooking, setLatestBooking] = useState<Job | null>(null);

  // Promo Code and Email confirmation states
  
  const [emittedEmailHtml, setEmittedEmailHtml] = useState<string | null>(null);
  const [emittedMechanicHtml, setEmittedMechanicHtml] = useState<string | null>(null);
  const [emittedDropoffHtml, setEmittedDropoffHtml] = useState<string | null>(null);
  const [emittedServiceReminderHtml, setEmittedServiceReminderHtml] = useState<string | null>(null);
  const [emittedSmsText, setEmittedSmsText] = useState<string | null>(null);

  const [showEmailModal, setShowEmailModal] = useState(false);

  // Email Sandbox UI states
  const [selectedEmailTab, setSelectedEmailTab] = useState<'customer' | 'mechanic' | 'dropoff' | 'service' | 'sms'>('customer');
  const [testEmailAddress, setTestEmailAddress] = useState('sri.140nz@gmail.com');
  const [isSendingTest, setIsSendingTest] = useState(false);
  const [testSendStatus, setTestSendStatus] = useState<'idle' | 'success' | 'failed'>('idle');
  const [testSendStatusMsg, setTestSendStatusMsg] = useState('');

  const triggerEmailConfirmation = async (job: any) => {
    try {
      const mechanic = realMechanics.find(m => m.id === (job.mechanicId || selectedMechanic?.id)) || selectedMechanic || null;
      const serviceNames = job.serviceIds.map((id: string) => SERVICES.find(s => s.id === id)?.name || id);
      const rawDate = job.date || selectedDate || '';
      let formattedDate = rawDate;
      if (rawDate) {
        const d = new Date(rawDate);
        if (!isNaN(d.getTime())) formattedDate = d.toLocaleDateString('en-NZ', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
      }
      const custName = userProfile?.name || userName || (job.email || userProfile?.email || user?.email || '').split('@')[0] || '';

      // A booking is a quote request (not a paid booking) when every service on it
      // has no instant price — the mechanic must send a manual quote within 1
      // business hour, so the emails must NOT say "payment confirmed".
      const isQuoteRequest = Array.isArray(job.serviceIds) && job.serviceIds.length > 0
        && job.serviceIds.every((id: string) => isQuoteJob(id));

      const payload = {
        email: job.email || userProfile?.email || user?.email || customerEmail || 'customer@torqued.nz',
        customerName: custName,
        bookingId: job.id,
        date: formattedDate,
        time: selectedTime || '09:00 AM',
        readyTime: estimatedReadyTime || '04:30 PM',
        vehicle: vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model}` : '',
        plate: vehicle?.plate || vehicle?.rego || '',
        mechanicName: mechanic?.name || 'Your Workshop',
        mechanicAddress: mechanic?.address || '',
        mechanicId: mechanic?.id || job.mechanicId || '',
        paymentMethod: job.paymentMethod || 'Credit / Debit',
        services: serviceNames,
        price: job.totalPrice,
        paymentOption: paymentOption,
        depositPaid: job.depositPaid,
        isQuoteRequest,
      };

      const res = await fetch('/api/email/confirm-booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const result = await res.json();
        if (result.html) setEmittedEmailHtml(result.html);
        if (result.mechanicHtml) setEmittedMechanicHtml(result.mechanicHtml);
        if (result.dropoffHtml) setEmittedDropoffHtml(result.dropoffHtml);
        if (result.serviceReminderHtml) setEmittedServiceReminderHtml(result.serviceReminderHtml);
        if (result.smsText) setEmittedSmsText(result.smsText);
      }
    } catch (err) {
      console.error('Trigger confirmation mail error:', err);
    }
  };

  const handleSendTestSingle = async () => {
    if (!testEmailAddress) {
      setTestSendStatus('failed');
      setTestSendStatusMsg('Recipient email is required.');
      return;
    }
    
    setIsSendingTest(true);
    setTestSendStatus('idle');
    setTestSendStatusMsg('');
    
    try {
      const servicesArray = latestBooking 
        ? latestBooking.serviceIds.map(id => SERVICES.find(s => s.id === id)?.name || id)
        : selectedServices.map(id => SERVICES.find(s => s.id === id)?.name || id);

      const payload = {
        recipient: testEmailAddress,
        templateType: selectedEmailTab,
        bookingData: {
          customerName: userProfile?.name || userName || '',
          bookingId: latestBooking?.id || '',
          date: latestBooking?.date || selectedDate,
          time: selectedTime || '09:00 AM',
          readyTime: estimatedReadyTime || '04:30 PM',
          vehicle: vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model}` : '',
          plate: vehicle?.rego || '',
          mechanicName: selectedMechanic?.name || 'your selected mechanic',
          mechanicAddress: selectedMechanic?.address || 'your mechanics address',
          paymentMethod: latestBooking?.paymentMethod || paymentMethod || 'Credit / Debit',
          services: servicesArray.length > 0 ? servicesArray : ['Full Dual-Clutch Transmission (DCT) Service & Calibration'],
          price: latestBooking?.totalPrice || 349.00,
          paymentOption: paymentOption,
          depositPaid: latestBooking?.depositPaid || 0,
  
  
        }
      };

      const res = await fetch('/api/email/send-test-single', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        const result = await res.json();
        if (result.sentRealEmail) {
          setTestSendStatus('success');
          setTestSendStatusMsg(`Successfully dispatched LIVE SMTP email directly to ${testEmailAddress}! Check your inbox!`);
        } else if (result.smtpError) {
          setTestSendStatus('failed');
          setTestSendStatusMsg(`SMTP CONFIG ERROR: Direct dispatch failed. The mail server responded: "${result.smtpError}". Please verify host port, TLS protocol, and authentication logins.`);
        } else {
          setTestSendStatus('success');
          setTestSendStatusMsg(`SIMULATED: Fallback log printed in terminal! SMTP credentials not configured yet, but template generated successfully!`);
        }
      } else {
        const errJson = await res.json();
        setTestSendStatus('failed');
        setTestSendStatusMsg(errJson.error || 'Failed to dispatch test email.');
      }
    } catch (e) {
      console.error(e);
      setTestSendStatus('failed');
      setTestSendStatusMsg(e instanceof Error ? e.message : 'Failed to connect to backend server endpoint.');
    } finally {
      setIsSendingTest(false);
    }
  };

  // Automatically fetch rendered email templates when the email sandbox modal is loaded
  useEffect(() => {
    if (showEmailModal && latestBooking) {
      triggerEmailConfirmation(latestBooking);
    }
  }, [showEmailModal, latestBooking]);

  // Custom Embedded Stripe states

  const filteredProviders: string[] = [];

  // Suggest jobs based on mileage and vehicle type
  useEffect(() => {
    const km = parseInt(mileage);
    if (!km) return;

    const suggestions: string[] = [];
    const isEV = vehicle?.make === 'Tesla';

    if (km > 90000 && km < 120000 && !isEV) {
      suggestions.push('timing'); // Cambelt due
      suggestions.push('transmission'); // DCT service
    }

    if (km > 200000 && vehicle?.make === 'Toyota') {
      suggestions.push('full'); // Major service
      suggestions.push('battery'); // Old car battery
    }
    
    if (isEV) {
      if (km > 100000) {
        suggestions.push('cabin_filter');
        suggestions.push('brake_fluid');
      }
    } else {
      if (km % 10000 < 1000) {
        suggestions.push('oil');
      }
    }

    setSuggestedJobs(suggestions);
  }, [mileage, vehicle]);

  // Listen for Stripe sessions and handle verification login defaults
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('session_id');
    const bookingId = params.get('booking_id');
    if (sessionId && bookingId) {
      const initPaymentVerification = async () => {
        // A mechanic-built quote paid via payQuote() — restore the quote confirmation
        // screen (same UI the customer saw before checkout) instead of silently
        // refreshing bookings in the background with no visible confirmation.
        const savedQuotePayment = localStorage.getItem('pending_quote_payment');
        let quoteDraft: any = null;
        try { quoteDraft = savedQuotePayment ? JSON.parse(savedQuotePayment) : null; } catch { quoteDraft = null; }
        if (quoteDraft && quoteDraft.id === bookingId) {
          try { await fetch(`/api/stripe/verify-session?session_id=${sessionId}`); } catch {}
          localStorage.removeItem('pending_quote_payment');
          window.history.replaceState({}, document.title, window.location.pathname);
          let fresh: any = null;
          try { fresh = await fetch(`/api/quote/${encodeURIComponent(bookingId)}`).then(r => r.ok ? r.json() : null); } catch {}
          setQuoteReview(fresh?.id ? { ...fresh, justPaid: true } : { ...quoteDraft, paymentStatus: 'confirmed' });
          setQuoteOnlyMode(true);
          await loadCustomerBookings();
          return;
        }

        const savedPending = localStorage.getItem('pending_booking');
        let pendingDraft: any = null;
        try { pendingDraft = savedPending ? JSON.parse(savedPending) : null; } catch { pendingDraft = null; }
        // Only treat this as a standard-flow confirmation if the saved draft is for THIS
        // booking. Otherwise it's a repair/quote payment (or a stale draft) — never show
        // another job's summary. This was causing the wrong "Diagnostic + Spark Plugs"
        // confirmation + emails for unrelated payments.
        if (!pendingDraft || pendingDraft.id !== bookingId) {
          try { await fetch(`/api/stripe/verify-session?session_id=${sessionId}`); } catch {}
          localStorage.removeItem('pending_booking'); // clear any stale draft
          window.history.replaceState({}, document.title, window.location.pathname);
          await loadCustomerBookings();
          setJobsView('active');
          return;
        }
        if (savedPending) {
          try {
            const booking = JSON.parse(savedPending);
            
            // Retrieve customer details from Stripe checkout session
            let customerEmailStr = '';
            let customerNameStr = '';
            let customerPhoneStr = '';
            try {
              const res = await fetch(`/api/stripe/verify-session?session_id=${sessionId}`);
              if (res.ok) {
                const data = await res.json();
                if (data.status === 'succeeded') {
                  if (data.email) customerEmailStr = data.email;
                  if (data.name) customerNameStr = data.name;
                  if (data.phone) customerPhoneStr = data.phone;
                }
              }
            } catch (err) {
              console.error('Verify session api call failed:', err);
            }

            booking.paymentStatus = 'confirmed';
            booking.status = 'booked';
            if (customerEmailStr) booking.email = customerEmailStr;
            if (customerNameStr) booking.customerName = customerNameStr;
            if (customerPhoneStr) booking.phone = customerPhoneStr;
            
            // Update profiling with collected details
            if (updateProfile) {
              updateProfile({ 
                email: customerEmailStr || undefined,
                name: customerNameStr || undefined,
                phone: customerPhoneStr || undefined
              });
            }
            
            setActiveJobs(prev => [...prev, booking]);
            setLatestBooking(booking);
            localStorage.removeItem('pending_booking'); // consumed — never reuse for another payment
            setStep(7); // Jump straight to confirmed step!
            setView('quote');
            
            // Trigger confirmation email
            await triggerEmailConfirmation(booking);
            
            // Clear URL query parameters for a clean experience
            window.history.replaceState({}, document.title, window.location.pathname);
          } catch (err) {
            console.error('Stripe response processing failure:', err);
          }
        }
      };
      
      initPaymentVerification();
    }
  }, []);

  // Update details when auth profiles stream
  useEffect(() => {
    if (userProfile) {
      setUserName(userProfile.name);
      if (userProfile.homeLocation) {
        setLocation(userProfile.homeLocation);
      }
    }
  }, [userProfile]);

  // For OTP-verified customers (no Supabase auth session), load profile name/location from server
  useEffect(() => {
    if (userProfile || !customerOwnerId) return;
    customerFetch('/api/customer/profile')
      .then(r => r.json())
      .then(d => {
        if (d.ownerId) setUserName(d.name || null);
        if (d.homeLocation) setLocation(d.homeLocation);
        // The account is the truth for the email too (it may have been changed on another device).
        if (d.email && d.email !== customerEmail) {
          setCustomerEmail(d.email);
          const s = readCustomerSession();
          if (s?.ownerId === customerOwnerId) writeCustomerSession({ ...s, email: d.email, pkGrant: null });
        }
      })
      .catch(() => {});
  }, [customerOwnerId, userProfile]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load persisted bookings from Supabase when user is available
  useEffect(() => {
    if (!user) return;
    supabase
      .from('bookings')
      .select('*')
      .eq('customer_id', user.id)
      .order('created_at', { ascending: false })
      .then(({ data, error }) => {
        if (error) { console.error('Failed to load bookings:', error.message); return; }
        if (!data || data.length === 0) return;
        const loaded: Job[] = data.map((row: any) => ({
          id: row.id,
          vehicleId: row.vehicle_rego || '',
          serviceIds: row.service_ids || [],
          mechanicId: row.mechanic_id,
          status: row.status,
          paymentStatus: row.payment_status,
          paymentMethod: row.payment_method || '',
          date: row.date || '',
          totalPrice: parseFloat(row.total_price) || 0,
          depositPaid: row.deposit_paid != null ? parseFloat(row.deposit_paid) : undefined,
          customerName: row.customer_name || undefined,
          email: row.email || undefined,
          phone: row.phone || undefined,
        }));
        // Merge: DB is source of truth; keep any in-memory bookings not yet written to DB
        setActiveJobs(prev => {
          const dbIds = new Set(loaded.map(j => j.id));
          const localOnly = prev.filter(j => !dbIds.has(j.id));
          return [...loaded, ...localOnly];
        });
      });
  }, [user]);

  // OTP resend cooldown ticker
  useEffect(() => {
    if (otpResendCooldown <= 0) return;
    const t = setInterval(() => setOtpResendCooldown(c => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [otpResendCooldown]);

  // Dynamic display name for a service — timing name depends on vehicle's drive type.
  const serviceDisplayName = (id: string, fallback: string) => {
    if (id === 'timing') {
      if (vehicleTimingDrive === 'belt') return 'Cambelt';
      if (vehicleTimingDrive === 'chain') return 'Timing Chain';
      if (vehicleTimingDrive === 'na') return 'Timing Service';
      return fallback;
    }
    if (id === 'water_pump') return 'Water Pump & Thermostat Housing';
    if (id === 'thermostat_housing') return 'Thermostat Housing (with Water Pump)';
    return fallback;
  };

  // A full chain replacement can't stay selected for a car that isn't chain-driven.
  useEffect(() => {
    if (vehicleTimingDrive === 'belt') setSelectedServices(prev => prev.includes('timing_chain_full') ? prev.filter(x => x !== 'timing_chain_full') : prev);
  }, [vehicleTimingDrive]);

  // Price for a service on the ACTIVE vehicle: use the vehicle's real DB pricing
  // (vehicle_specs.service_prices) when available, else fall back to the generic base.
  const priceFor = (id: string) => {
    const v = vehiclePrices[id];
    if (typeof v === 'number' && v > 0) return v;
    return SERVICES.find(s => s.id === id)?.basePrice || 0;
  };

  // Per-service parts/labour/fee breakdown for a fleet-prices entry, mirroring
  // the live Job Breakdown card exactly. Captured into the booking's
  // quote_items at booking time (fleetPricesRaw isn't available later when a
  // stored job is reopened), so the quote/invoice PDF can render the same
  // itemised lines instead of one flat total per service.
  const buildServiceBreakdown = (id: string, fp: any): { label: string; amount: number }[] => {
    if (!fp) return [];
    const lines: { label: string; amount: number }[] = [];
    const isConsumableService = id === 'oil' || id === 'full' || id === 'transmission';
    if (isConsumableService && fp.filterCostHigh !== undefined) {
      lines.push({ label: `${id === 'transmission' ? 'Transmission fluid' : 'Engine oil'}${fp.fluidCapacityL ? ` (${fp.fluidCapacityL}L)` : ''}`, amount: fp.fluidCostHigh });
      if (fp.gearOilCostHigh > 0) {
        lines.push({ label: `${fp.gearOilType || 'Final drive gear oil'}${fp.gearOilCapacityL ? ` (${fp.gearOilCapacityL}L)` : ''}`, amount: fp.gearOilCostHigh });
      }
      lines.push({ label: fp.filterName || 'Filter', amount: fp.filterCostHigh });
      if (fp.labourLow > 0) lines.push({ label: `Labour${fp.labourHours ? ` (${fp.labourHours} hrs)` : ''}`, amount: fp.labourLow });
      if (fp.feeAmount > 0) lines.push({ label: fp.feeType === 'shop' ? 'Shop fee' : 'Freight', amount: fp.feeAmount });
      return lines;
    }
    const isFluid = id === 'transmission' || id === 'brake_fluid' || id === 'coolant_flush';
    if (isFluid && fp.fluidType) {
      lines.push({ label: `Fluid (${fp.fluidType}${fp.fluidCapacityL ? ` · ${fp.fluidCapacityL}L` : ''})`, amount: fp.fluidCostHigh ?? fp.partsHigh });
    } else if (fp.partsLow > 0) {
      lines.push({ label: 'Parts', amount: fp.partsHigh });
    }
    if (fp.labourLow > 0) lines.push({ label: `Labour${fp.labourHours ? ` (${fp.labourHours} hrs)` : ''}`, amount: fp.labourLow });
    if (fp.shopFee > 0) lines.push({ label: 'Shop fee', amount: fp.shopFee });
    else if (fp.feeAmount > 0) lines.push({ label: fp.feeType === 'shop' ? 'Shop fee' : 'Freight', amount: fp.feeAmount });
    if ((id === 'brake_fluid' || id === 'coolant_flush') && fp.sundries > 0) lines.push({ label: 'Sundries', amount: fp.sundries });
    return lines;
  };

  // A diagnostic booking needs something to go on: words, a warning light or a fault code.
  const diagHasConcern = !!diagnosticComment.trim() || diagLights.length > 0 || parseFaultCodes(diagCodes).length > 0;
  // Have the real per-vehicle prices arrived from /api/fleet-prices yet?
  const fleetPricesLoaded = Object.keys(fleetPricesRaw).length > 0;
  // A service that is offered but has no real instant price. We never invent a
  // number — these route to a precise quote the workshop returns within 1
  // business hour. (e.g. timing chain, water pump, unknown-fluid transmission.)
  const isQuoteJob = (id: string) =>
    fleetPricesLoaded && !fleetPricesRaw[id] && !(SERVICES.find(s => s.id === id)?.basePrice);
  // Services currently selected that will be sent as a precise-quote request.
  const selectedQuoteJobs = selectedServices.filter(id => id !== 'thermostat_housing' && isQuoteJob(id));

  // Calculate total price based on selected services (per-vehicle pricing).
  // The workshop's shop fee is already baked into each priced service's own
  // high/low (server-side, per service — see /api/fleet-prices), so summing
  // priceFor(id) across selected services is the full total; adding fleetShopFee
  // again here would double-charge it.
  const totalPrice = useMemo(() => {
    let t = selectedServices.reduce((sum, id) => sum + priceFor(id), 0);
    if (addWaterPump && waterPump && (selectedServices.includes('timing') || selectedServices.includes('timing_chain_full'))) {
      t += waterPump.high;
    }
    return t;
  }, [selectedServices, vehiclePrices, addWaterPump, waterPump]);

  // Abandoned-booking draft: once we know who the customer is (name + email),
  // what they want (jobs) and with whom (mechanic), save a draft server-side
  // so a recovery email can nudge them if they never finish. Debounced;
  // re-saving on any change resets the server's reminder clock. Drafts are
  // invisible to mechanics — only a completed (paid) booking notifies the
  // workshop. Requiring a name (not just email) means the recovery email can
  // always greet the customer by name — never a generic fallback.
  const draftSavedKeyRef = useRef<string>('');
  useEffect(() => {
    const email = (customerEmail || '').trim();
    const name = (userName || '').trim();
    if (!rego || !email.includes('@') || !name || selectedServices.length === 0 || !selectedMechanic?.id) return;
    const key = [rego, email, name, selectedMechanic.id, [...selectedServices].sort().join(','), totalPrice].join('|');
    if (key === draftSavedKeyRef.current) return;
    const t = setTimeout(() => {
      draftSavedKeyRef.current = key;
      fetch('/api/booking/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rego: rego.toUpperCase().trim(),
          email,
          name,
          mechanicId: selectedMechanic.id,
          mechanicName: selectedMechanic.name,
          serviceIds: selectedServices,
          serviceLabels: selectedServices.map(id => SERVICES.find(s => s.id === id)?.name || id),
          estimatedTotal: totalPrice,
        }),
      }).catch(() => {});
    }, 2500);
    return () => clearTimeout(t);
  }, [rego, customerEmail, userName, selectedMechanic, selectedServices, totalPrice]);

  const handleConfirmOTP = async () => {
    if (otpCode.trim().length !== 6) {
      setOtpVerificationError('Verification code must be exactly 6 digits.');
      return;
    }
    const formattedRego = rego.toUpperCase().trim();

    // Verify OTP server-side before unlocking vehicle data
    try {
      const verifyRes = await fetch('/api/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rego: formattedRego, code: otpCode.trim() }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyData.success) {
        setOtpVerificationError(verifyData.error || 'Invalid or expired code. Please try again.');
        return;
      }
      const verifiedEmail = verifyData.email || customerEmail || '';
      const verifiedOwnerId = verifyData.ownerId || null;
      let verifiedVehicles = garageVehicles;
      if (verifyData.email) setCustomerEmail(verifyData.email);
      if (verifyData.ownerId) setCustomerOwnerId(verifyData.ownerId);
      if (verifyData.name) setUserName(verifyData.name);
      if (Array.isArray(verifyData.vehicles) && verifyData.vehicles.length) {
        verifiedVehicles = verifyData.vehicles.map((r: any) => ({
          id: r.rego, rego: r.rego, make: r.make, model: r.model,
          year: r.year, variant: r.variant ?? undefined, mileage: r.mileage ?? 0,
          thumbnail: r.thumbnail ?? undefined,
        }));
        setGarageVehicles(verifiedVehicles);
      }
      // Unlock the garage: this sets customerVerifiedAt (→ garageUnlocked) and a 48h
      // session. Without it the gate just re-renders and the user "goes back a step".
      persistCustomerSession({ ownerId: verifiedOwnerId, email: verifiedEmail, rego: formattedRego, vehicles: verifiedVehicles, token: verifyData.customerToken || null, pkGrant: verifyData.pkGrant || null });
      if (passkeysSupported() && verifiedEmail && verifyData.pkGrant && !(await hasPasskey('customer', verifiedEmail))) setOfferPasskey('ask');
    } catch {
      setOtpVerificationError('Verification failed. Please try again.');
      return;
    }

    // No setView here: the garage gate lives under view==='dashboard' (so the user is
    // already there), while the booking flow uses view==='quote' and must stay put.
    // persistCustomerSession above flips garageUnlocked, which re-renders the garage.
    setShowOTPModal(false);
    setOtpCode('');
    setOtpVerificationError('');
    await loadVehicleByRego(formattedRego);
  };

  // Parses DD/MM/YYYY, ISO, and other common date formats → ms timestamp (0 if unparseable)
  const parseServiceDate = (dateStr: string): number => {
    if (!dateStr) return 0;
    // DD/MM/YYYY
    const ddmm = dateStr.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (ddmm) return new Date(`${ddmm[3]}-${ddmm[2].padStart(2,'0')}-${ddmm[1].padStart(2,'0')}`).getTime() || 0;
    return new Date(dateStr).getTime() || 0;
  };

  // Switching cars: answers still on their way for the previous car are ignored.
  const carLoadRef = useRef(0);
  const loadVehicleByRego = async (rego: string) => {
    const load = ++carLoadRef.current;
    const current = () => carLoadRef.current === load;
    setManualHistory([]);
    // Nothing about the last car's engine carries over to this one.
    setFleetPricesRaw({});
    setFleetVehicleId(null);
    setVehicleTimingDrive(null);
    setWaterPumpRecommended(false);
    setWaterPump(null);
    setWaterPumpInDB(false);
    setTimingIntervalKm(null);
    setAddWaterPump(false);
    try {
      const res = await customerFetch(`/api/vehicles/${rego}`);
      if (!res.ok) throw new Error('Vehicle not found');
      const data = await res.json();
      if (!current()) return;
      const v: Vehicle = {
        id: data.rego,
        rego: data.rego,
        make: data.make,
        model: data.model,
        year: data.year,
        variant: data.variant ?? undefined,
        mileage: data.mileage ?? 0,
        thumbnail: data.thumbnail ?? undefined,
      };
      setVehicle(v);
      setMileage((data.mileage ?? 0).toString());
      setVehicleModelSpec(null);
      setVehicleModelOptions([]);
      setShowSubmodelPicker(false);
      // Look up engine/gearbox spec from vehicle_models DB
      if (data.make && data.model && data.year) {
        fetch(`/api/vehicles/lookup?make=${encodeURIComponent(data.make)}&model=${encodeURIComponent(data.model)}&year=${encodeURIComponent(data.year)}`)
          .then(r => r.ok ? r.json() : null)
          .then((d: any) => {
            if (!current()) return;
            const results = d?.results ?? [];
            // Always keep the full candidate list, even when exactly one matched and
            // got auto-selected — otherwise clicking "change" later has nothing to
            // show (vehicleModelOptions stayed empty), and a single coarse match
            // (e.g. only a performance "R" trim on file for that year) gets silently
            // locked in with no way to correct it to the actual variant.
            setVehicleModelOptions(results);
            if (results.length === 1) {
              setVehicleModelSpec(results[0]);
            } else if (results.length > 1) {
              setShowSubmodelPicker(true);
            }
          }).catch(() => {});
      }

      if (userProfile?.name) setUserName(userProfile.name);
      // Per-vehicle service pricing and oil specs from the DB
      const specs = Array.isArray(data.vehicle_specs) ? data.vehicle_specs[0] : data.vehicle_specs;
      // Start with any legacy vehicle_specs.service_prices, then overlay fleet DB midpoints
      const legacyPrices: Record<string, number> = specs?.service_prices || {};
      setVehiclePrices(legacyPrices);
      setVehicleOilCapacity(specs?.oil_capacity_litres ?? null);
      setVehicleOilType(specs?.oil_type ?? null);
      // Fetch fleet prices in background and overlay onto vehiclePrices so the
      // Step 2 tally and Step 4 mechanic list reflect real parts_data midpoints.
      // No variant here: the one in memory belongs to the car that was open before this one.
      fetch(`/api/fleet-prices?rego=${encodeURIComponent(rego)}`)
        .then(r => r.json())
        .then((fp: any) => {
          if (!current()) return;
          if (fp?.vehicleId) setFleetVehicleId(fp.vehicleId);
          setVehicleTimingDrive((fp?.timingDrive ?? null) as 'belt' | 'chain' | 'na' | null);
          setWaterPumpRecommended(!!fp?.waterPumpRecommended);
          setWaterPump(fp?.waterPump ?? null);
          setTimingIntervalKm(fp?.timingIntervalKm ?? null);
          setAddWaterPump(false);
          if (fp?.shopFee) setFleetShopFee(fp.shopFee);
          if (fp?.prices && Object.keys(fp.prices).length > 0) {
            const fleetHighs: Record<string, number> = {};
            for (const [svcId, p] of Object.entries(fp.prices as Record<string, any>)) {
              fleetHighs[svcId] = p.high;
            }
            setVehiclePrices({ ...withoutTimingPrices(legacyPrices), ...fleetHighs });
            setFleetPricesRaw(fp.prices);
            if (fp?.waterPumpInDB !== undefined) setWaterPumpInDB(!!fp.waterPumpInDB);
            if (fp?.differentialInDB !== undefined) setDifferentialInDB(!!fp.differentialInDB);
            if (fp?.differentialApplicable !== undefined) setDifferentialApplicable(!!fp.differentialApplicable);
          }
        })
        .catch(() => {/* fleet prices are best-effort */});
      // Load any saved/imported service history for this vehicle
      if (Array.isArray(data.history) && data.history.length) {
        setManualHistory(data.history.map((h: any) => ({
          id: h.id || undefined,
          date: h.service_date || '', service: h.work_done || '', provider: h.provider || '',
          mileage: h.mileage != null ? String(h.mileage) : '', price: h.price || '', notes: h.notes || '',
          source_type: h.source_type || 'customer_manual',
          ai_summary: h.ai_summary || null,
        })));
      }
      // Ensure this car is in the garage list + auto-save to account if logged in
      setGarageVehicles(prev => prev.some(g => g.rego === v.rego) ? prev : [...prev, v]);
      if (customerOwnerIdRef.current) {
        saveCarToAccount(customerOwnerIdRef.current, v);
      } else if (user) {
        try { await registerVehicle(v); } catch {}
      }
    } catch {
      // Fallback if API unavailable
      setVehicle({ id: rego, rego, make: 'Unknown', model: 'Vehicle', year: 2020, mileage: 0 });
      setMileage('0');
    }
  };

  // ── Fleet quote lookup (vehicle_models + parts_data) ──────────────────────

  // Maps SERVICES ids to part_categories slugs in migration 018.
  const SERVICE_TO_CATEGORY_SLUG: Record<string, string> = {
    oil: 'oil_filter',
    timing: 'cambelt',
    timing_chain_full: 'timing_chain_replacement',
    brakes_front_pads: 'front_brake_pads',
    brakes_front_rotors: 'front_rotors',
    brakes_rear_pads: 'rear_brake_pads',
    brakes_rear_rotors: 'rear_rotors',
    battery: 'battery_12v',
    spark_plugs: 'ignition_coils',
    cabin_filter: 'cabin_air_filter',
    transmission: 'transmission_filter',
  };

  const lookupFleetQuote = async () => {
    setFleetQuoteState('loading');
    setFleetQuoteRange(null);
    setQuoteFallbackCategoryId(null);
    try {
      const make = vehicle?.make ?? '';
      const model = vehicle?.model ?? '';
      if (!make || !model) { setFleetQuoteState(null); return; }
      setCarjamVehicle({
        make, model, year: vehicle?.year ?? 0,
        variant: vehicle?.variant ?? '', rawMake: make,
        vin: null, engineCc: null, transmissionType: null, fuelType: null,
        stolenFlag: false, latestOdometer: null, power: null,
      });

      // Sum all selected services' pre-computed low/high from fleet-prices.
      // Thermostat housing is bundled inside water_pump so exclude it when both are selected.
      const pricedServices = selectedServices
        .filter(id => !(id === 'thermostat_housing' && selectedServices.includes('water_pump')))
        .filter(id => fleetPricesRaw[id]);
      if (pricedServices.length > 0) {
        // Each service's own low/high already includes the shop fee where applicable.
        const totalLow  = pricedServices.reduce((s, id) => s + (fleetPricesRaw[id].low  || 0), 0);
        const totalHigh = pricedServices.reduce((s, id) => s + (fleetPricesRaw[id].high || 0), 0);
        setFleetQuoteRange({ low: totalLow, high: totalHigh });
        setFleetQuoteState('instant');
        return;
      }

      // Fallback: no pre-computed price — use segment average
      const matchedId = fleetVehicleId;
      const firstSlug = selectedServices.map(id => SERVICE_TO_CATEGORY_SLUG[id]).find(Boolean);
      const vmData = matchedId
        ? ((await supabase.from('vehicle_models').select('body_type, fuel').eq('id', matchedId).single()).data as { body_type?: string; fuel?: string } | null)
        : null;
      if (firstSlug) {
        const { data: cat } = await supabase.from('part_categories').select('id').eq('slug', firstSlug).single();
        if (cat) setQuoteFallbackCategoryId((cat as any).id);
        await _resolveSegmentFallback(matchedId, vmData, { make, model, year: vehicle?.year ?? 0, bodyType: '', fuel: '' }, cat ? (cat as any).id : null, firstSlug);
      } else {
        await _resolveSegmentFallback(matchedId, vmData, { make, model, year: vehicle?.year ?? 0, bodyType: '', fuel: '' }, null);
      }
    } catch {
      setFleetQuoteState(null);
    }
  };

  const SERVICE_INDICATIVE_RANGES: Record<string, [number, number]> = {
    ignition_coils: [220, 480], spark_plugs: [200, 420],
    cabin_air_filter: [80, 180], battery_12v: [220, 450],
    front_brake_pads: [250, 500], rear_brake_pads: [220, 450],
    front_rotors: [300, 600], rear_rotors: [280, 550],
    transmission_filter: [350, 900], cambelt: [500, 1400],
    oil_filter: [90, 200], wheel_bearings: [280, 550],
  };

  const _resolveSegmentFallback = async (
    matchedVehicleId: string | null,
    vmData: { body_type?: string; fuel?: string } | null,
    carjam: { make: string; model: string; year: number; bodyType: string; fuel: string },
    catId: number | null,
    slug?: string,
  ) => {
    let rangeLow = 150;
    let rangeHigh = 2500;
    try {
      if (catId !== null) {
        const bodyType = vmData?.body_type ?? carjam.bodyType;
        const fuel = vmData?.fuel ?? carjam.fuel;
        const { data: segVehicles } = await supabase
          .from('vehicle_models').select('id').eq('body_type', bodyType).eq('fuel', fuel);
        const ids = (segVehicles ?? []).map((v: any) => v.id);
        if (ids.length > 0) {
          const { data: prices } = await supabase
            .from('parts_data').select('part_cost_low, part_cost_high')
            .in('vehicle_id', ids).eq('category_id', catId);
          if (prices && prices.length > 0) {
            const avgL = prices.reduce((s: number, r: any) => s + Number(r.part_cost_low), 0) / prices.length;
            const avgH = prices.reduce((s: number, r: any) => s + Number(r.part_cost_high), 0) / prices.length;
            rangeLow = Math.round(avgL / 50) * 50 || 150;
            rangeHigh = Math.round(avgH / 50) * 50 || 2500;
          }
        }
      }
    } catch {}
    // If DB found nothing, use service-specific indicative range instead of 150/2500
    if (rangeLow === 150 && rangeHigh === 2500 && slug && SERVICE_INDICATIVE_RANGES[slug]) {
      [rangeLow, rangeHigh] = SERVICE_INDICATIVE_RANGES[slug];
    }
    setFleetQuoteRange({ low: rangeLow, high: rangeHigh });
    setFleetQuoteState('fallback');

    // Insert quote_requests row + call edge function stub
    try {
      const { data: row } = await supabase
        .from('quote_requests')
        .insert({
          vehicle_id: matchedVehicleId,
          carjam_plate: rego.toUpperCase(),
          carjam_make: carjam.make,
          carjam_model: carjam.model,
          carjam_year: carjam.year,
          category_id: catId,
          customer_email: customerEmail || 'unknown@pending.nz',
          customer_name: userName || returningCustomerName || null,
          range_low: rangeLow,
          range_high: rangeHigh,
        })
        .select('id')
        .single();
      if (row?.id) {
        supabase.functions.invoke('handle_manual_quote_request', {
          body: { quoteRequestId: row.id, plate: rego, make: carjam.make, model: carjam.model, rangeLow, rangeHigh },
        }).catch(() => {});
      }
    } catch {}
  };

  // Switch the active vehicle in the garage (loads its specs/pricing + history)
  const selectGarageVehicle = async (rego: string) => {
    await loadVehicleByRego(rego);
    // stays in garage view — service history loads below the vehicle cards
  };

  // ── Active-job cancellation + reschedule (uses the shared backend policy/refund engine) ──
  const [jobDetail, setJobDetail] = useState<Record<string, any>>({});   // bookingId → detail
  const [jobBusy, setJobBusy] = useState<string | null>(null);
  // Repair-quote acceptance: pick a real drop-off date from the workshop's schedule, then pay.
  const [repairAccept, setRepairAccept] = useState<{ job: any; amount: number } | null>(null);
  const [repairDates, setRepairDates] = useState<{ date: string; day: string; label: string }[]>([]);
  const [repairDatesLoading, setRepairDatesLoading] = useState(false);
  const [repairSelectedDate, setRepairSelectedDate] = useState('');
  const [repairDropTime, setRepairDropTime] = useState('09:00');
  const [repairBusy, setRepairBusy] = useState(false);

  // Estimated collection. Turnaround = 2× the job's labour hours (e.g. a 2-hour job
  // dropped at 9am is ready ~1pm). The mechanic can adjust the ETA later.
  const repairReadyEstimate = (job: any, dropTime: string): string => {
    const qi = (job as any)?.quoteItems || jobDetail[job?.id]?.quoteItems;
    const labour = Number(qi?.labourHours) || 1;
    const turnaround = Math.ceil(labour * 2);
    const [h] = dropTime.split(':').map(Number);
    let readyHour = h + turnaround;
    if (turnaround >= 8 || readyHour >= 17) return 'Ready next business day — collect any time';
    const ampm = readyHour >= 12 ? 'PM' : 'AM';
    if (readyHour > 12) readyHour -= 12;
    return `Estimated ready ~${readyHour}:00 ${ampm} (mechanic confirms the final ETA)`;
  };

  const openRepairAccept = async (job: any, amount: number) => {
    setRepairAccept({ job, amount });
    setRepairDates([]); setRepairSelectedDate(''); setRepairDropTime('09:00'); setRepairDatesLoading(true);
    try {
      const qi = (job as any).quoteItems;
      const leadDays = (qi?.leadTimeDays != null && qi.leadTimeDays > 0) ? qi.leadTimeDays : null;
      const params = new URLSearchParams({ mechanicId: job.mechanicId, needsParts: '1', count: '3' });
      if (leadDays !== null) params.set('leadDays', String(leadDays));
      const r = await fetch(`/api/mechanic/next-available?${params}`);
      const d = await r.json();
      const dates = Array.isArray(d.dates) ? d.dates : [];
      setRepairDates(dates);
      if (dates[0]?.date) setRepairSelectedDate(dates[0].date);
    } catch { setRepairDates([]); }
    finally { setRepairDatesLoading(false); }
  };

  const confirmRepairAccept = async () => {
    if (!repairAccept) return;
    const { job, amount } = repairAccept;
    if (!amount) return;
    setRepairBusy(true);
    try {
      // Persist the chosen drop-off date (default 9am) before sending them to checkout.
      if (repairSelectedDate) {
        await customerFetch('/api/customer/reschedule', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bookingId: job.id, date: `${repairSelectedDate}T${repairDropTime}` }),
        }).catch(() => {});
      }
      const res = await customerFetch('/api/stripe/create-payment', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount, bookingId: job.id, customerEmail: customerEmail || user?.email, description: `Torqued repair quote ${job.id}` }),
      });
      const session = await res.json();
      if (session?.url) { window.location.href = session.url; return; }
      alert(session?.error || 'Could not open checkout. Please try again.');
    } catch { alert('Could not open checkout.'); }
    finally { setRepairBusy(false); }
  };
  // Pre-Purchase Inspection booking ($199 flat, PPI-offering workshops only)
  const [ppiOpen, setPpiOpen] = useState(false);
  const [ppiRego, setPpiRego] = useState('');
  const [ppiMechId, setPpiMechId] = useState('');
  const [ppiBusy, setPpiBusy] = useState(false);
  const ppiWorkshops = realMechanics.filter(m => (m as any).offersPpi);
  const bookPPI = async () => {
    const mech = realMechanics.find(m => m.id === ppiMechId);
    if (!ppiRego.trim() || !mech) return;
    setPpiBusy(true);
    try {
      const bookingId = (crypto as any).randomUUID ? crypto.randomUUID() : `ppi_${Date.now()}`;
      const res = await customerFetch('/api/stripe/create-payment', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: 199, bookingId, customerEmail: customerEmail || user?.email,
          description: 'Pre-Purchase Inspection',
          bookingData: {
            id: bookingId, mechanicId: mech.id, vehicleId: ppiRego.toUpperCase().trim(),
            serviceIds: ['ppi'], totalPrice: 199, paymentMethod: 'Card',
            customerName: userProfile?.name || undefined, email: customerEmail || user?.email || undefined,
            description: 'Pre-Purchase Inspection',
          },
        }),
      });
      const session = await res.json();
      if (session?.url) { window.location.href = session.url; return; }
      alert(session?.error || 'Could not open checkout. Please try again.');
    } catch { alert('Could not open checkout.'); }
    finally { setPpiBusy(false); }
  };
  const [reschedJob, setReschedJob] = useState<string | null>(null);
  const [reschedDate, setReschedDate] = useState('');
  const [reschedTime, setReschedTime] = useState('09:00');
  const RESCHED_SLOTS = ['08:00', '09:00', '10:00', '11:00', '13:00', '14:00'];

  const loadJobDetail = async (job: Job) => {
    try {
      const r = await customerFetch(`/api/booking/${job.id}/detail`);
      const d = await r.json();
      if (r.ok) setJobDetail(prev => ({ ...prev, [job.id]: d }));
      return r.ok ? d : null;
    } catch { return null; }
  };

  const cancelJob = async (job: Job) => {
    setJobBusy(job.id);
    try {
      const d = jobDetail[job.id] || await loadJobDetail(job);
      const c = d?.cancellation;
      const policyMsg = c
        ? (c.fullRefund
            ? `You're cancelling with enough notice (policy: ${c.requiredHours}h of open time, excluding weekends/public holidays).\n\nYou'll receive a FULL refund${c.paid ? ` of $${c.refundAmount.toFixed(2)}` : ''}.`
            : `This is short notice — less than ${c.requiredHours}h of open time before drop-off.\n\nPer ${d?.mechanic?.name || 'the workshop'}'s policy you'll be refunded ${c.refundPct}%${c.paid ? ` ($${c.refundAmount.toFixed(2)})` : ''}.`)
        : 'Cancel this booking?';
      if (!window.confirm(`${policyMsg}\n\nConfirm cancellation?`)) { setJobBusy(null); return; }
      const res = await customerFetch('/api/customer/request-cancellation', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: job.id }),
      });
      const out = await res.json();
      if (!res.ok) { alert(out.error || 'Could not cancel.'); setJobBusy(null); return; }
      setActiveJobs(prev => prev.filter(j => j.id !== job.id));
      alert(out.fullRefund ? `Cancelled — full refund issued${out.refundAmount ? ` ($${out.refundAmount.toFixed(2)})` : ''}.`
                           : `Cancelled — ${out.refundPct}% refund issued${out.refundAmount ? ` ($${out.refundAmount.toFixed(2)})` : ''}.`);
    } finally { setJobBusy(null); }
  };

  // Reschedule / Cancel buttons in the booking confirmation email land here:
  // /customer?manage_booking=<id>&action=reschedule|cancel. The customer verifies first
  // (passkey or emailed code), then the booking opens with the workshop's policy applied.
  const [manageLink] = useState<{ id: string; action: 'reschedule' | 'cancel' } | null>(() => {
    try {
      const sp = new URLSearchParams(window.location.search);
      const id = sp.get('manage_booking');
      return id ? { id, action: sp.get('action') === 'cancel' ? 'cancel' : 'reschedule' } : null;
    } catch { return null; }
  });
  const manageHandled = useRef(false);
  useEffect(() => { if (manageLink) setView('dashboard'); }, []);   // show the garage (or its verify step)
  useEffect(() => {
    if (!manageLink || manageHandled.current || !garageUnlocked) return;
    const job = activeJobs.find(j => j.id === manageLink.id);
    if (!job) return;
    manageHandled.current = true;
    window.history.replaceState({}, document.title, window.location.pathname);
    (async () => {
      const r = String((job as any).vehicle_rego || job.vehicleId || '').toUpperCase();
      setJobsView('active');
      if (r && vehicle?.rego?.toUpperCase() !== r) await loadVehicleByRego(r);
      if (manageLink.action === 'cancel') cancelJob(job);
      else { setReschedJob(job.id); setReschedDate((job.date || '').slice(0, 10)); loadJobDetail(job); }
      setTimeout(() => document.getElementById(`job-${job.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 500);
    })();
  }, [manageLink, garageUnlocked, activeJobs]);

  const saveReschedule = async (job: Job) => {
    if (!reschedDate) return;
    setJobBusy(job.id);
    try {
      const iso = new Date(`${reschedDate}T${reschedTime}:00`).toISOString();
      const res = await customerFetch('/api/customer/reschedule', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: job.id, date: iso }),
      });
      const out = await res.json();
      if (!res.ok) { alert(out.error || 'Could not reschedule.'); return; }
      setActiveJobs(prev => prev.map(j => j.id === job.id ? { ...j, date: iso } : j));
      setReschedJob(null);
    } finally { setJobBusy(null); }
  };

  // Preload booking detail (itemised quote + policy) for each active job.
  useEffect(() => {
    activeJobs.forEach(j => { if (!jobDetail[j.id]) loadJobDetail(j); });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeJobs]);

  // AI-summarised headlines for service-history work (OpenAI here; the iOS app uses on-device Apple AI).
  const [histSummaries, setHistSummaries] = useState<Record<string, string>>({});

  // ── Vehicle Health Overview (AI) ────────────────────────────────────────────
  const [healthInsights, setHealthInsights] = useState<HealthInsight[]>([]);
  const [healthLoading, setHealthLoading] = useState(false);
  const [showAllInsights, setShowAllInsights] = useState(false);
  const [healthHasHistory, setHealthHasHistory] = useState(true);
  const [historyVersion, setHistoryVersion] = useState(0);

  useEffect(() => {
    if (!vehicle?.rego || !garageUnlocked) return;
    const cacheKey = `${vehicle.rego}:${historyVersion}`;
    const cached = readHealthCache(cacheKey);
    if (cached) {
      setHealthInsights(cached.insights);
      setHealthHasHistory(cached.hasHistory);
      setHealthLoading(false);
      return;
    }
    if (!garageUnlocked) return;
    setHealthInsights([]);
    setHealthLoading(true);
    customerFetch('/api/ai/health-insights', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rego: vehicle.rego,
        make: vehicle.make,
        model: vehicle.model,
        year: vehicle.year,
        mileage: vehicle.mileage,
        ownerId: customerOwnerId,
      }),
    })
      .then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d?.error); return d; })
      .then(d => {
        if (Array.isArray(d.insights)) {
          const entry = { insights: d.insights, hasHistory: d.hasHistory ?? true };
          writeHealthCache(cacheKey, entry);
          pruneHealthCache(vehicle.rego, historyVersion);
          setHealthInsights(d.insights);
          setHealthHasHistory(entry.hasHistory);
        }
      })
      .catch((err) => { console.warn('[health-insights]', err?.message); })
      .finally(() => setHealthLoading(false));
  }, [vehicle?.rego, historyVersion, garageUnlocked]); // eslint-disable-line react-hooks/exhaustive-deps

  // Vehicle photos
  const [vehiclePhotos, setVehiclePhotos] = useState<{ id: string; photo_url: string; comment: string; uploaded_by: string; created_at: string }[]>([]);
  const [photoComment, setPhotoComment] = useState('');
  const [photoUploading, setPhotoUploading] = useState(false);

  useEffect(() => {
    const rego = vehicle?.rego;
    if (!rego || !garageUnlocked) return;
    customerFetch(`/api/vehicle-photos/${rego}`).then(r => r.json()).then(d => setVehiclePhotos(d.photos || [])).catch(() => {});
  }, [vehicle?.rego, garageUnlocked]);

  const uploadPhoto = async (file: File) => {
    const rego = vehicle?.rego;
    if (!rego || !file) return;
    setPhotoUploading(true);
    try {
      const base64 = await new Promise<string>((res, rej) => {
        const reader = new FileReader(); reader.onload = () => res(reader.result as string); reader.onerror = rej; reader.readAsDataURL(file);
      });
      const r = await customerFetch('/api/vehicle-photos', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rego, imageBase64: base64, comment: photoComment, uploadedBy: 'customer' }),
      });
      const d = await r.json();
      if (d.photo) { setVehiclePhotos(p => [d.photo, ...p]); setPhotoComment(''); }
    } finally { setPhotoUploading(false); }
  };

  // Load the FULL service history (imported receipts + completed Torqued jobs) for the active vehicle —
  // same source as the iOS app and mechanic side, so the web My Garage now shows it too.
  useEffect(() => {
    const rego = vehicle?.rego;
    if (!rego) return;
    let cancelled = false;
    (async () => {
      try {
        const r = await customerFetch(`/api/history/${rego}`);
        const d = await r.json();
        if (cancelled || !r.ok) return;
        const imported = (d.imported || []).map((h: any) => ({
          id: h.id || undefined,
          date: h.service_date || '', service: h.work_done || 'Service', provider: h.provider || 'Customer record',
          mileage: h.mileage != null ? String(h.mileage) : '', price: h.price || '', notes: h.notes || '',
          source_type: h.source_type || 'customer_manual',
        }));
        const jobs = (d.jobs || []).filter((j: any) => j.status === 'completed').map((j: any) => ({
          id: j.id || undefined,
          date: j.completed_at || j.date || '',
          // Describe the work: standard services, else summarise the quote items.
          service: (j.service_ids || []).map((id: string) => SERVICES.find(s => s.id === id)?.name || id).join(', ')
            || (j.quote_items ? summariseQuote(j.quote_items, false) : 'Torqued service'),
          provider: j.mechanic_name || 'Torqued workshop',
          mileage: j.mileage_out != null ? String(j.mileage_out) : '',
          price: j.total_price != null ? String(j.total_price) : '',
          notes: '',
          source_type: 'torqued_job',
        }));
        // Newest first, by service/completed date.
        const merged = [...imported, ...jobs].sort((a, b) => {
          const ta = new Date(a.date).getTime() || 0;
          const tb = new Date(b.date).getTime() || 0;
          return tb - ta;
        });
        if (merged.length) setManualHistory(merged);
      } catch {}
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [vehicle?.rego, garageUnlocked]);

  // Summarise long work descriptions into a short 5-word headline, cached in vehicle_history.ai_summary.
  useEffect(() => {
    // Pre-populate from DB-saved summaries first (zero API calls for already-summarised entries)
    const preloaded: Record<string, string> = {};
    manualHistory.forEach(h => { if (h.ai_summary && h.service) preloaded[h.service] = h.ai_summary; });
    if (Object.keys(preloaded).length > 0) setHistSummaries(prev => ({ ...preloaded, ...prev }));

    // Only call AI for long entries without a saved summary
    manualHistory.forEach(async (h) => {
      const key = h.service;
      if (!key || key.length < 40 || h.ai_summary || histSummaries[key]) return;
      try {
        const r = await customerFetch('/api/ai/summarize', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: key, style: 'title', historyId: h.id }),
        });
        const d = await r.json();
        if (r.ok && d.summary) setHistSummaries(prev => ({ ...prev, [key]: d.summary }));
      } catch {}
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [manualHistory]);

  const fileToBase64 = (file: File): Promise<string> => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve((reader.result as string).split(',')[1] || '');
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });

  // Vercel serverless functions hard-cap the request body at ~4.5MB regardless of
  // our own express.json({limit}) config — a request over that is rejected at the
  // platform level with a non-JSON response, which surfaces client-side as a
  // generic network/parse failure ("Could not read that file"). Downscale/
  // recompress images client-side so their base64 payload comfortably fits;
  // large PDFs can't be recompressed without a PDF library, so those are
  // rejected upfront with a clear message instead of failing cryptically.
  const MAX_UPLOAD_BASE64_BYTES = 3.2 * 1024 * 1024; // leaves headroom under the ~4.5MB platform limit
  const compressImageFile = (file: File): Promise<{ base64: string; mimeType: string }> => new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      const tryEncode = (w: number, h: number, quality: number): string => {
        const canvas = document.createElement('canvas');
        canvas.width = w; canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error('canvas unsupported');
        ctx.drawImage(img, 0, 0, w, h);
        return canvas.toDataURL('image/jpeg', quality);
      };
      try {
        // Cap the longest edge first — most phone photos are far larger than needed for OCR.
        const maxEdge = 2000;
        if (width > maxEdge || height > maxEdge) {
          const scale = maxEdge / Math.max(width, height);
          width = Math.round(width * scale); height = Math.round(height * scale);
        }
        let quality = 0.85;
        let dataUrl = tryEncode(width, height, quality);
        while (dataUrl.length * 0.75 > MAX_UPLOAD_BASE64_BYTES && (quality > 0.4 || width > 800)) {
          if (quality > 0.4) quality -= 0.15;
          else { width = Math.round(width * 0.85); height = Math.round(height * 0.85); }
          dataUrl = tryEncode(width, height, quality);
        }
        resolve({ base64: dataUrl.split(',')[1] || '', mimeType: 'image/jpeg' });
      } catch (e) { reject(e); }
    };
    img.onerror = reject;
    img.src = url;
  });
  // Returns the base64 payload to upload, or throws a user-facing message if the
  // file can't be made to fit (oversized PDFs — can't recompress client-side).
  const prepareUploadPayload = async (file: File): Promise<{ base64: string; mimeType: string }> => {
    if (file.type.startsWith('image/')) return compressImageFile(file);
    const base64 = await fileToBase64(file);
    if (base64.length * 0.75 > MAX_UPLOAD_BASE64_BYTES) {
      throw new Error(`This PDF is too large to scan (${(file.size / 1024 / 1024).toFixed(1)}MB). Try a photo of the receipt instead, or a smaller PDF.`);
    }
    return { base64, mimeType: file.type };
  };

  // Simulate/Perform Rego Lookup
  const handleReceiptUpload = async (file: File | null) => {
    if (!file) return;
    setReceiptError(null);
    setIsParsingReceipt(true);
    try {
      const { base64, mimeType } = await prepareUploadPayload(file);

      const res = await fetch('/api/ai/parse-receipt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileData: base64, mimeType }),
      });
      const data = await res.json();
      if (!res.ok) { setReceiptError(data.error || 'Could not scan receipt.'); return; }

      // Pre-fill the entry form with the extracted details
      if (data.date) setEntryDate(data.date);
      if (data.service) setEntryService(data.service);
      if (data.provider) setEntryProvider(data.provider);
      if (data.mileage) setEntryMileage(String(data.mileage));
      if (data.price) setEntryPrice(data.price);
      setEntryNotes(data.notes ? `${data.notes} (scanned)` : 'Scanned from receipt');
      setShowHistoryEntry(true);
    } catch (e: any) {
      setReceiptError(e?.message || 'Could not read that file. Try a clear photo or PDF.');
    } finally {
      setIsParsingReceipt(false);
    }
  };

  // Parse MANY receipts/PDFs at once (drag-and-drop or multi-select) into editable records
  const handleMultiUpload = async (files: File[]) => {
    const list = files.filter(f => f.type.startsWith('image/') || f.type === 'application/pdf');
    if (list.length === 0) { setReceiptError('Only images or PDFs are supported.'); return; }
    setReceiptError(null);
    setBatchProgress({ done: 0, total: list.length });
    setShowBatchReview(true);
    const results: ParsedRecord[] = [];
    for (let i = 0; i < list.length; i++) {
      const file = list[i];
      try {
        const { base64, mimeType } = await prepareUploadPayload(file);
        const res = await fetch('/api/ai/parse-receipt', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ fileData: base64, mimeType }),
        });
        const d = await res.json();
        if (res.ok) {
          results.push({
            id: `${Date.now()}-${i}`, date: d.date || '', service: d.service || '', provider: d.provider || '',
            mileage: d.mileage ? String(d.mileage) : '', price: d.price || '', notes: d.notes || '', fileName: file.name,
          });
        } else {
          results.push({ id: `${Date.now()}-${i}`, date: '', service: '', provider: '', mileage: '', price: '', notes: `⚠️ Could not read (${d.error || 'parse failed'})`, fileName: file.name });
        }
      } catch (e: any) {
        results.push({ id: `${Date.now()}-${i}`, date: '', service: '', provider: '', mileage: '', price: '', notes: `⚠️ ${e?.message || 'Could not read this file'}`, fileName: file.name });
      }
      setBatchProgress({ done: i + 1, total: list.length });
      setParsedBatch([...results]);
    }
    setBatchProgress(null);
  };

  const updateBatchRecord = (id: string, field: keyof ParsedRecord, value: string) =>
    setParsedBatch(prev => prev.map(r => r.id === id ? { ...r, [field]: value } : r));
  const removeBatchRecord = (id: string) => setParsedBatch(prev => prev.filter(r => r.id !== id));

  // Persist the reviewed batch against the vehicle + customer in the Torqued DB
  const saveBatch = async () => {
    const plate = (rego || vehicle?.rego || '').toUpperCase();
    if (!plate) { setReceiptError('No vehicle selected.'); return; }
    setBatchSaving(true);
    try {
      const res = await customerFetch('/api/customer/save-history', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rego: plate,
          records: parsedBatch.map(r => ({ date: r.date, service: r.service, provider: r.provider, mileage: r.mileage ? Number(r.mileage) : null, price: r.price, notes: r.notes })),
        }),
      });
      const d = await res.json();
      if (!res.ok) { setReceiptError(d.error || 'Could not save history.'); return; }
      // Reflect saved records in the on-screen history immediately
      setManualHistory(prev => [
        ...parsedBatch.map(r => ({ date: r.date, service: r.service, provider: r.provider, mileage: r.mileage || '', price: r.price, notes: r.notes })),
        ...prev,
      ]);
      setParsedBatch([]); setShowBatchReview(false);
    } catch {
      setReceiptError('Could not save. Please try again.');
    } finally {
      setBatchSaving(false);
    }
  };

  // Sign-up, with anything we already know filled in.
  const openNewCustomerForm = () => {
    setNewCustomerName(prev => prev || userName || '');
    setNewCustomerEmail(prev => prev || customerEmail || '');
    setShowNewCustomerForm(true);
  };
  const handleRegoLookup = async () => {
    if (!rego) return;
    const formattedRego = rego.toUpperCase().trim();
    setIsSearchingRego(true);
    setPlateMatchError(null);
    setShowNewCustomerForm(false);
    setReturningCustomerName(null);

    try {
      // Signed in and it's one of their cars: go straight to it, no new code needed.
      if (garageUnlocked && customerOwnerId && garageVehicles.some(v => v.rego === formattedRego)) {
        await loadVehicleByRego(formattedRego);
        return;
      }
      const res = await fetch('/api/customer/check-plate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rego: formattedRego }),
      });

      const data = await res.json();

      if (res.status === 404 || data.notFound) {
        // Plate not in registry (Carjam also failed) — offer manual entry
        setShowManualVehicle(true);
        return;
      }

      if (data.isNew) {
        if (data.carjamData) {
          // Carjam identified the vehicle — auto-populate
          const cj = data.carjamData;
          setCarjamVehicle(cj);
          setCarjamStolenWarning(cj.stolenFlag === true);

          // Pre-fill manual fields in case user wants to edit
          setManualMake(cj.make);
          setManualModel(cj.model);
          setManualYear(String(cj.year || ''));
          setManualSubmodel(cj.variant || '');

          // Set engine/spec from DB match
          const match = data.vehicleModelMatch;
          if (match && !Array.isArray(match)) {
            setVehicleModelSpec(match);
            setVehicleModelOptions([]);
            setShowSubmodelPicker(false);
          } else if (Array.isArray(match) && match.length > 0) {
            setVehicleModelOptions(match);
            setVehicleModelSpec(null);
            setShowSubmodelPicker(true);
          }

          // If this customer is already verified, register the Carjam vehicle and load it
          if (customerOwnerId) {
            const saved = await fetch('/api/customer/manual-vehicle', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                rego: formattedRego,
                year: cj.year || null,
                make: cj.make,
                model: cj.model,
                submodel: cj.variant || null,
                ownerId: customerOwnerId,
              }),
            });
            // Signed in: never ask them to create another account.
            if (!saved.ok) { setPlateMatchError("We couldn't add this car just now. Please try again."); return; }
            await loadVehicleByRego(formattedRego);
            return;
          }
          // New customer — create vehicle record first (so register endpoint just sets owner_id)
          await fetch('/api/customer/manual-vehicle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              rego: formattedRego,
              year: cj.year || null,
              make: cj.make,
              model: cj.model,
              submodel: cj.variant || null,
              vehicleModelId: !Array.isArray(data.vehicleModelMatch) && data.vehicleModelMatch?.id ? data.vehicleModelMatch.id : null,
            }),
          });
          openNewCustomerForm();
          return;
        }

        // Plate exists in DB but no owner — standard new customer path
        if (customerOwnerId) {
          const addRes = await customerFetch('/api/customer/add-vehicle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rego: formattedRego }),
          });
          if (!addRes.ok) { setPlateMatchError("We couldn't add this car just now. Please try again."); return; }
          await loadVehicleByRego(formattedRego);
          return;
        }
        openNewCustomerForm();
      } else {
        // Returning customer — 6-digit code emailed
        setReturningCustomerName(data.customerName);
        setOtpSentEmail(data.maskedEmail || 'your registered email');
        setShowOTPModal(true);
      }
    } catch (err) {
      setPlateMatchError('Could not connect. Please try again.');
    } finally {
      setIsSearchingRego(false);
    }
  };

  // Real AI fault code translation via Gemini
  useEffect(() => {
    if (faultCode.length < 4) { setAiTranslation(''); return; }
    setAiTranslation(`Interpreting ${faultCode.toUpperCase()}...`);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch('/api/ai/fault-code', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: faultCode, make: vehicle?.make, model: vehicle?.model, year: vehicle?.year, mileage, ownerId: customerOwnerId }),
        });
        const data = await res.json();
        setAiTranslation(data.translation || '');
      } catch {
        setAiTranslation('Unable to interpret code right now.');
      }
    }, 800);
    return () => clearTimeout(timer);
  }, [faultCode, vehicle]);

  // Select a mechanic and fetch their custom packages/pricing for this vehicle,
  // then advance to scheduling. Shared by the normal mechanic-list step and the
  // direct-booking-link flow (?book=<mechanicId>), which auto-invokes this with
  // the locked mechanic instead of showing the mechanic-choice step at all.
  const chooseMechanic = (mechanic: Mechanic) => {
    setSelectedMechanic({ ...mechanic, estimatedPrice: totalPrice });
    setMechanicPackages([]);
    // Re-fetch fleet pricing scoped to this specific mechanic so the Job Breakdown
    // (labour, oil price, shop fee) reflects their real labour_rate/shop_fee instead
    // of the generic platform-average quote used on the mechanic-list step.
    if (rego) {
      fetch(`/api/fleet-prices?rego=${encodeURIComponent(rego)}&mechanic=${encodeURIComponent(mechanic.id)}${vehicleModelSpec?.id ? `&vehicleModelId=${encodeURIComponent(vehicleModelSpec.id)}` : ''}`)
        .then(r => r.json())
        .then((fp: any) => {
          if (fp?.shopFee) setFleetShopFee(fp.shopFee);
          if (fp?.waterPump) setWaterPump(fp.waterPump);
          if (fp?.prices && Object.keys(fp.prices).length > 0) {
            setFleetPricesRaw(fp.prices);
            setVehiclePrices(prev => {
              const fleetHighs: Record<string, number> = {};
              for (const [svcId, p] of Object.entries(fp.prices as Record<string, any>)) fleetHighs[svcId] = p.high;
              return { ...withoutTimingPrices(prev), ...fleetHighs };
            });
            // Each service's own .high already includes the shop fee where applicable.
            let recomputed = selectedServices.reduce((sum, id) => sum + (Number(fp.prices?.[id]?.high) || 0), 0);
            if (addWaterPump && waterPump && (selectedServices.includes('timing') || selectedServices.includes('timing_chain_full'))) {
              recomputed += Number(fp.prices?.['thermostat_housing']?.high) || waterPump.high;
            }
            if (recomputed > 0) setSelectedMechanic(prev => prev ? { ...prev, estimatedPrice: recomputed } : null);
          }
        })
        .catch(() => {/* keep the generic pricing already loaded */});
    }
    fetch(`/api/mechanic/${mechanic.id}/package-price${vehicle?.rego ? `?rego=${vehicle.rego}` : ''}`)
      .then(r => r.json())
      .then(d => {
        const pkgs: any[] = d.packages || [];
        setMechanicPackages(pkgs);
        if (!pkgs.length) return;
        const hasTransmission = selectedServices.includes('transmission');
        const standardServices = selectedServices.filter(s => s !== 'transmission');
        const standardPkgs = pkgs.filter((p: any) => p.pkg_type === 'standard');
        const transPkgs = pkgs.filter((p: any) => p.pkg_type === 'transmission');
        let pkgTotal = 0;
        if (standardServices.length && standardPkgs.length) pkgTotal += Math.min(...standardPkgs.map((p: any) => p.calculatedPrice || p.price || 0));
        else if (standardServices.length) pkgTotal += totalPrice;
        if (hasTransmission && transPkgs.length) pkgTotal += transPkgs[0].calculatedPrice || transPkgs[0].price || 0;
        else if (hasTransmission) pkgTotal += SERVICES.find(s => s.id === 'transmission')?.basePrice || 0;
        if (pkgTotal > 0) setSelectedMechanic(prev => prev ? { ...prev, estimatedPrice: pkgTotal } : null);
      })
      .catch(() => {});
    setStep(5);
  };

  // Direct-booking link: whenever the flow would normally reach the mechanic-
  // choice step, silently lock in the mechanic behind the link instead of ever
  // rendering the list of workshops. Fires regardless of which button/path led
  // into step 4, so no individual "continue" handler needs to know about this.
  useEffect(() => {
    if (step === 4 && directBookConfirmed && directBookProfile) {
      chooseMechanic(directBookProfile);
    }
  }, [step, directBookConfirmed, directBookProfile]);

  const toggleService = (id: string) => {
    setSelectedServices(prev => {
      // Water pump and thermostat housing are always a combined job
      if (id === 'water_pump' || id === 'thermostat_housing') {
        const bundle = ['water_pump', 'thermostat_housing'];
        const removing = bundle.some(b => prev.includes(b));
        return removing ? prev.filter(s => !bundle.includes(s)) : [...prev, ...bundle.filter(b => !prev.includes(b))];
      }
      return prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id];
    });
  };

  // Typical job durations (minutes) per service
  const SERVICE_DURATIONS: Record<string, number> = {
    oil: 45, wof: 60, full: 180, brakes_front_pads: 90, brakes_front_rotors: 120,
    brakes_rear_pads: 90, brakes_rear_rotors: 120, timing: 480, timing_chain_full: 600, transmission: 240,
    battery: 30, diag_inspection: 60, spark_plugs: 90, cabin_filter: 20, brake_fluid: 60,
    coolant_flush: 60, ignition_coils: 120, water_pump: 150, thermostat_housing: 120,
  };
  // Services that usually need parts ordered in (incur the workshop's parts lead time)
  const NEEDS_PARTS = new Set(['timing', 'timing_chain_full', 'transmission', 'brakes_front_rotors', 'brakes_rear_rotors', 'spark_plugs', 'ignition_coils', 'water_pump', 'thermostat_housing']);

  const addBusinessDays = (from: Date, days: number) => {
    const d = new Date(from);
    let added = 0;
    while (added < days) { d.setDate(d.getDate() + 1); if (d.getDay() !== 0 && d.getDay() !== 6) added++; }
    return d;
  };

  // Online booking (Step 5): the workshop's real opening hours, with an estimated ready
  // time per slot — the same rules as quote links (labour + 2 hrs, or by closing).
  const [bookSlots, setBookSlots] = useState<SlotData | null>(null);
  const [bookSlotsErr, setBookSlotsErr] = useState(false);
  const onlineLabourHours = useMemo(() => {
    let h = 0;
    for (const id of selectedServices) {
      const fp = fleetPricesRaw[id];
      const fh = fp?.labourHours ? parseFloat(fp.labourHours) : NaN;
      h += Number.isFinite(fh) && fh > 0 ? fh : (SERVICE_DURATIONS[id] || 60) / 60;
    }
    if (addWaterPump && selectedServices.includes('timing')) h += 0.5;
    return Math.round(h * 100) / 100;
  }, [selectedServices, fleetPricesRaw, addWaterPump]);
  const onlineNeedsParts = selectedServices.some(id => NEEDS_PARTS.has(id));
  useEffect(() => {
    const mechId = selectedMechanic?.id;
    if (!mechId) { setBookSlots(null); return; }
    let cancelled = false;
    setBookSlotsErr(false);
    fetch(`/api/mechanic/${encodeURIComponent(mechId)}/dropoff-slots?labourHours=${onlineLabourHours}&needsParts=${onlineNeedsParts ? 1 : 0}`)
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then((d: SlotData) => {
        if (cancelled) return;
        if (!Array.isArray(d?.days)) { setBookSlotsErr(true); return; }
        setBookSlots(d);
        // Keep the customer's pick if it's still open; otherwise the soonest day, 9am-ish.
        if (!d.days.length) return;
        const day = d.days.find(x => x.date === selectedDate) || d.days[0];
        setSelectedDate(day.date);
        setSelectedTime(t => day.times.includes(t) ? t : (day.times.find(x => x >= '09:00') || day.times[0]));
      })
      .catch(() => { if (!cancelled) setBookSlotsErr(true); });
    return () => { cancelled = true; };
  }, [selectedMechanic?.id, onlineLabourHours, onlineNeedsParts]);
  const onlineReady = bookSlots?.ready?.[`${selectedDate}T${selectedTime}`] || null;
  useEffect(() => { if (onlineReady) setEstimatedReadyTime(fmtReady(onlineReady, selectedDate)); }, [onlineReady, selectedDate]);

  // Fallback turnaround (only used if the workshop's hours can't be loaded)
  useEffect(() => {
    if (!selectedTime || bookSlots?.days?.length) return;
    const totalMins = selectedServices.reduce((s, id) => s + (SERVICE_DURATIONS[id] || 60), 0);
    const technicians = selectedMechanic?.technicians || 1;
    const partsLead = selectedMechanic?.partsLeadDays ?? 1;
    const needsParts = selectedServices.some(id => NEEDS_PARTS.has(id));
    // Effective bay-hours: longer jobs split across technicians
    const effectiveHours = (totalMins / 60) / Math.max(1, technicians);

    void partsLead; void needsParts;
    const [hour, min] = selectedTime.split(':').map(Number);
    // Turnaround = 2× the hands-on job time (e.g. a 2-hour job dropped at 9am → ready ~1pm).
    const turnaround = effectiveHours * 2;
    if (turnaround >= 8) {
      // Full-day+ job → ready next business day 5pm
      setEstimatedReadyTime('Next day, 5:00 PM');
    } else {
      let readyHour = hour + Math.ceil(turnaround);
      if (readyHour >= 17) { setEstimatedReadyTime('Same day, 5:00 PM'); return; }
      const ampm = readyHour >= 12 ? 'PM' : 'AM';
      if (readyHour > 12) readyHour -= 12;
      setEstimatedReadyTime(`${readyHour}:${min === 0 ? '00' : min} ${ampm}`);
    }
  }, [selectedServices, selectedTime, selectedMechanic, bookSlots]);

  // Fetch the workshop's genuine next-available drop-off dates whenever the chosen
  // mechanic or services change, then default the selection to the soonest one.
  useEffect(() => {
    const mechId = selectedMechanic?.id;
    if (!mechId) { setAvailableDates([]); return; }
    const needsParts = selectedServices.some(id => NEEDS_PARTS.has(id));
    let cancelled = false;
    setAvailabilityLoading(true);
    fetch(`/api/mechanic/next-available?mechanicId=${encodeURIComponent(mechId)}&needsParts=${needsParts ? 1 : 0}&count=3`)
      .then(r => r.json())
      .then(d => {
        if (cancelled) return;
        const dates = Array.isArray(d.dates) ? d.dates : [];
        setAvailableDates(dates);
        if (dates[0]?.date) setSelectedDate(dates[0].date);
      })
      .catch(() => { if (!cancelled) setAvailableDates([]); })
      .finally(() => { if (!cancelled) setAvailabilityLoading(false); });
    return () => { cancelled = true; };
  }, [selectedMechanic?.id, selectedServices]);

  const handleBooking = async () => {
    if (!selectedMechanic || !paymentMethod) return;
    setIsBookingLoading(true);

    // Auto-save separate quote request when mixed mode (pre-qualified + unlisted concern)
    if (evQuoteConcern.trim()) {
      const evQuoteId = (crypto as any).randomUUID ? crypto.randomUUID() : `ev_${Date.now()}`;
      customerFetch('/api/bookings/persist', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingData: {
            id: evQuoteId,
            mechanicId: selectedMechanic.id,
            vehicleId: vehicle?.rego || rego,
            serviceIds: ['diag_inspection'],
            totalPrice: 0,
            paymentMethod: 'TBD',
            paymentStatus: 'pending',
            status: 'pending',
            date: null,
            customerName: userName || '',
            email: customerEmail || '',
            description: `[EV Quote Request] ${evQuoteConcern.trim()}`,
          },
          userId: user?.id ?? customerOwnerId ?? null,
        }),
      }).catch(e => console.error('Failed to save EV quote alongside booking:', e));
      setEvQuoteConcern('');
    }

    // Split the selection into instantly-priced jobs and precise-quote jobs
    // (services with no instant price for this vehicle).
    const pricedServiceIds = selectedServices.filter(id => !isQuoteJob(id));
    const quoteServiceIds = selectedServices.filter(id => isQuoteJob(id));
    const bookingDateTime = selectedDate ? `${selectedDate}T${selectedTime || '09:00'}` : null;

    // Precise-quote jobs create a SINGLE quote-request entry that carries the
    // chosen repair date and the full service list. The mechanic builds the quote
    // (within 1 business hour); it then folds into that one entry and becomes
    // bookable — we do NOT also create a $0 "booked" entry.
    let quoteRequestId: string | null = null;
    if (quoteServiceIds.length > 0) {
      const quoteNames = quoteServiceIds
        .filter(id => id !== 'thermostat_housing')
        .map(id => serviceDisplayName(id, SERVICES.find(s => s.id === id)?.name || id))
        .join(', ');
      quoteRequestId = (crypto as any).randomUUID ? crypto.randomUUID() : `q_${Date.now()}`;
      await customerFetch('/api/bookings/persist', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingData: {
            id: quoteRequestId,
            mechanicId: selectedMechanic.id,
            vehicleId: vehicle?.rego || rego,
            serviceIds: quoteServiceIds,
            totalPrice: 0,
            paymentMethod: paymentMethod || 'TBD',
            paymentStatus: 'pending',
            status: 'pending',
            date: bookingDateTime,
            customerName: userName || '',
            email: customerEmail || userProfile?.email || user?.email || '',
            description: `[Quote Request — respond within 1 business hour] ${quoteNames} for ${vehicle?.year || ''} ${vehicle?.make || ''} ${vehicle?.model || ''}`.trim(),
          },
          userId: user?.id ?? customerOwnerId ?? null,
        }),
      }).catch(e => console.error('Failed to save precise-quote request:', e));
    }

    // If EVERY selected job needs a quote, we're done: no payment, no $0 booking —
    // exactly one quote-request entry (created above). Confirm as "quote requested".
    if (pricedServiceIds.length === 0 && quoteServiceIds.length > 0) {
      const quoteJob: any = {
        id: quoteRequestId,
        vehicleId: vehicle?.id || 'v1',
        serviceIds: quoteServiceIds,
        mechanicId: selectedMechanic.id,
        mechanicName: selectedMechanic.name,
        status: 'pending',
        paymentStatus: 'pending',
        paymentMethod,
        date: bookingDateTime || undefined,
        totalPrice: 0,
        email: customerEmail || userProfile?.email || user?.email || null,
        description: '[Quote Request — respond within 1 business hour]',
      };
      setActiveJobs(prev => [...prev, quoteJob]);
      setLatestBooking(quoteJob);
      await triggerEmailConfirmation(quoteJob);
      setIsBookingLoading(false);
      setStep(7);
      return;
    }

    const isFinanceNow = paymentMethod === 'Finance Now';
    const isImmediatePayment = ['Afterpay', 'Klarna', 'Latitude', 'Q Card', 'Credit / Debit', 'Credit or Debit Card'].includes(paymentMethod);

    // Dynamic price calculation
    const baseAmtPrice = isClaimApproved ? 450 : (selectedMechanic.estimatedPrice || totalPrice);
    const calculatedPrice = typeof baseAmtPrice === 'string' ? parseFloat(baseAmtPrice) : baseAmtPrice;
    
    // Total price is discounted on confirmation if promo code is applied
    const finalCalculatedPrice = calculatedPrice;

    // Build an itemised breakdown so the invoice/quote PDF shows per-service
    // prices (bookings otherwise persist only a single total_price). Reuses the
    // exact per-service prices the customer just saw. vehicleLabel + customerPhone
    // are snapshotted here because bookings store neither the vehicle make/model
    // nor (from this flow) the phone.
    const catalogIds = pricedServiceIds.length > 0 ? pricedServiceIds : selectedServices;
    const catalogParts = catalogIds
      .filter(id => id !== 'thermostat_housing')
      .map(id => ({ name: serviceDisplayName(id, SERVICES.find(s => s.id === id)?.name || id), qty: 1, unitPrice: priceFor(id) }));
    // Per-service parts/labour/fee breakdown (see buildServiceBreakdown) so the
    // quote/invoice PDF can itemise each job instead of one flat line — same
    // data the customer already saw on the Job Breakdown card.
    const catalogServices = catalogIds
      .filter(id => id !== 'thermostat_housing')
      .map(id => ({
        name: serviceDisplayName(id, SERVICES.find(s => s.id === id)?.name || id),
        total: priceFor(id),
        lines: buildServiceBreakdown(id, fleetPricesRaw[id]),
      }));
    if (addWaterPump && waterPump && (selectedServices.includes('timing') || selectedServices.includes('timing_chain_full'))) {
      catalogParts.push({ name: 'Water Pump & Thermostat Housing', qty: 1, unitPrice: waterPump.high });
      catalogServices.push({
        name: 'Water Pump & Thermostat Housing', total: waterPump.high,
        lines: [
          { label: 'Parts (pump, thermostat housing, auxiliary belt)', amount: waterPump.partsHigh },
          { label: 'Coolant', amount: waterPump.coolantHigh },
          { label: 'Labour', amount: waterPump.labourExtra },
        ],
      });
    }
    const catalogQuoteItems = {
      parts: catalogParts,
      services: catalogServices,
      labourHours: 0,
      labourRate: 0,
      // Each part's unitPrice (priceFor(id)) already includes that service's own
      // shop fee where applicable — no separate shop fee line here, or it'd double-count.
      shopFee: 0,
      vehicleLabel: `${vehicle?.year || ''} ${vehicle?.make || ''} ${vehicle?.model || ''}`.trim() || undefined,
      customerPhone: userProfile?.phone || undefined,
    };
    const catalogCustomerName = userProfile?.name || userName || undefined;

    // The paid booking covers only jobs with a real instant price. Any precise-
    // quote jobs are handled by the single quote-request entry created above.
    const newJob: Job = {
      id: Math.random().toString(36).substr(2, 9),
      vehicleId: vehicle?.id || 'v1',
      serviceIds: pricedServiceIds.length > 0 ? pricedServiceIds : selectedServices,
      mechanicId: selectedMechanic.id,
      mechanicName: selectedMechanic.name,
      mechanicAddress: (selectedMechanic as any).address || undefined,
      mechanicPhone: (selectedMechanic as any).phone || undefined,
      status: (isFinanceNow || mbiStatus === 'not-claimed') ? 'pending' : 'booked',
      paymentStatus: isClaimApproved ? 'confirmed' : (isFinanceNow || mbiStatus === 'not-claimed' ? 'awaiting_approval' : 'confirmed'),
      paymentMethod: mbiStatus === 'not-claimed' ? 'Provident Insurance' : paymentMethod,
      date: bookingDateTime || undefined,
      totalPrice: finalCalculatedPrice,
      depositPaid: undefined,
      description: (selectedServices.includes('diag_inspection') ? concernForWorkshop(diagnosticComment, diagLights, diagCodes) : diagnosticComment?.trim()) || faultCode || undefined,
    };

    if (isImmediatePayment) {
      // Torqued is prepaid in full — the customer pays the whole amount up front.
      const todayAmountToPay = calculatedPrice;

      // GUARD: If $219.00 OFF code brings due amount to $0, confirm directly without going to Stripe checkout
      if (todayAmountToPay === 0) {
        newJob.paymentStatus = 'confirmed';
        newJob.status = 'booked';
        localStorage.setItem('pending_booking', JSON.stringify(newJob));

        // Persist via service role so it shows in mechanic/admin portals even for anonymous customers
        customerFetch('/api/bookings/persist', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            bookingData: { ...newJob, email: customerEmail || userProfile?.email || user?.email || null, customerName: catalogCustomerName, customerPhone: catalogQuoteItems.customerPhone, quoteItems: catalogQuoteItems },
            userId: user?.id ?? customerOwnerId ?? null,
          }),
        }).catch(e => console.error('Failed to persist $0 booking:', e));

        setActiveJobs(prev => [...prev, newJob]);
        setLatestBooking(newJob);
        await triggerEmailConfirmation(newJob);
        
        setIsBookingLoading(false);
        setStep(7); // Jump directly to success screen
        return;
      }

      localStorage.setItem('pending_booking', JSON.stringify(newJob));

      try {
        const response = await customerFetch('/api/stripe/create-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: todayAmountToPay,
            bookingId: newJob.id,
            customerEmail: customerEmail || userProfile?.email || user?.email || 'customer@torqued.nz',
            description: `Torqued Repair Booking Ref ${newJob.id}`,
            bookingData: { ...newJob, email: customerEmail || userProfile?.email || user?.email || null, customerName: catalogCustomerName, customerPhone: catalogQuoteItems.customerPhone, quoteItems: catalogQuoteItems },
            userId: user?.id ?? customerOwnerId ?? null,
          })
        });

        if (!response.ok) {
          let errorMsg = `HTTP Error Status ${response.status}`;
          try {
            const errData = await response.json();
            if (errData && errData.error) { errorMsg = errData.error; }
          } catch (e) {}
          throw new Error(errorMsg);
        }

        const session = await response.json();
        if (session && session.url && !session.isMock) {
          // Real Stripe — redirect straight to hosted checkout
          window.location.href = session.url;
          return;
        }

        // No Stripe keys configured (dev / not-yet-live) — confirm the booking directly.
        newJob.paymentStatus = 'confirmed';
        newJob.status = 'booked';
        setActiveJobs(prev => [...prev, newJob]);
        setLatestBooking(newJob);
        await triggerEmailConfirmation(newJob);
        setIsBookingLoading(false);
        setStep(7);
      } catch (err) {
        console.error('Error fetching checkout session:', err);
        setIsBookingLoading(false);
        alert(err instanceof Error ? err.message : 'Could not start payment. Please try again.');
      }

      return;
    }

    // Default local & auth fallback (Finance Now, pending approvals, etc.)
    if (user) {
      customerFetch('/api/bookings/persist', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookingData: { ...newJob, email: customerEmail || userProfile?.email || user.email || null, customerName: catalogCustomerName, customerPhone: catalogQuoteItems.customerPhone, quoteItems: catalogQuoteItems },
        }),
      }).catch(e => console.error('Failed to persist booking:', e));
    }
    setActiveJobs(prev => [...prev, newJob]);
    setLatestBooking(newJob);
    // Send email for fallback
    await triggerEmailConfirmation(newJob);
    setStep(7);
    setIsBookingLoading(false);
  };

  const deleteHistory = (index: number) => {
    setManualHistory(prev => prev.filter((_, i) => i !== index));
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-8"
          >
            <div className="space-y-4">
              <h2 className="text-3xl sm:text-4xl md:text-5xl tracking-tighter">
                Step 1: Enter Your Car
              </h2>

              {/* Rego input — always shown first, auto-filled when coming from garage */}
              {!vehicle && (
                <div className="flex gap-2">
                  <div className="flex-1">
                    <Input
                      placeholder="ENTER NUMBER PLATE (E.G. RAH190)"
                      value={rego}
                      onChange={(e) => { setRego(e.target.value.toUpperCase()); setCarjamVehicle(null); setCarjamStolenWarning(false); }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && rego && !isSearchingRego) {
                          e.preventDefault();
                          handleRegoLookup();
                        }
                      }}
                      className="text-lg sm:text-2xl font-display font-bold placeholder:font-normal bg-card border-border text-foreground placeholder:text-muted focus:ring-1 focus:ring-torqued-red"
                    />
                  </div>
                  <Button onClick={handleRegoLookup} disabled={isSearchingRego || !rego} className="bg-torqued-red">
                    {isSearchingRego ? <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <Search size={20} />}
                  </Button>
                </div>
              )}

              {carjamStolenWarning && (
                <div className="flex items-start gap-3 p-4 rounded-2xl bg-red-500/10 border border-red-500/30">
                  <span className="text-red-500 text-lg leading-none mt-0.5">⚠️</span>
                  <div>
                    <p className="text-sm font-bold text-red-500">Stolen vehicle alert</p>
                    <p className="text-xs text-muted mt-0.5">This plate (<span className="font-bold text-foreground">{rego.toUpperCase()}</span>) has been reported as stolen on the NZ Motor Vehicle Register. We cannot process a booking for this vehicle. Please contact NZ Police if you believe this is an error.</p>
                  </div>
                </div>
              )}

              {carjamVehicle && !vehicle && !carjamStolenWarning && (
                <div className="flex items-start gap-3 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                  <span className="text-emerald-500 text-base leading-none mt-0.5">✓</span>
                  <div>
                    <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400">Vehicle identified via NZ Motor Vehicle Register</p>
                    <p className="text-xs text-muted mt-0.5">{carjamVehicle.year} {carjamVehicle.make} {carjamVehicle.model}{carjamVehicle.variant ? ` · ${carjamVehicle.variant}` : ''}{carjamVehicle.engineCc ? ` · ${(carjamVehicle.engineCc / 1000).toFixed(1)}L` : ''}</p>
                  </div>
                </div>
              )}

              {!vehicle && (
                <p className="text-muted text-sm">
                  We'll use your rego to pull exact specs for accurate parts pricing.
                </p>
              )}
            </div>

            {vehicle && (
              <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
                <Card className="p-3 sm:p-4 flex flex-col sm:flex-row items-center gap-4 sm:gap-6 border-border bg-card shadow-2xl">
                  {(() => {
                    const logo = getCarBrandLogo(vehicle.make);
                    return vehicle.thumbnail
                      ? <img src={vehicle.thumbnail} alt="Vehicle" className="w-16 h-16 sm:w-24 sm:h-24 rounded-xl object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                      : logo
                        ? <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-xl bg-card border border-border flex items-center justify-center p-2 shrink-0"><img src={logo} alt={vehicle.make} className="w-full h-full object-contain" /></div>
                        : <div className="w-16 h-16 sm:w-24 sm:h-24 rounded-xl bg-card border border-border flex items-center justify-center shrink-0"><Car size={28} className="text-muted" /></div>;
                  })()}
                  <div className="flex-1 text-center sm:text-left">
                    <div className="torqued-badge mb-1">{vehicle.rego}</div>
                    <h3 className="text-xl sm:text-2xl">{vehicle.year} {vehicle.make} {vehicle.model}</h3>
                    {vehicle.variant && <p className="text-xs sm:text-sm text-muted">{vehicle.variant}</p>}
                    {vehicleModelSpec && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5 justify-center sm:justify-start">
                        {vehicleModelSpec.engine_cc && <span className="text-[10px] font-bold bg-torqued-red/10 text-torqued-red px-2 py-0.5 rounded-full">{(vehicleModelSpec.engine_cc / 1000).toFixed(1)}L {vehicleModelSpec.fuel || ''}</span>}
                        {vehicleModelSpec.engine_code && <span className="text-[10px] font-bold bg-card border border-border text-muted px-2 py-0.5 rounded-full">{vehicleModelSpec.engine_code}</span>}
                        {vehicleModelSpec.transmission && <span className="text-[10px] font-bold bg-card border border-border text-muted px-2 py-0.5 rounded-full">{vehicleModelSpec.transmission}</span>}
                        {vehicleModelSpec.timing_drive && <span className="text-[10px] font-bold bg-card border border-border text-muted px-2 py-0.5 rounded-full">Timing {vehicleModelSpec.timing_drive}</span>}
                        <button onClick={() => { setShowSubmodelPicker(true); setVehicleModelSpec(null); }} className="text-[10px] font-bold text-muted hover:text-foreground underline">change</button>
                      </div>
                    )}
                    {showSubmodelPicker && !vehicleModelSpec && vehicleModelOptions.length > 0 && (
                      <div className="mt-2 space-y-1.5 w-full text-left">
                        <p className="text-[10px] font-black uppercase tracking-widest text-muted">Confirm your exact variant</p>
                        {vehicleModelOptions.map((opt: any, i: number) => {
                          const variant = [opt.submodel, opt.engine_code].filter(Boolean).join(' · ') || opt.model;
                          const specs = [
                            opt.engine_cc ? `${(opt.engine_cc / 1000).toFixed(1)}L` : null,
                            opt.fuel,
                            opt.transmission,
                            opt.timing_drive ? `Timing ${opt.timing_drive}` : null,
                          ].filter(Boolean).join(' · ');
                          const years = opt.year_from ? `${opt.year_from}–${opt.year_to || 'present'}` : null;
                          return (
                            <button
                              key={i}
                              onClick={() => {
                                setVehicleModelSpec(opt);
                                setShowSubmodelPicker(false);
                                // Re-fetch fleet prices using the confirmed vehicle_models row
                                if (opt.id) {
                                  const regoParam = vehicle?.rego || rego;
                                  fetch(`/api/fleet-prices?rego=${encodeURIComponent(regoParam)}&vehicleModelId=${encodeURIComponent(opt.id)}`)
                                    .then(r => r.json())
                                    .then((fp: any) => {
                                      if (fp?.vehicleId) setFleetVehicleId(fp.vehicleId);
                                      setVehicleTimingDrive((fp?.timingDrive ?? null) as 'belt' | 'chain' | 'na' | null);
                                      setWaterPumpRecommended(!!fp?.waterPumpRecommended);
                                      setWaterPump(fp?.waterPump ?? null);
                                      setTimingIntervalKm(fp?.timingIntervalKm ?? null);
                                      if (fp?.shopFee) setFleetShopFee(fp.shopFee);
                                      if (fp?.prices && Object.keys(fp.prices).length > 0) {
                                        const highs: Record<string, number> = {};
                                        for (const [svcId, p] of Object.entries(fp.prices as Record<string, any>)) highs[svcId] = (p as any).high;
                                        setVehiclePrices(prev => ({ ...withoutTimingPrices(prev), ...highs }));
                                        setFleetPricesRaw(fp.prices);
                                        if (fp?.waterPumpInDB !== undefined) setWaterPumpInDB(!!fp.waterPumpInDB);
            if (fp?.differentialInDB !== undefined) setDifferentialInDB(!!fp.differentialInDB);
            if (fp?.differentialApplicable !== undefined) setDifferentialApplicable(!!fp.differentialApplicable);
                                      }
                                    }).catch(() => {});
                                }
                              }}
                              className="w-full text-left px-3 py-2.5 rounded-xl border border-border hover:border-torqued-red/50 bg-background hover:bg-card transition-all space-y-0.5"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-bold text-foreground">{variant}</span>
                                {years && <span className="text-[10px] text-muted shrink-0">{years}</span>}
                              </div>
                              {specs && <p className="text-[10px] text-muted">{specs}</p>}
                            </button>
                          );
                        })}
                        <p className="text-[10px] text-muted pt-1">Don't see your exact variant? <button onClick={() => setShowSubmodelPicker(false)} className="underline">Skip</button> — pricing will still be accurate.</p>
                      </div>
                    )}
                  </div>
                  <CheckCircle2 className="hidden sm:block ml-auto text-green-500" size={32} />
                </Card>
                <div className="mt-8 space-y-4">
                  {/* Last Known Mileage — tap to edit */}
                  {editingMileage ? (
                    <Input
                      label="Last Known Mileage (km)"
                      placeholder="E.g. 98000"
                      type="number"
                      value={mileage}
                      autoFocus
                      onChange={(e) => setMileage(e.target.value)}
                      onBlur={() => {
                        setEditingMileage(false);
                        const km = parseInt(mileage, 10);
                        const plate = (vehicle?.rego || rego || '').toUpperCase();
                        if (plate && Number.isFinite(km) && km > 0) {
                          customerFetch(`/api/vehicles/${encodeURIComponent(plate)}/mileage`, {
                            method: 'POST', headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ mileage: km, phase: 'customer' }),
                          }).catch(() => {});
                        }
                      }}
                      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                      className="bg-card border-border text-foreground"
                    />
                  ) : (
                    <button
                      onClick={() => setEditingMileage(true)}
                      className="w-full text-left p-3 rounded-xl border border-border bg-card hover:border-torqued-red/40 transition-all group"
                    >
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted group-hover:text-torqued-red transition-colors">Last Known Mileage · Tap to Edit</p>
                      <p className="text-lg font-bold mt-0.5">{mileage ? `${Number(mileage).toLocaleString()} km` : <span className="text-muted font-normal text-sm">Enter mileage…</span>}</p>
                    </button>
                  )}

                  {/* New to Torqued — hidden when vehicle is already in the garage */}
                  {!garageUnlocked && (
                  <div className="pt-4 border-t border-border space-y-4">
                      <div className="flex items-center justify-between">
                         <label className="text-sm font-bold">New to Torqued?</label>
                         <button
                          onClick={() => setIsNewVehicle(!isNewVehicle)}
                          className={cn(
                            "w-12 h-6 rounded-full transition-all relative",
                            isNewVehicle ? "bg-torqued-red" : "bg-card"
                          )}
                         >
                           <div className={cn(
                               "absolute top-1 w-4 h-4 bg-white rounded-full transition-all",
                               isNewVehicle ? "left-7" : "left-1"
                           )} />
                         </button>
                      </div>
                      
                      {isNewVehicle && (
                        <motion.div 
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          className="space-y-4 overflow-hidden"
                        >
                          <p className="text-xs text-muted italic">Adding your purchase details helps us fine-tune your "Auto" assisted schedule.</p>
                          <div className="grid grid-cols-2 gap-4">
                            <Input 
                              label="Purchase Date" 
                              type="date"
                              value={purchaseDate}
                              onChange={(e) => setPurchaseDate(e.target.value)}
                              className="bg-card border-border text-foreground"
                            />
                            <Input 
                              label="Purchase Mileage" 
                              type="number"
                              placeholder="Km at purchase"
                              value={purchaseMileage}
                              onChange={(e) => setPurchaseMileage(e.target.value)}
                              className="bg-card border-border text-foreground"
                            />
                          </div>
                          
                          <div className="space-y-2">
                            <label className="text-xs font-bold uppercase tracking-wider text-muted">Service History (Optional)</label>
                            <div className="space-y-2">
                              {manualHistory.map((item, i) => (
                                <div key={i} className="flex justify-between items-center p-2 bg-card rounded-lg text-xs">
                                  <div className="space-y-0.5">
                                    <div className="font-bold">{item.date} - {item.service}</div>
                                    <div className="opacity-60 flex gap-2">
                                      <span>{item.provider}</span>
                                      {item.mileage && <span>• {item.mileage} km</span>}
                                    </div>
                                  </div>
                                </div>
                              ))}
                              
                              <div className="flex gap-2">
                                <Button
                                  variant="outline"
                                  fullWidth
                                  size="sm"
                                  className="text-[10px] h-8 border-border"
                                  onClick={() => setShowHistoryEntry(!showHistoryEntry)}
                                >
                                  <Plus size={12} className="mr-1" /> Add Manual Entry
                                </Button>
                                <label className={cn(
                                  "flex-1 text-[10px] h-8 inline-flex items-center justify-center rounded-md font-bold cursor-pointer transition-all border",
                                  isParsingReceipt ? "border-border text-muted cursor-wait" : "border-torqued-red/40 text-torqued-red hover:bg-torqued-red/10"
                                )}>
                                  {isParsingReceipt ? (
                                    <><div className="w-3 h-3 border-2 border-torqued-red/30 border-t-torqued-red rounded-full animate-spin mr-1.5" /> Scanning…</>
                                  ) : (
                                    <><Mail size={12} className="mr-1" /> Scan Receipt (AI)</>
                                  )}
                                  <input
                                    type="file"
                                    accept="image/*,application/pdf"
                                    className="hidden"
                                    disabled={isParsingReceipt}
                                    onChange={(e) => { handleReceiptUpload(e.target.files?.[0] || null); e.target.value = ''; }}
                                  />
                                </label>
                              </div>
                              {receiptError && <p className="text-[10px] text-torqued-red font-bold">{receiptError}</p>}

                              {showHistoryEntry && (
                                <div className="p-3 bg-card rounded-xl space-y-2 border border-border">
                                  <Input
                                    label="Service Date"
                                    type="date"
                                    className="h-8 text-xs bg-background border-border"
                                    value={entryDate}
                                    onChange={(e) => setEntryDate(e.target.value)}
                                  />
                                  <Input
                                    label="Service Performed"
                                    placeholder="Oil change..."
                                    className="h-8 text-xs bg-background border-border"
                                    value={entryService}
                                    onChange={(e) => setEntryService(e.target.value)}
                                  />
                                  <Input
                                    label="Mileage (km)"
                                    placeholder="E.g. 85000"
                                    type="number"
                                    className="h-8 text-xs bg-background border-border"
                                    value={entryMileage}
                                    onChange={(e) => setEntryMileage(e.target.value)}
                                  />
                                  <div className="relative">
                                    <Input
                                      label="Provider"
                                      placeholder="Precision Mech..."
                                      className="h-8 text-xs bg-background border-border"
                                      value={entryProvider}
                                      onChange={(e) => setEntryProvider(e.target.value)}
                                    />
                                    {filteredProviders.length > 0 && (
                                      <div className="absolute z-10 w-full bg-card border border-border rounded-lg mt-1 shadow-lg overflow-hidden">
                                        {filteredProviders.map(p => (
                                          <button
                                            key={p}
                                            className="w-full text-left px-3 py-1.5 text-[10px] hover:bg-torqued-red/5 hover:text-torqued-red transition-all border-b border-border last:border-0"
                                            onClick={() => setEntryProvider(p)}
                                          >
                                            {p}
                                          </button>
                                        ))}
                                      </div>
                                    )}
                                  </div>
                                  <Button size="sm" fullWidth onClick={() => {
                                    if (!entryDate || !entryService) return;
                                    const newItem = { date: entryDate, service: entryService, provider: entryProvider || 'Unknown', mileage: entryMileage };
                                    setManualHistory(prev => [...prev, newItem].sort((a, b) => parseServiceDate(b.date) - parseServiceDate(a.date)));
                                    setShowHistoryEntry(false);
                                    setEntryDate('');
                                    setEntryService('');
                                    setEntryProvider('');
                                    setEntryMileage('');
                                  }}>Save Entry</Button>
                                </div>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </div>
                  )}

                  {/* Scheduled maintenance from the maker's schedule + mileage + service history */}
                  {(healthInsights.length > 0 || healthLoading) && garageUnlocked && (
                    <div className="space-y-3 pt-4 border-t border-border">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-lg font-bold text-foreground normal-case">{healthHasHistory ? `Recommended for your ${vehicle?.make || 'vehicle'}` : `${vehicle?.make || 'Your car'}'s service schedule`}</p>
                          <p className="text-sm text-muted">{!healthHasHistory ? "There's no service history on file, so we can't tell what's due. Add your records, or pick what you'd like done." : <>From {vehicle?.make ? `${vehicle.make}'s` : 'the'} service schedule{(mileage || vehicle?.mileage) ? ` at ${Number(String(mileage || vehicle?.mileage).replace(/[^\d]/g, '')).toLocaleString()} km` : ''} and your service history.</>}</p>
                        </div>
                        <button onClick={() => setShowHistorySheet(true)}
                          className="h-9 px-3.5 rounded-xl border border-border text-foreground text-sm font-semibold hover:border-foreground/30 transition-colors shrink-0">Service history</button>
                      </div>

                      {healthLoading ? (
                        <div className="flex items-center gap-3 py-3 px-4 bg-card rounded-2xl border border-border">
                          <div className="w-4 h-4 border-2 border-torqued-red/30 border-t-torqued-red rounded-full animate-spin shrink-0" />
                          <p className="text-sm text-muted">Checking your service schedule…</p>
                        </div>
                      ) : (() => {
                        const rows = healthInsights;
                        return (<>
                          <div className="bg-card border border-border rounded-3xl divide-y divide-border overflow-hidden">
                            {rows.map((insight, i) => {
                              const sid = insightToServiceId(insight.title);
                              const isAdded = sid ? selectedServices.includes(sid) : false;
                              const pill = insightPill(insight.severity, insight.noRecord);
                              const actionable = insight.severity === 'due' || insight.severity === 'overdue' || insight.noRecord;
                              return (
                                <div key={i} className="px-4 sm:px-5 py-4 flex items-start gap-3">
                                  <div className="min-w-0 flex-1 space-y-1">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <span className={cn('text-[11px] font-semibold px-2 py-0.5 rounded-md border shrink-0', pill.c)}>{pill.t}</span>
                                      <p className="text-sm font-semibold text-foreground leading-snug">{insight.title}</p>
                                    </div>
                                    <p className="text-sm text-muted leading-snug">{insightDetail(insight)}</p>
                                  </div>
                                  {sid && actionable && (
                                    <button
                                      onClick={() => setSelectedServices(prev => isAdded ? prev.filter(s => s !== sid) : [...prev, sid])}
                                      className={cn('shrink-0 h-9 px-3.5 rounded-xl border text-sm font-semibold transition-colors',
                                        isAdded ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600' : insight.noRecord ? 'border-border text-foreground hover:border-foreground/30' : 'border-torqued-red/30 text-torqued-red hover:bg-torqued-red/5')}
                                    >{isAdded ? '✓ Added' : 'Add'}</button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                          <p className="text-xs text-muted">Generated by AI from your service records and may not be fully accurate.</p>
                        </>);
                      })()}
                    </div>
                  )}

                  <Button fullWidth onClick={() => setStep(2)} disabled={!mileage} className="bg-torqued-red">Continue to Services →</Button>
                </div>
              </motion.div>
            )}
          </motion.div>
        );

      case 2:
        return (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-8"
          >
            <div className="flex items-center gap-4">
              <button onClick={() => setStep(1)} className="p-2 hover:bg-card rounded-full transition-all">
                <ArrowLeft size={24} />
              </button>
              <div className="space-y-1">
                <h2 className="text-2xl sm:text-3xl md:text-4xl">Step 2: What Do You Need?</h2>
                <p className="text-sm sm:text-base text-muted">
                  Select a standard service or describe a problem.
                </p>
              </div>
            </div>

            {/* Submodel confirmation — shown when multiple variants exist and user hasn't picked one */}
            {vehicleModelOptions.length > 1 && !vehicleModelSpec && (
              <div className="p-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 space-y-3">
                <div className="flex items-start gap-3">
                  <span className="text-amber-500 text-lg leading-none mt-0.5">⚠</span>
                  <div>
                    <p className="text-sm font-bold text-foreground">Confirm your exact variant for accurate pricing</p>
                    <p className="text-xs text-muted mt-0.5">We found multiple engine/transmission options for your vehicle. Prices for parts like oil and transmission fluid differ by spec.</p>
                  </div>
                </div>
                <div className="space-y-1.5">
                  {vehicleModelOptions.map((opt: any, i: number) => {
                    const variant = [opt.submodel, opt.engine_code].filter(Boolean).join(' · ') || opt.model;
                    const specs = [
                      opt.engine_cc ? `${(opt.engine_cc / 1000).toFixed(1)}L` : null,
                      opt.fuel, opt.transmission,
                      opt.timing_drive ? `Timing ${opt.timing_drive}` : null,
                    ].filter(Boolean).join(' · ');
                    const years = opt.year_from ? `${opt.year_from}–${opt.year_to || 'present'}` : null;
                    return (
                      <button key={i} onClick={() => {
                        setVehicleModelSpec(opt);
                        const regoParam = vehicle?.rego || rego;
                        if (opt.id) {
                          fetch(`/api/fleet-prices?rego=${encodeURIComponent(regoParam)}&vehicleModelId=${encodeURIComponent(opt.id)}`)
                            .then(r => r.json())
                            .then((fp: any) => {
                              if (fp?.vehicleId) setFleetVehicleId(fp.vehicleId);
                              setVehicleTimingDrive((fp?.timingDrive ?? null) as 'belt' | 'chain' | 'na' | null);
                              setWaterPumpRecommended(!!fp?.waterPumpRecommended);
                              setWaterPump(fp?.waterPump ?? null);
                              setTimingIntervalKm(fp?.timingIntervalKm ?? null);
                              if (fp?.shopFee) setFleetShopFee(fp.shopFee);
                              if (fp?.prices && Object.keys(fp.prices).length > 0) {
                                const highs: Record<string, number> = {};
                                for (const [svcId, p] of Object.entries(fp.prices as Record<string, any>)) highs[svcId] = (p as any).high;
                                setVehiclePrices(prev => ({ ...withoutTimingPrices(prev), ...highs }));
                                setFleetPricesRaw(fp.prices);
                                if (fp?.waterPumpInDB !== undefined) setWaterPumpInDB(!!fp.waterPumpInDB);
            if (fp?.differentialInDB !== undefined) setDifferentialInDB(!!fp.differentialInDB);
            if (fp?.differentialApplicable !== undefined) setDifferentialApplicable(!!fp.differentialApplicable);
                              }
                            }).catch(() => {});
                        }
                      }}
                        className="w-full text-left px-3 py-2.5 rounded-xl border border-border hover:border-torqued-red/50 bg-background hover:bg-card transition-all space-y-0.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-foreground">{variant}</span>
                          {years && <span className="text-[10px] text-muted shrink-0">{years}</span>}
                        </div>
                        {specs && <p className="text-[10px] text-muted">{specs}</p>}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {vehicleModelSpec && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs">
                <span className="text-emerald-500 font-bold">✓</span>
                <span className="text-foreground font-bold">
                  {[vehicleModelSpec.submodel, vehicleModelSpec.engine_code].filter(Boolean).join(' · ') || vehicle?.variant || 'Variant confirmed'}
                  {vehicleModelSpec.engine_cc ? ` · ${(vehicleModelSpec.engine_cc / 1000).toFixed(1)}L` : ''}
                  {vehicleModelSpec.transmission ? ` · ${vehicleModelSpec.transmission}` : ''}
                </span>
                <button onClick={() => { setVehicleModelSpec(null); setShowSubmodelPicker(true); }} className="ml-auto text-muted hover:text-foreground underline text-[10px]">change</button>
              </div>
            )}

            {quotePath === 'service' ? (
              <div className="space-y-6">
                {cityShops.shops.length > 0 && (
                  <p className="text-sm text-muted">
                    {directBookProfile ? <>Prices at <span className="font-semibold text-foreground">{directBookProfile.name}</span>.</>
                      : cityShops.city ? <>Prices from the lowest-priced Torqued workshop in <span className="font-semibold text-foreground">{cityShops.city}</span>.</>
                      : customerCity ? <>No Torqued workshop in {customerCity} yet. Prices are the lowest across our workshops.</> : <>Prices are the lowest across Torqued workshops.</>}
                    {!directBookProfile && !customerCoords && !locationAsked && <> <button type="button" onClick={requestLocation} className="font-semibold text-foreground underline underline-offset-2">{customerCity ? `Not in ${customerCity}?` : 'Use my location'}</button></>}
                  </p>
                )}
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {SERVICES.filter(service => {
                    if (service.id === 'thermostat_housing') return false;
                    if (service.id === 'water_pump' && !waterPumpInDB) return false;
                    if (service.id === 'differential' && !differentialApplicable) return false;
                    // Full Timing Chain Replacement only shows for chain engines that
                    // have a real price (migration 051); never as an unpriced quote card.
                    if (service.id === 'timing_chain_full' && (vehicleTimingDrive !== 'chain' || !fleetPricesRaw['timing_chain_full'])) return false;
                    // On chain engines the priced 'Full Timing Chain Replacement' card
                    // replaces the generic 'Timing Chain' quote card — don't show both.
                    if (service.id === 'timing' && vehicleTimingDrive === 'chain' && fleetPricesRaw['timing_chain_full']) return false;
                    if (isEV) {
                      const EV_OK = new Set(['wof','brakes_front_pads','brakes_front_rotors','brakes_rear_pads','brakes_rear_rotors','diag_inspection','cabin_filter','brake_fluid','ppi']);
                      return EV_OK.has(service.id);
                    }
                    return true;
                  }).map(service => {
                    const fp = fleetPricesRaw[service.id];
                    const selected = selectedServices.includes(service.id) || (service.id === 'water_pump' && selectedServices.includes('thermostat_housing'));
                    return (
                      <button
                        key={service.id}
                        onClick={() => toggleService(service.id)}
                        className={cn(
                          "p-4 rounded-xl border text-left transition-all flex flex-col gap-2",
                          selected
                            ? "border-torqued-red bg-torqued-red/10 text-torqued-red"
                            : "border-border bg-card hover:border-border/60 text-foreground"
                        )}
                      >
                        <div className="flex flex-col items-center gap-1 w-full text-center">
                          <span className="text-2xl">{service.icon}</span>
                          <span className="text-xs font-bold uppercase tracking-tight leading-tight">{serviceDisplayName(service.id, service.name)}</span>
                          {fp
                            ? <span className="text-xs text-muted tabular-nums">{directBookProfile ? '' : 'From '}${(fromPrice(service.id) ?? fp.high).toLocaleString()}</span>
                            : fleetPricesLoaded
                              ? <span className="text-[10px] text-amber-500 font-semibold">Quote · ~1 hr</span>
                              : null}
                        </div>
                      </button>
                    );
                  })}
                  {/* Job not listed here */}
                  <button
                    onClick={() => { setShowUnlistedQuote(true); }}
                    className={cn(
                      "p-4 rounded-xl border text-left transition-all flex flex-col gap-2",
                      showUnlistedQuote
                        ? "border-torqued-red bg-torqued-red/10"
                        : evQuoteConcern.trim() && !showUnlistedQuote
                          ? "border-emerald-500/50 bg-emerald-500/8"
                          : "border-dashed border-border bg-card hover:border-torqued-red/40 text-foreground"
                    )}
                  >
                    <div className="flex flex-col items-center gap-1 w-full text-center">
                      <span className="text-2xl">{evQuoteConcern.trim() && !showUnlistedQuote ? '✓' : '💬'}</span>
                      <span className={cn("text-xs font-bold uppercase tracking-tight leading-tight", evQuoteConcern.trim() && !showUnlistedQuote ? "text-emerald-500" : "text-muted")}>
                        {evQuoteConcern.trim() && !showUnlistedQuote ? 'Quote Added' : 'Job Not Listed Here'}
                      </span>
                      <span className="text-[10px] text-muted/70 text-center leading-tight">
                        {evQuoteConcern.trim() && !showUnlistedQuote ? 'Tap to edit' : 'Know what you need?'}
                      </span>
                    </div>
                  </button>
                </div>

                {/* Pre-Purchase Inspection: what's actually checked */}
                {selectedServices.includes('ppi') && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-card border border-border rounded-2xl space-y-3"
                  >
                    <div>
                      <p className="text-sm font-bold">What's inspected</p>
                      <p className="text-xs text-muted mt-0.5">A visual & functional assessment covering the following. Does not include high-voltage (hybrid/EV) battery testing.</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
                      {[
                        { heading: 'Structural / Body', items: ['Panel alignment & gaps', 'Paint overspray / filler (signs of prior repair)', 'Underbody rust (critical in NZ)', 'Chassis rail inspection', 'Boot / firewall / engine bay (accident repair signs)'] },
                        { heading: 'Drivetrain & Engine', items: ['Engine oil condition & level', 'Coolant condition & level', 'Brake fluid condition & level', 'Transmission fluid', 'Belts & hoses condition', 'Leaks (oil / coolant / power steering)', 'Cold start behaviour & idle quality', 'Transmission shift quality (auto / manual)', 'AWD / 4WD engagement (if applicable)'] },
                        { heading: 'Brakes & Suspension', items: ['Brake pad thickness', 'Brake rotor thickness', 'Shock absorber condition', 'Bushes, ball joints, wheel bearings, CV joints', 'Steering rack play & boots'] },
                        { heading: 'Tyres', items: ['Tread depth (front, rear & spare)', 'Tyre age (DOT code)', 'Uneven wear patterns (alignment / suspension)'] },
                        { heading: 'Electrical & Safety', items: ['All exterior & interior lights', '12V battery health (load test — excludes HV battery)', 'OBD-II live fault code scan', 'A/C & heating function', 'Windscreen wipers & washers'] },
                      ].map(section => (
                        <div key={section.heading}>
                          <p className="text-[10px] font-black uppercase tracking-widest text-torqued-red mb-1">{section.heading}</p>
                          <ul className="space-y-0.5">
                            {section.items.map(item => (
                              <li key={item} className="text-xs text-muted leading-relaxed">{item}</li>
                            ))}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}

                {/* Unlisted job request panel */}
                {showUnlistedQuote && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-card border border-border rounded-2xl space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold">Request a Custom Quote</p>
                        <p className="text-xs text-muted mt-0.5">
                          {selectedServices.length > 0
                            ? 'Describe the extra work — your mechanic will price it separately. Your other selected services continue as normal.'
                            : 'Describe the work you need — your chosen mechanic will send you a price. No inspection fee.'}
                        </p>
                      </div>
                      <button onClick={() => { setShowUnlistedQuote(false); setEvQuoteConcern(''); }} className="p-1 hover:bg-background rounded text-muted hover:text-foreground transition-all"><X size={14} /></button>
                    </div>

                    {selectedServices.length > 0 ? (
                      /* Mixed mode — pre-qualified services selected + extra unlisted work */
                      <div className="space-y-3">
                        <textarea
                          rows={3}
                          placeholder="Describe the unlisted work (e.g. 'front passenger window won't go up'). Your mechanic will quote it separately."
                          value={evQuoteConcern}
                          onChange={(e) => setEvQuoteConcern(e.target.value)}
                          className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted outline-none focus:border-torqued-red transition-all resize-none"
                        />
                        <p className="text-[10px] text-muted leading-relaxed">
                          This quote request will be sent to your chosen mechanic alongside your booking. They'll price it and get back to you separately — no inspection fee.
                        </p>
                        <div className="flex gap-2">
                          <button
                            disabled={!evQuoteConcern.trim()}
                            onClick={() => {
                              if (!evQuoteConcern.trim()) return;
                              setShowUnlistedQuote(false);
                              // quote will auto-submit when handleBooking fires (mixed-mode logic)
                            }}
                            className="flex-1 py-2.5 text-xs font-black uppercase tracking-widest bg-torqued-red text-white rounded-xl disabled:opacity-40 disabled:cursor-not-allowed hover:bg-red-600 transition-all"
                          >
                            Add to Booking →
                          </button>
                          <button
                            onClick={() => { setShowUnlistedQuote(false); setEvQuoteConcern(''); }}
                            className="px-4 py-2.5 text-xs font-bold text-muted border border-border rounded-xl hover:bg-background transition-all"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Standalone mode — no pre-qualified services selected */
                      <EVQuoteRequest
                        vehicle={vehicle}
                        rego={rego}
                        realMechanics={realMechanics}
                        customerEmail={customerEmail}
                        customerOwnerId={customerOwnerId}
                        userName={userName}
                        customerCoords={customerCoords}
                        requestLocation={requestLocation}
                        locationAsked={locationAsked}
                        onSubmitted={(job) => {
                          setActiveJobs(prev => [job, ...prev]);
                          setShowUnlistedQuote(false);
                          setView('dashboard');
                        }}
                      />
                    )}
                  </motion.div>
                )}

                {/* Service comparison card — shown when Standard Service or Gold Service is selected */}
                {(selectedServices.includes('oil') || selectedServices.includes('full')) && (
                  <div className="p-4 bg-card border border-border rounded-xl space-y-3">
                    <p className="text-[10px] font-black uppercase tracking-widest text-muted">What's included</p>
                    <div className="grid grid-cols-2 gap-3">
                      <div className={cn("p-3 rounded-lg border space-y-2 transition-all", selectedServices.includes('oil') ? "border-torqued-red bg-torqued-red/5" : "border-border opacity-60")}>
                        <p className="text-xs font-black uppercase tracking-tight text-foreground">Standard Service</p>
                        <ul className="space-y-1">
                          {['Oil and filter change', 'Check coolant', 'Check brake fluid', 'Check wipers & top-up wiper fluid', 'Check tyre pressures'].map(item => (
                            <li key={item} className="text-[10px] text-muted flex items-start gap-1"><span className="text-torqued-red mt-0.5">✓</span>{item}</li>
                          ))}
                        </ul>
                      </div>
                      <div className={cn("p-3 rounded-lg border space-y-2 transition-all", selectedServices.includes('full') ? "border-torqued-red bg-torqued-red/5" : "border-border opacity-60")}>
                        <p className="text-xs font-black uppercase tracking-tight text-foreground">Gold Service</p>
                        <ul className="space-y-1">
                          {['Everything in Standard Service', 'Check and test 12V battery', 'Check transmission fluid', 'Check diff. oil levels (if relevant)', 'Inspect drive belts', 'Clean air filter', 'Check all lights', 'Fully inspect brakes', 'Check exhaust system', 'Check wheel bearings', 'Scan computer / inspect sensors', 'Check clutch operation (if relevant)', 'Check spark plugs', 'Check suspension and steering'].map(item => (
                            <li key={item} className="text-[10px] text-muted flex items-start gap-1"><span className="text-torqued-red mt-0.5">✓</span>{item}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </div>
                )}

                {/* Brake pad rotor machining info — shown when front or rear pads selected */}
                {(selectedServices.includes('brakes_front_pads') || selectedServices.includes('brakes_rear_pads')) &&
                 !selectedServices.includes('brakes_front_rotors') && !selectedServices.includes('brakes_rear_rotors') && (
                  <div className="p-4 bg-amber-500/8 border border-amber-500/25 rounded-xl space-y-2">
                    <div className="flex items-start gap-3">
                      <span className="text-lg shrink-0">🛑</span>
                      <div className="space-y-1.5">
                        <p className="text-sm font-bold text-amber-400">Rotor machining included — here's why it matters</p>
                        <p className="text-[11px] text-muted leading-relaxed">When brake pads wear down, they score grooves into your rotors. Fitting new pads on scored rotors causes uneven contact — leading to brake shudder, reduced stopping power, and pads wearing out faster. Your mechanic will machine (resurface) your rotors as part of this job at no extra charge, restoring a flat surface for the new pads to bed in correctly.</p>
                        <p className="text-[10px] text-amber-400/80 font-bold">✓ Rotor machining cost included in your quote</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Full timing chain replacement — what's included + diagnostic pathway */}
                {selectedServices.includes('timing_chain_full') && (
                  <div className="p-4 bg-card border border-border rounded-xl space-y-2.5">
                    <div className="flex items-start gap-3">
                      <span className="text-lg shrink-0">⛓️</span>
                      <div className="space-y-2">
                        <p className="text-sm font-bold text-foreground">What a full timing chain replacement includes</p>
                        <ul className="text-[11px] text-muted leading-relaxed list-disc pl-4 space-y-0.5">
                          <li>Timing chain(s)</li>
                          <li>Tensioner &amp; chain guides</li>
                          <li>Camshaft &amp; crankshaft sprockets</li>
                          <li>Camshaft &amp; crankshaft oil seals</li>
                          <li>Timing cover gasket &amp; seals</li>
                          <li>Drive / accessory belt</li>
                        </ul>
                        <p className="text-[11px] text-muted leading-relaxed">
                          Timing chains are built to last the life of the engine, so there's no fixed replacement interval — they're renewed when they stretch, rattle on cold start, or throw a timing-related fault. <span className="text-foreground font-semibold">Not sure yours needs doing?</span> A ${''}
                          <button onClick={() => { if (!selectedServices.includes('diag_inspection')) toggleService('diag_inspection'); }} className="underline font-bold text-torqued-red hover:text-red-400">$99 Diagnostic Inspection</button> confirms its condition first — and the fee comes off the job if you go ahead.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Belt water-pump nudge — pump sits behind the cambelt, so doing both together shares labour */}
                {selectedServices.includes('water_pump') && vehicleTimingDrive === 'belt' && !selectedServices.includes('timing') && (
                  <div className="p-4 bg-blue-500/10 border border-blue-500/25 rounded-xl">
                    <div className="flex items-start gap-3">
                      <Info size={16} className="text-blue-400 mt-0.5 shrink-0" />
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-blue-400">Save on labour — do it with your cambelt</p>
                        <p className="text-[11px] text-muted leading-relaxed">On this engine the water pump sits behind the timing belt cover, so most of the labour overlaps with a cambelt replacement. If your cambelt is due, doing both together saves you a second strip-down. Your workshop will advise on the day.</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Water pump recommendation card — shown alongside any timing job (cambelt or full chain) */}
                {waterPumpRecommended && waterPump && (selectedServices.includes('timing') || selectedServices.includes('timing_chain_full')) && (
                  <div className="p-4 bg-orange-500/10 border border-orange-500/30 rounded-xl space-y-3">
                    <div className="flex items-start gap-3">
                      <AlertTriangle size={16} className="text-orange-400 mt-0.5 shrink-0" />
                      <div className="flex-1 space-y-2">
                        <p className="text-sm font-bold text-orange-500">Water Pump & Thermostat Housing strongly recommended</p>
                        <p className="text-[11px] text-muted">The water pump sits behind the same timing cover, so replacing it at the same time avoids a second strip-down and labour charge. Includes pump, thermostat housing, and coolant refill.</p>
                        {timingIntervalKm && (
                          <p className="text-[11px] text-orange-400/90 font-semibold">Manufacturer schedule replaces the water pump alongside the timing service — roughly every {timingIntervalKm.toLocaleString()} km.</p>
                        )}
                        <div className="space-y-1 text-[10px] text-muted border-t border-orange-500/20 pt-2">
                          <div className="flex justify-between"><span>Parts (pump kit + auxiliary belt)</span><span>${waterPump.partsHigh}</span></div>
                          {(waterPump as any).coolantHigh > 0 && <div className="flex justify-between"><span>Coolant refill</span><span>${(waterPump as any).coolantHigh}</span></div>}
                          <div className="flex justify-between"><span>Labour (1 hr extra)</span><span>${waterPump.labourExtra}</span></div>
                        </div>
                        <div className="flex justify-between items-center pt-1">
                          <div className="text-[11px] font-bold text-orange-500">Add-on total: ${waterPump.high}</div>
                          <button
                            onClick={() => setAddWaterPump(v => !v)}
                            className={cn(
                              "px-3 py-1 rounded-lg text-[11px] font-bold transition-all",
                              addWaterPump
                                ? "bg-orange-500 text-white"
                                : "bg-orange-500/20 text-orange-300 hover:bg-orange-500/30"
                            )}
                          >
                            {addWaterPump ? '✓ Added' : 'Add to booking'}
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {(totalPrice > 0 || selectedServices.length > 0) && (
                  <div className="p-4 bg-card rounded-xl border border-border space-y-2">
                    {(() => {
                      // No invented numbers: a service is either priced from real
                      // per-vehicle data, or it's a precise-quote job (workshop
                      // responds within 1 business hour).
                      const hasTH = selectedServices.includes('thermostat_housing');
                      const displayServices = selectedServices.filter(id => id !== 'thermostat_housing');
                      return displayServices.map(id => {
                        const fp = fleetPricesRaw[id];
                        const svc = SERVICES.find(s => s.id === id);
                        if (!svc) return null;
                        const best = cheapestShop ? shopPriceLists[cheapestShop.id] : null;
                        const priceOf = (sid: string) => best?.[sid] ?? fleetPricesRaw[sid]?.high ?? 0;
                        const combinedPrice = !fp ? undefined : id === 'water_pump' && hasTH ? priceOf('water_pump') + priceOf('thermostat_housing') : priceOf(id);
                        return (
                          <div key={id} className="flex justify-between text-xs text-muted">
                            <span>{id === 'water_pump' && hasTH ? 'Water Pump & Thermostat Housing' : serviceDisplayName(id, svc.name)}</span>
                            {combinedPrice
                              ? <span className="tabular-nums">${combinedPrice.toLocaleString()}</span>
                              : <span className="text-amber-500">Precise quote · ~1 business hr</span>}
                          </div>
                        );
                      });
                    })()}
                    {addWaterPump && waterPump && selectedServices.includes('timing') && (
                      <div className="flex justify-between text-xs text-orange-500">
                        <span>Water Pump &amp; Thermostat Housing</span>
                        <span>${(cheapestShop && shopPriceLists[cheapestShop.id]?.['thermostat_housing']) || waterPump.high}</span>
                      </div>
                    )}
                    {evQuoteConcern.trim() && !showUnlistedQuote && (
                      <div className="flex justify-between text-xs text-emerald-500">
                        <span className="truncate mr-2">Custom quote: "{evQuoteConcern.trim().slice(0, 40)}{evQuoteConcern.trim().length > 40 ? '…' : ''}"</span>
                        <button onClick={() => setEvQuoteConcern('')} className="shrink-0 text-muted hover:text-torqued-red">×</button>
                      </div>
                    )}
                    <div className="flex justify-between items-center pt-2 border-t border-border">
                      <span className="text-xs font-bold uppercase text-muted">
                        {selectedQuoteJobs.length > 0 && totalPrice > 0 ? 'Estimated total (priced jobs)' : 'Estimated total'}
                      </span>
                      <span className="text-xl font-bold text-torqued-red tabular-nums">{cheapestShop && !directBookProfile && <span className="text-sm font-semibold text-muted">From </span>}${(cheapestShop ? mechanicPrices[cheapestShop.id] : totalPrice).toLocaleString()}</span>
                    </div>
                    {selectedQuoteJobs.length > 0 && (
                      <div className="flex items-start gap-2 pt-2 mt-1 border-t border-border/60">
                        <Clock size={13} className="text-amber-500 mt-0.5 shrink-0" />
                        <p className="text-[11px] text-muted leading-relaxed">
                          {selectedQuoteJobs.map(id => serviceDisplayName(id, SERVICES.find(s => s.id === id)?.name || id)).join(', ')}
                          {selectedQuoteJobs.length === 1 ? ' needs' : ' need'} a precise quote — your workshop confirms the exact price within <span className="text-foreground font-semibold">1 business hour</span>, before any work starts. You can still book your priced jobs now.
                        </p>
                      </div>
                    )}
                  </div>
                )}
                {isEV && (
                  <div className="mt-6 space-y-4">
                    <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-2xl space-y-2">
                      <p className="text-sm font-bold text-amber-400">Limited Tesla & EV coverage</p>
                      <p className="text-xs text-muted">At this stage, there are a limited number of workshops that provide service for your Tesla. We're sorry about this — we can still request a quote to your chosen mechanic, and we're actively working on expanding our Tesla & Electric Vehicle network.</p>
                    </div>
                    {selectedServices.length === 0 ? (
                      // EV-only: full self-contained quote request flow (mechanic picker + submit)
                      <EVQuoteRequest
                        vehicle={vehicle}
                        rego={rego}
                        realMechanics={realMechanics}
                        customerEmail={customerEmail}
                        customerOwnerId={customerOwnerId}
                        userName={userName}
                        customerCoords={customerCoords}
                        requestLocation={requestLocation}
                        locationAsked={locationAsked}
                        onSubmitted={(job) => {
                          setActiveJobs(prev => [job, ...prev]);
                          setView('dashboard');
                        }}
                      />
                    ) : (
                      // Mixed mode: pre-qualified services selected — collect concern text only.
                      // Auto-submitted as a separate quote job alongside the standard booking.
                      <div className="p-4 bg-card border border-border rounded-xl space-y-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-muted">Anything else to quote? <span className="normal-case text-muted/60 font-normal">(optional)</span></p>
                        <p className="text-[11px] text-muted">We'll send a separate quote request to your chosen workshop for any additional EV work — no extra steps needed.</p>
                        <textarea
                          value={evQuoteConcern}
                          onChange={e => setEvQuoteConcern(e.target.value)}
                          placeholder="e.g. Annual service, battery health check, software update…"
                          rows={3}
                          className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground placeholder:text-muted outline-none focus:border-torqued-red resize-none transition-all"
                        />
                      </div>
                    )}
                  </div>
                )}
                {/* Something else — service search */}
                <div className="space-y-3 p-4 bg-card rounded-xl border border-border">
                  <p className="text-xs font-bold uppercase tracking-wider text-muted">Something else?</p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={customServiceQuery}
                      onChange={e => { setCustomServiceQuery(e.target.value); setCustomSearchDone(false); }}
                      onKeyDown={e => { if (e.key === 'Enter') {
                        const q = customServiceQuery.trim();
                        if (!q) return;
                        setCustomSearchLoading(true); setCustomSearchDone(false); setCustomSearchResults([]);
                        fetch(`/api/services/search?q=${encodeURIComponent(q)}`)
                          .then(r => r.json()).then(d => { setCustomSearchResults(d.results ?? []); setCustomSearchDone(true); })
                          .catch(() => { setCustomSearchResults([]); setCustomSearchDone(true); })
                          .finally(() => setCustomSearchLoading(false));
                      }}}
                      placeholder="e.g. AC regas, coolant flush, battery…"
                      className="flex-1 bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground outline-none focus:border-torqued-red/40"
                    />
                    <button
                      onClick={() => {
                        const q = customServiceQuery.trim();
                        if (!q) return;
                        setCustomSearchLoading(true); setCustomSearchDone(false); setCustomSearchResults([]);
                        fetch(`/api/services/search?q=${encodeURIComponent(q)}`)
                          .then(r => r.json()).then(d => { setCustomSearchResults(d.results ?? []); setCustomSearchDone(true); })
                          .catch(() => { setCustomSearchResults([]); setCustomSearchDone(true); })
                          .finally(() => setCustomSearchLoading(false));
                      }}
                      disabled={!customServiceQuery.trim() || customSearchLoading}
                      className="px-4 py-2 bg-torqued-red text-white text-sm font-bold rounded-lg disabled:opacity-40"
                    >
                      {customSearchLoading ? '…' : 'Search'}
                    </button>
                  </div>
                  {customSearchDone && customSearchResults.length === 0 && customServiceQuery.trim() && (
                    <div className="space-y-2">
                      <p className="text-xs text-muted">No fixed pricing for "{customServiceQuery.trim()}" — add it and your workshop will quote it.</p>
                      <button
                        onClick={() => {
                          const q = customServiceQuery.trim();
                          if (!q) return;
                          if (!selectedServices.includes('diag_inspection')) toggleService('diag_inspection');
                          setDiagnosticComment(prev => prev.includes(q) ? prev : `Requested: ${q}${prev ? '\n' + prev : ''}`);
                          setCustomServiceQuery('');
                          setCustomSearchDone(false);
                          setCustomSearchResults([]);
                        }}
                        className="w-full px-4 py-2 bg-torqued-red text-white text-sm font-bold rounded-lg"
                      >
                        + Add "{customServiceQuery.trim()}" to my booking
                      </button>
                    </div>
                  )}
                  {customSearchDone && customSearchResults.length > 0 && (
                    <div className="space-y-2">
                      {customSearchResults.map((r, idx) => {
                        const isSelected = selectedServices.includes(r.id);
                        return (
                          <button
                            key={`${r.id}-${idx}`}
                            type="button"
                            onClick={() => toggleService(r.id)}
                            className={cn(
                              "w-full flex justify-between items-center px-3 py-2 rounded-lg text-sm border transition-all cursor-pointer",
                              isSelected
                                ? "border-torqued-red bg-torqued-red/10 text-torqued-red"
                                : "border-border bg-card text-foreground hover:border-torqued-red/40 hover:bg-background"
                            )}
                          >
                            <span className="font-medium">{r.name}</span>
                            <span className="text-xs opacity-60 flex items-center gap-1.5">
                              {isSelected && <span className="font-bold">✓ Added</span>}
                              {!isSelected && r.indicativePrice > 0 && `from $${r.indicativePrice}`}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {!(isEV && selectedServices.length === 0) && (
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-muted">
                      {selectedServices.includes('diag_inspection') ? 'Describe your concern *' : 'Additional Notes'}
                    </label>
                    <textarea
                      value={diagnosticComment}
                      onChange={e => setDiagnosticComment(e.target.value)}
                      className={cn(
                        "w-full bg-background border rounded-xl px-4 py-3 outline-none focus:bg-card transition-all min-h-[100px] text-foreground",
                        selectedServices.includes('diag_inspection') && !diagHasConcern
                          ? "border-torqued-red/60 focus:border-torqued-red"
                          : "border-border focus:border-torqued-red/30"
                      )}
                      placeholder={selectedServices.includes('diag_inspection')
                        ? `What is your ${[vehicle?.make, vehicle?.model].filter(Boolean).join(' ') || 'vehicle'} doing? When does it happen — cold starts, braking, at speed? Any noises, smells or leaks?`
                        : 'Anything else we should know?'}
                    />
                    {selectedServices.includes('diag_inspection') && !diagHasConcern && (
                      <p className="text-xs text-torqued-red">Tell us what's wrong, pick a warning light or add a fault code. Your mechanic reads this before the inspection.</p>
                    )}
                    {selectedServices.includes('diag_inspection') && (
                      <div className="pt-2">
                        <ConcernAdvisor concern={diagnosticComment} lights={diagLights} setLights={setDiagLights} codes={diagCodes} setCodes={setDiagCodes}
                          vehicle={vehicle ? { make: vehicle.make, model: vehicle.model, year: vehicle.year, variant: vehicle.variant } : null} mileage={mileage} ownerId={customerOwnerId} />
                      </div>
                    )}
                  </div>
                )}
                {!(isEV && selectedServices.length === 0) && (
                  <div className="flex gap-4">
                    <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
                    <Button className="flex-1 bg-torqued-red" onClick={() => { lookupFleetQuote(); setStep(3); }}
                      disabled={selectedServices.length === 0 || (selectedServices.includes('diag_inspection') && !diagHasConcern)}>
                      Continue →
                    </Button>
                  </div>
                )}
                {isEV && selectedServices.length === 0 && (
                  <Button variant="outline" onClick={() => setStep(1)}>← Back</Button>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-wider text-muted">Describe the issue</label>
                  <textarea
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 outline-none focus:bg-card focus:border-torqued-red/30 transition-all min-h-[120px] text-foreground"
                    placeholder="E.g. Squeaking when braking, engine light is on..."
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <label className="text-xs font-bold uppercase tracking-wider text-muted">Fault Code (Optional)</label>
                    <div className="flex items-center gap-1 text-[10px] font-bold text-torqued-red uppercase bg-torqued-red/10 px-2 py-0.5 rounded">
                      <Lock size={10} /> Torqued Pro
                    </div>
                  </div>
                  <Input
                    placeholder="E.G. P0301"
                    value={faultCode}
                    onChange={(e) => setFaultCode(e.target.value)}
                    className="bg-background border-border text-foreground"
                  />
                  {aiTranslation && (
                    <motion.div
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="p-3 bg-card border border-border text-foreground rounded-xl text-xs leading-relaxed"
                    >
                      <div className="flex items-center gap-2 mb-1 text-torqued-red font-bold uppercase tracking-widest text-[10px]">
                        <Info size={12} /> Auto Interpretation
                      </div>
                      {aiTranslation}
                    </motion.div>
                  )}
                </div>
                <div className="flex gap-4">
                  <Button variant="outline" onClick={() => setStep(1)}>Back</Button>
                  <Button className="flex-1 bg-torqued-red" onClick={() => {
                    if (!faultCode) {
                      setIsDiagnosticMode(true);
                    } else {
                      lookupFleetQuote(); setStep(3);
                    }
                  }}>Continue →</Button>
                </div>
              </div>
            )}

            {isDiagnosticMode && !isDiagnosticSimulatedComplete && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
              >
                <Card className="max-w-md w-full p-8 space-y-6 overflow-hidden relative border-border bg-background">
                   <button 
                    onClick={() => setIsDiagnosticMode(false)}
                    className="absolute top-4 right-4 text-muted hover:text-white transition-colors"
                   >
                     ✕
                   </button>
                   <div className="space-y-2">
                     <div className="w-12 h-12 bg-torqued-red/10 rounded-full flex items-center justify-center">
                        <Wrench size={24} className="text-torqued-red" />
                     </div>
                     <h3 className="text-3xl font-bold tracking-tight text-white">Diagnostic Needed</h3>
                     <p className="text-muted">Since there's no fault code, we need a physical inspection to quote accurately.</p>
                   </div>

                   <div className="space-y-4 pt-4">
                      {[
                        { step: 1, text: "Book a diagnostic appointment ($99 set fee)." },
                        { step: 2, text: "Visit your mechanic for a 45min inspection." },
                        { step: 3, text: "Your mechanic will generate a quote within seconds of diagnosing the problem." },
                        { step: 4, text: "Receive and compare your quote to market averages." },
                        { step: 5, text: "Book your repair with Torqued simplicity." }
                      ].map(s => (
                        <div key={s.step} className="flex gap-4 items-start text-white">
                          <div className="w-6 h-6 rounded-full bg-torqued-red text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {s.step}
                          </div>
                          <p className="text-sm font-medium leading-snug">{s.text}</p>
                        </div>
                      ))}
                   </div>

                   <div className="space-y-2 pt-2 text-left">
                      <label className="text-[10px] font-black uppercase tracking-widest text-white/50">What are you experiencing? (optional)</label>
                      <textarea
                        value={diagnosticComment}
                        onChange={(e) => setDiagnosticComment(e.target.value)}
                        rows={3}
                        placeholder="E.g. Grinding noise when braking, judder at 80km/h, warning light on dash…"
                        className="w-full bg-card border border-border rounded-xl px-3 py-2 text-sm text-white placeholder:text-muted/70 resize-none focus:outline-none focus:border-torqued-red"
                      />
                      <p className="text-[11px] text-muted">Your mechanic sees this before diagnosing.</p>
                   </div>

                   <div className="pt-2">
                      <Button fullWidth size="lg" className="bg-torqued-red text-white hover:bg-red-700" onClick={() => {
                        setIsDiagnosticMode(false);
                        setSelectedServices(['diag_inspection']);
                        setStep(3); // Find a mechanic, then pay — quote comes after inspection
                      }}>Book Diagnostic Appointment →</Button>
                   </div>
                </Card>
              </motion.div>
            )}
          </motion.div>
        );

      case 3:
        return (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-8"
          >
            <div className="flex items-center gap-4">
              <button onClick={() => setStep(2)} className="p-2 hover:bg-card rounded-full transition-all">
                <ArrowLeft size={24} />
              </button>
              <div className="space-y-1">
                <h2 className="text-3xl sm:text-4xl md:text-5xl tracking-tighter">Step 3: Your Location</h2>
                <p className="text-sm sm:text-base text-muted">Find mechanics near you.</p>
              </div>
            </div>

            <div className="space-y-6">
              <Input 
                label="Suburb or Postcode"
                placeholder="E.g. South Auckland"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                icon={<MapPin size={20} />}
                className="bg-card border-border"
              />
              
              <div className="space-y-2">
                <label className="text-xs font-bold uppercase tracking-wider text-muted">Search Radius</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {['5km', '10km', '25km', 'Any'].map(r => (
                    <button
                      key={r}
                      onClick={() => setRadius(r)}
                      className={cn(
                        "py-3 rounded-xl border font-bold text-sm transition-all",
                        radius === r ? "border-torqued-red bg-torqued-red text-white" : "border-border bg-card text-foreground hover:bg-background"
                      )}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {fleetQuoteState === 'fallback' ? (() => {
                const greetName = (userName || returningCustomerName || '').split(' ')[0] || 'there';
                const makeModel = carjamVehicle
                  ? `${carjamVehicle.make} ${carjamVehicle.model}`
                  : `${vehicle?.make ?? ''} ${vehicle?.model ?? ''}`.trim() || 'your vehicle';
                const low = fleetQuoteRange?.low ?? 150;
                const high = fleetQuoteRange?.high ?? 2500;
                const hasRange = low !== 150 || high !== 2500;
                return (
                  <Card className="p-6 sm:p-8 bg-card border-border text-foreground space-y-5 shadow-xl">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-[10px] font-bold uppercase tracking-widest">
                        <Info size={10} /> Indicative estimate · Confirmed quote coming
                      </span>
                    </div>
                    <div className="space-y-1">
                      <p className="text-muted text-[10px] font-bold uppercase tracking-widest">Estimated Price Range</p>
                      <h3 className="text-4xl sm:text-5xl text-torqued-red tracking-tighter font-black">${low} – ${high}</h3>
                      {!hasRange && (
                        <p className="text-xs text-muted italic">varies significantly by vehicle</p>
                      )}
                    </div>
                    <p className="text-sm text-foreground/80 leading-relaxed border-t border-border pt-4">
                      Hi {greetName}, we don't have exact pricing for your {makeModel} yet.
                      Based on similar vehicles, this job typically costs <span className="font-bold text-foreground">${low}–${high}</span>.
                      We're crunching the exact numbers — you'll get a confirmed quote by email within 2 hours.
                    </p>
                  </Card>
                );
              })() : fleetQuoteState === 'instant' && fleetQuoteRange ? (
                <Card className="p-8 bg-card border-border text-foreground space-y-6 shadow-xl">
                  <div className="flex items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-torqued-red/10 border border-torqued-red/20 text-torqued-red text-[10px] font-bold uppercase tracking-widest">
                      <Info size={10} /> Indicative estimate
                    </span>
                  </div>
                  <div className="flex justify-between items-end">
                    <div className="space-y-1">
                      <p className="text-muted text-[10px] font-bold uppercase tracking-widest">Estimated Price Range</p>
                      <h3 className="text-4xl sm:text-5xl text-torqued-red tracking-tighter font-black">${fleetQuoteRange.low.toLocaleString()} – ${fleetQuoteRange.high.toLocaleString()}</h3>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-muted uppercase font-bold tracking-widest">Fleet data</p>
                    </div>
                  </div>
                  <div className="border-t border-border pt-4 space-y-1">
                    {fleetShopFee && fleetShopFee > 0 && (
                      <p className="text-[10px] text-muted">Includes ${fleetShopFee} workshop fee (freight, sundries & consumables).</p>
                    )}
                    <p className="text-xs text-muted italic">*Final price confirmed by your matched mechanic before work begins.</p>
                  </div>
                </Card>
              ) : (
                <Card className="p-8 bg-card border-border text-foreground space-y-6 shadow-xl">
                  <div className="flex justify-between items-end">
                    <div className="space-y-1">
                      <p className="text-muted text-[10px] font-bold uppercase tracking-widest">Estimated Price Range</p>
                      <h3 className="text-4xl sm:text-5xl text-torqued-red tracking-tighter font-black">${Math.floor(totalPrice * 0.9)} – ${Math.ceil(totalPrice * 1.2)}</h3>
                    </div>
                    <div className="text-right">
                      <p className="text-[10px] text-muted uppercase font-bold tracking-widest">Market data</p>
                    </div>
                  </div>
                  <p className="text-xs text-muted italic border-t border-border pt-4">
                    *Final price confirmed by your matched mechanic before work begins.
                  </p>
                </Card>
              )}

              <Button fullWidth size="lg" className="h-16 text-lg rounded-2xl bg-torqued-red text-white shadow-xl shadow-torqued-red/10" onClick={() => setStep(4)}>Match Me with a Mechanic →</Button>
            </div>
          </motion.div>
        );

      case 4: {
        // Direct-booking link: the useEffect above fires after this renders, so
        // without this guard the full mechanic list (competitors included) would
        // flash for a frame before jumping to step 5. Render a spinner instead.
        if (directBookConfirmed && directBookProfile) {
          return (
            <div className="flex items-center justify-center h-64">
              <div className="w-8 h-8 border-4 border-border border-t-torqued-red rounded-full animate-spin" />
            </div>
          );
        }
        // Workshops without a WoF Authority can be excluded from WoF jobs by an admin.
        const needsWof = selectedServices.includes('wof');
        const wofFiltered = needsWof
          ? mechanicsByDistance.filter(m => !(m as any).wofDisabled)
          : mechanicsByDistance;
        const visibleMechanics = customerCoords
          ? wofFiltered.filter(m => !m.latitude || !m.longitude || m.distance <= 100)
          : wofFiltered;
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-8"
          >
            <div className="flex items-center gap-4">
              <button onClick={() => setStep(3)} className="p-2 hover:bg-card rounded-full transition-all">
                <ArrowLeft size={24} />
              </button>
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                {mechanicsLoading ? 'Finding Mechanics…' : `${visibleMechanics.length} Mechanic${visibleMechanics.length !== 1 ? 's' : ''} Found`}
              </h2>
            </div>

            <div className="bg-torqued-red/5 p-4 sm:p-6 rounded-2xl border border-torqued-red/10 flex items-start gap-4">
              <div className="bg-torqued-red text-white p-2 rounded-xl shadow-lg shrink-0">
                <Wrench size={18} />
              </div>
              <p className="text-xs font-medium leading-relaxed text-foreground">
                <span className="font-black text-torqued-red uppercase tracking-widest text-[10px] block mb-1">Smart Match</span>
                Based on your {vehicle?.year} {vehicle?.make}, we've prioritised mechanics with {
                  vehicle?.make === 'Tesla' ? 'EV and Technology specialist' : 
                  (vehicle?.make === 'Volkswagen' || vehicle?.make === 'Audi' || vehicle?.make === 'BMW') ? 'European vehicle expertise' :
                  'General maintenance and multi-brand'
                } experience.
              </p>
            </div>

            <div className="space-y-4">
              {mechanicsLoading && (
                <div className="flex items-center justify-center h-32">
                  <div className="w-8 h-8 border-4 border-border border-t-torqued-red rounded-full animate-spin" />
                </div>
              )}
              {!mechanicsLoading && !customerCoords && (
                <Card className="p-4 bg-card border-border flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-bold flex items-center gap-1.5"><MapPin size={14} className="text-torqued-red" /> Find workshops near you</p>
                    <p className="text-xs text-muted mt-0.5">{locationAsked ? 'Location unavailable — showing all workshops.' : 'Allow location to see the closest mechanics within 100 km.'}</p>
                  </div>
                  {!locationAsked && <Button size="sm" className="bg-torqued-red text-white shrink-0" onClick={requestLocation}>Use my location</Button>}
                </Card>
              )}
              {!mechanicsLoading && visibleMechanics.length === 0 && (
                <Card className="p-8 text-center bg-card border-border">
                  <div className="w-12 h-12 mx-auto rounded-2xl bg-torqued-red/10 flex items-center justify-center text-torqued-red mb-3"><MapPin size={20} /></div>
                  <p className="text-sm font-bold">Coming soon to your area</p>
                  <p className="text-xs text-muted mt-1">{customerCoords ? 'No Torqued workshops within 100 km yet.' : 'We\'re onboarding trusted local mechanics.'} We\'ll notify you the moment one is available nearby.</p>
                </Card>
              )}
              {!mechanicsLoading && visibleMechanics
                .map((mechanic, idx) => (
                <motion.div
                  key={mechanic.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                >
                  <Card className="p-5 sm:p-6 space-y-5 relative bg-card border-border rounded-3xl hover:border-torqued-red/30 transition-colors group/card">
                    <div className="flex flex-col sm:flex-row gap-6">
                      <div className="flex gap-4 flex-1 min-w-0">
                        <div className="relative">
                          <img src={mechanic.logo} alt={mechanic.name} className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl object-cover ring-1 ring-border" />
                        </div>
                        <div className="flex-1 min-w-0 space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-lg sm:text-xl leading-tight font-bold normal-case tracking-tight truncate">{mechanic.name}</h3>
                            {mechanic.isFeatured && <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md border bg-torqued-red/10 text-torqued-red border-torqued-red/30"><Star size={11} className="fill-current" /> Trusted match</span>}
                          </div>
                          {customerCoords && mechanic.latitude && mechanic.longitude && mechanic.distance < 900 && (
                            <div className="flex items-center gap-1.5 text-xs text-muted font-medium">
                              <MapPin size={12} className="text-torqued-red" />
                              <span>{mechanic.distance.toFixed(1)} km away</span>
                            </div>
                          )}
                          <div className="flex items-center gap-1.5 text-sm">
                            <Star size={13} className="text-yellow-400 fill-current" />
                            <span className="font-semibold">{mechanic.rating}</span>
                            <span className="text-muted">({mechanic.reviews} review{mechanic.reviews === 1 ? '' : 's'})</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex sm:flex-col justify-between sm:justify-center items-center sm:items-end gap-1.5 border-t sm:border-t-0 border-border pt-4 sm:pt-0 shrink-0">
                        <p className="text-xs font-semibold text-muted whitespace-nowrap">Estimated quote</p>
                        <p className="text-2xl font-bold text-torqued-red tabular-nums whitespace-nowrap">${(mechanicPrices[mechanic.id] ?? totalPrice).toLocaleString()}</p>
                        {mechanic.labourRate ? (
                          <p className="text-xs text-muted whitespace-nowrap">Labour ${mechanic.labourRate}/hr</p>
                        ) : null}
                      </div>
                    </div>

                    {mechanic.address && (
                      <a 
                        href={mechanic.mapsUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="flex items-center gap-3 px-4 py-3 bg-background border border-border rounded-2xl hover:border-torqued-red/30 transition-colors group/loc"
                      >
                        <MapPin size={18} className="text-muted group-hover/loc:text-torqued-red shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-foreground truncate">{mechanic.address}</p>
                          <p className="text-xs text-muted">Open in Maps</p>
                        </div>
                        <ChevronRight size={18} className="text-muted group-hover/loc:text-torqued-red transition-all" />
                      </a>
                    )}
                    
                    {expandedMechanicId === mechanic.id && (
                      <div className="p-4 bg-background border border-border rounded-2xl space-y-3">
                        {mechanicDetails[mechanic.id]?.loading ? (
                          <p className="text-xs text-muted">Loading workshop details…</p>
                        ) : (
                          <>
                            {mechanicDetails[mechanic.id]?.bio && (
                              <p className="text-sm text-foreground leading-relaxed">{mechanicDetails[mechanic.id]?.bio}</p>
                            )}
                            <div className="grid sm:grid-cols-2 gap-3">
                              <div>
                                <p className="text-xs font-semibold text-muted mb-1">Hours</p>
                                {mechanicDetails[mechanic.id]?.slots?.length ? (
                                  <ul className="text-xs text-foreground space-y-0.5">
                                    {mechanicDetails[mechanic.id]!.slots.map(s => (
                                      <li key={s.day_of_week + s.start_time}>{DAY_NAMES[s.day_of_week]}: {formatHour(s.start_time)} – {formatHour(s.end_time)}</li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="text-xs text-muted">Hours not listed</p>
                                )}
                              </div>
                              <div>
                                <p className="text-xs font-semibold text-muted mb-1">Phone</p>
                                <p className="text-xs text-foreground">{mechanicDetails[mechanic.id]?.phone || 'Not listed'}</p>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    <div className="flex flex-col sm:flex-row items-center justify-between pt-4 border-t border-border gap-4">
                      <div className="flex items-center gap-2 w-full sm:w-auto text-sm">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full shrink-0" />
                        <span className="text-muted">Next available <span className="font-semibold text-foreground">{String(mechanic.nextAvailable || '').replace(/^./, c => c.toLowerCase())}</span></span>
                      </div>
                      <div className="flex gap-2 w-full sm:w-auto">
                        <Button variant="outline" size="sm" className="flex-1 sm:flex-initial border-border text-foreground hover:bg-background h-10 px-5 text-sm" onClick={() => toggleMechanicDetails(mechanic.id)}>{expandedMechanicId === mechanic.id ? 'Hide details' : 'Learn more'}</Button>
                        <Button size="sm" className="flex-[2] sm:flex-initial bg-torqued-red hover:bg-red-700 text-white h-10 px-6 text-sm" onClick={() => chooseMechanic(mechanic)}>{selectedServices.includes('diag_inspection') ? 'Book diagnostic' : 'Choose & pick a time'}</Button>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>

            {isDiagnosticSimulatedComplete && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-background/95 backdrop-blur-md"
              >
                <div className="max-w-xl w-full space-y-8 text-center text-white">
                   <div className="space-y-4">
                      <div className="w-20 h-20 bg-torqued-red rounded-full flex items-center justify-center mx-auto animate-pulse">
                         <CheckCircle2 size={40} />
                      </div>
                      <h2 className="text-5xl font-bold">Your Quote is Ready!</h2>
                      <p className="text-muted text-lg">Your diagnostic was successful. We've matched the fault to a specific major repair.</p>
                   </div>

                   <Card className="p-8 bg-background text-white text-left space-y-6 border border-border shadow-2xl">
                      <div className="flex justify-between items-start">
                         <div>
                            <h4 className="text-xs font-bold uppercase tracking-widest text-muted">Diagnosed Problem</h4>
                            <p className="text-xl font-bold">DQ400e Hybrid Mechatronics Unit Failure</p>
                            <p className="text-xs text-muted mt-1">Requires unit replacement & system recalibration</p>
                         </div>
                         <div className="px-3 py-1 bg-torqued-red text-white text-[10px] font-bold uppercase rounded">
                            Verified Fix
                         </div>
                      </div>

                      <div className="space-y-3">
                        <div className="p-4 bg-red-50 rounded-xl border border-torqued-red/10 flex items-center justify-between">
                           <div>
                              <p className="text-[10px] font-bold uppercase text-torqued-red">Repair Estimate</p>
                              <p className="text-3xl font-bold">$6,997.00</p>
                           </div>
                           <div className="text-right">
                              <p className="text-[10px] font-bold uppercase text-muted">Comparison</p>
                              <p className="text-xs font-bold text-torqued-red inline-flex items-center gap-1">
                                <AlertTriangle size={12} /> Fair Market Price
                              </p>
                              <p className="text-[9px] text-muted leading-none">High-value specialized hybrid component</p>
                           </div>
                        </div>
                        
                        <div className="bg-card p-4 rounded-xl border border-border/50">
                           <div className="flex justify-between text-xs mb-2">
                             <span className="text-muted">DQ400e Mechatronics Unit</span>
                             <span className="font-bold">$5,297.00</span>
                           </div>
                           <div className="flex justify-between text-xs mb-2">
                             <span className="text-muted">Import Fees & Customs</span>
                             <span className="font-bold">$1,000.00</span>
                           </div>
                           <div className="flex justify-between text-xs mb-2">
                             <span className="text-muted">Express Freight (Germany)</span>
                             <span className="font-bold">$100.00</span>
                           </div>
                           <div className="flex justify-between text-xs">
                             <span className="text-muted">Specialized Labour (4 Hours)</span>
                             <span className="font-bold">$600.00</span>
                           </div>
                        </div>
                      </div>

                      <div className="p-4 bg-emerald-50 rounded-xl border border-emerald-200 space-y-4">
                         <div className="flex items-center gap-4">
                            <div className="bg-emerald-500 text-white p-2 rounded-lg">
                               <Info size={20} />
                            </div>
                            <div className="flex-1">
                               <p className="text-sm font-bold text-emerald-900 leading-tight">Got Provident MBI?</p>
                               <p className="text-xs text-emerald-700">Mechatronic units are typically covered.</p>
                            </div>
                         </div>
                         
                         <div className="grid grid-cols-2 gap-2">
                           <button 
                            onClick={() => {
                              setHasMBI(true);
                              setMbiStatus('pre-approved');
                            }}
                            className={cn(
                              "p-2 rounded-lg text-[10px] font-bold uppercase tracking-wider text-center transition-all",
                              mbiStatus === 'pre-approved' ? "bg-emerald-600 text-white" : "bg-card border border-border text-muted"
                            )}
                           >
                              Pre-Approved
                           </button>
                           <button 
                            onClick={() => {
                              setHasMBI(true);
                              setMbiStatus('not-claimed');
                            }}
                            className={cn(
                              "p-2 rounded-lg text-[10px] font-bold uppercase tracking-wider text-center transition-all",
                              mbiStatus === 'not-claimed' ? "bg-emerald-600 text-white" : "bg-card border border-border text-muted"
                            )}
                           >
                              No Claim Yet
                           </button>
                         </div>
                      </div>

                      <div className="space-y-3">
                         <p className="text-xs text-muted leading-relaxed italic">"Torqued simplicity - finance and book online, we will save the service history for next time."</p>
                         <Button fullWidth size="lg" onClick={() => {
                            setSelectedServices(['mechatronics_replace']);
                            if (selectedMechanic) {
                              setSelectedMechanic({ ...selectedMechanic, estimatedPrice: 6997 });
                            }
                            setIsRepairFromDiagnostic(true);
                            setIsDiagnosticSimulatedComplete(false);
                            setStep(5); // Proceed to scheduling the actual repair
                         }}>Proceed with Repair →</Button>
                         <Button variant="outline" fullWidth onClick={() => {
                            setIsDiagnosticSimulatedComplete(false);
                            setStep(1); // For demo, let them reset or go back
                         }}>Decline Quote</Button>
                      </div>
                   </Card>
                </div>
              </motion.div>
            )}
          </motion.div>
        );
      }

      case 5:
        return (
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-8"
          >
            <div className="flex items-center gap-4">
              <button onClick={() => setStep(4)} className="p-2 hover:bg-card rounded-full transition-all">
                <ArrowLeft size={24} />
              </button>
              <div className="space-y-1">
                <h2 className="text-3xl sm:text-4xl md:text-5xl tracking-tighter">Step 5: When works?</h2>
                <p className="text-sm sm:text-base text-muted">Select drop-off for {selectedMechanic?.name}.</p>
              </div>
            </div>

            <div className="font-raleway grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_340px] gap-6 lg:gap-8 items-start">
              <div className="rounded-3xl border border-border bg-card p-5 sm:p-6 space-y-6">
                <div className="space-y-1">
                  <p className="text-lg font-bold text-foreground normal-case">When suits you to drop off your {vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model}` : 'car'}{vehicle?.rego ? ` (${String(vehicle.rego).toUpperCase()})` : ''}?</p>
                  <p className="text-sm text-muted">Times are {selectedMechanic?.name || 'the workshop'}'s opening hours. We'll show when it should be ready.</p>
                </div>
                {bookSlots && bookSlots.days.length > 0 ? renderSlotPicker({
                  slots: bookSlots, dayIso: selectedDate, value: selectedDate && selectedTime ? `${selectedDate}T${selectedTime}` : '',
                  onDay: iso => {
                    setSelectedDate(iso);
                    const d = bookSlots.days.find(x => x.date === iso);
                    if (d && !d.times.includes(selectedTime)) setSelectedTime(d.times.find(x => x >= '09:00') || d.times[0]);
                  },
                  onPick: v => { setSelectedDate(v.slice(0, 10)); setSelectedTime(v.slice(11, 16)); },
                }) : (
                  <p className="text-sm text-muted">
                    {!bookSlots && !bookSlotsErr ? `Checking ${selectedMechanic?.name || 'the workshop'}'s availability…` : "No online times are showing right now — we'll confirm a drop-off time with you after booking."}
                  </p>
                )}
                <Button fullWidth size="lg" className="h-14 rounded-2xl bg-torqued-red text-white shadow-lg shadow-torqued-red/20 flex flex-col gap-0.5 normal-case" onClick={() => setStep(6)}>
                  <span className="text-base font-bold">Accept &amp; Pay →</span>
                  {bookSlots?.days?.length && selectedDate ? <span className="text-xs font-semibold opacity-90">Drop off {dayParts(selectedDate).wd} {dayParts(selectedDate).day} {dayParts(selectedDate).mon}, {fmtClock(selectedTime)}</span> : null}
                </Button>
              </div>

              <aside className="space-y-4">
                <div className="rounded-3xl border border-border bg-card p-5 space-y-1 text-sm">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Your workshop</p>
                  <p className="text-base font-bold text-foreground normal-case">{selectedMechanic?.name}</p>
                  {(selectedMechanic?.address || selectedMechanic?.suburb) && <p className="text-muted">{selectedMechanic?.address || selectedMechanic?.suburb}</p>}
                  {selectedMechanic?.phone && <p><a href={`tel:${String(selectedMechanic.phone).replace(/[^\d+]/g, '')}`} className="text-muted underline underline-offset-2 hover:text-foreground">{selectedMechanic.phone}</a></p>}
                </div>
                <div className="rounded-3xl border border-border bg-card p-5 space-y-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">What happens next</p>
                  <ol className="space-y-3 text-sm text-foreground">
                    {[
                      'Pay to lock in your drop-off time. You can reschedule or cancel later from My Garage.',
                      'Drop your car and keys at the workshop at your chosen time.',
                      "We'll email you when it's ready to collect.",
                    ].map((t, n) => (
                      <li key={n} className="flex gap-3">
                        <span className="w-6 h-6 rounded-full bg-torqued-red/10 text-torqued-red text-xs font-bold flex items-center justify-center shrink-0">{n + 1}</span>
                        <span className="leading-relaxed">{t}</span>
                      </li>
                    ))}
                  </ol>
                </div>
              </aside>
            </div>
          </motion.div>
        );

      case 6: {
        const totalJobHours = (() => {
          let h = 0;
          for (const id of selectedServices) {
            const fp = fleetPricesRaw[id];
            if (fp?.labourHours) h += parseFloat(fp.labourHours) || 0;
          }
          if (addWaterPump && selectedServices.includes('timing')) h += 0.5;
          return h;
        })();
        const isComplexJob = totalJobHours >= 3;
        const mechanicClosingTime = '5:30 PM';
        const mechanicOpeningTime = '8:00 AM';
        // Scheduling: complex (3+ hrs) drop off by 9am → ready 4–5pm same day
        //             simple (< 3hrs) drop off by 12pm → ready by close of business
        const dropOffDeadline = isComplexJob ? '9:00 AM' : '12:00 PM';
        const samePickupWindow = isComplexJob ? '4:00 PM – 5:00 PM' : mechanicClosingTime;
        const nextBizDay = (() => {
          const d = new Date(selectedDate + 'T00:00:00');
          const dow = d.getDay();
          d.setDate(d.getDate() + (dow === 5 ? 3 : dow === 6 ? 2 : 1));
          return d.toLocaleDateString('en-NZ', { weekday: 'long', day: 'numeric', month: 'long' });
        })();
        return (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="space-y-8"
          >
            <div className="flex items-center gap-4">
              <button onClick={() => setStep(5)} className="p-2 hover:bg-card rounded-full transition-all">
                <ArrowLeft size={24} />
              </button>
              <div className="space-y-1">
                <h2 className="text-3xl sm:text-4xl md:text-5xl tracking-tighter">Finalise Booking</h2>
                <p className="text-sm sm:text-base text-muted">{onlineReady ? `Drop off ${dayParts(selectedDate).long} at ${fmtClock(selectedTime)}.` : `Drop off by ${dropOffDeadline} on ${selectedDate}.`}</p>
              </div>
            </div>

            <div className="space-y-8">
              <Card className="p-5 sm:p-8 bg-card border-border rounded-3xl space-y-6">
                <div className="flex justify-between items-center gap-4 border-b border-border pb-5">
                  <span className="text-sm font-semibold text-muted">Vehicle</span>
                  <span className="text-base sm:text-lg font-bold text-foreground text-right">{vehicle?.year} {vehicle?.make} {vehicle?.model}{vehicle?.rego ? <span className="text-muted font-semibold"> · {String(vehicle.rego).toUpperCase()}</span> : null}</span>
                </div>
                
                <div className="space-y-4">
                  <span className="text-sm font-semibold text-muted block">Job breakdown</span>
                  {selectedServices.filter(id => !(id === 'thermostat_housing' && selectedServices.includes('water_pump'))).map(id => {
                    const service = SERVICES.find(s => s.id === id);
                    if (!service) return null;
                    const isTransmission = id === 'transmission';
                    const matchedPkg = mechanicPackages.find((p: any) => isTransmission ? p.pkg_type === 'transmission' : p.pkg_type === 'standard');
                    const displayPrice = matchedPkg ? (matchedPkg.calculatedPrice || matchedPkg.price) : priceFor(id);
                    return (
                      <div key={id} className="space-y-3 bg-background/50 p-4 rounded-2xl border border-border">
                        <div className="flex justify-between items-center text-foreground">
                          <span className="text-sm font-semibold">{matchedPkg ? matchedPkg.name : serviceDisplayName(id, service.name)}</span>
                          <span className="text-sm font-semibold">{displayPrice > 0 ? `$${displayPrice}` : <span className="text-amber-500 text-xs font-semibold">Precise quote · ~1 business hr</span>}</span>
                        </div>
                        {displayPrice === 0 && !matchedPkg && isQuoteJob(id) && (
                          <p className="text-[11px] text-muted leading-relaxed border-t border-border/50 pt-3">
                            No fixed menu price for this job on your vehicle. Your workshop reviews it and sends a precise, itemised quote within <span className="text-foreground font-semibold">1 business hour</span> — you approve it before any work begins. Nothing is charged for this line today.
                          </p>
                        )}
                        {matchedPkg ? (
                          <div className="border-t border-border/50 pt-3 space-y-1.5">
                            {matchedPkg.base_fee != null && (
                              <div className="flex justify-between text-xs text-muted">
                                <span>Labour / base</span><span>${matchedPkg.base_fee}</span>
                              </div>
                            )}
                            {matchedPkg.pkg_type === 'standard' && matchedPkg.oil_cost_per_l != null && (
                              <div className="flex justify-between text-xs text-muted">
                                <span>{matchedPkg.vehicleOilCapacity ?? matchedPkg.oil_litres ?? '?'}L {matchedPkg.oil_grade || 'oil'} @${matchedPkg.oil_cost_per_l}/L{matchedPkg.vehicleOilCapacity ? ' (vehicle spec)' : ''}</span>
                                <span>${((matchedPkg.vehicleOilCapacity ?? matchedPkg.oil_litres ?? 0) * matchedPkg.oil_cost_per_l).toFixed(2)}</span>
                              </div>
                            )}
                            {matchedPkg.filter_cost != null && matchedPkg.pkg_type === 'standard' && (
                              <div className="flex justify-between text-xs text-muted">
                                <span>Oil filter</span><span>${matchedPkg.filter_cost}</span>
                              </div>
                            )}
                            {matchedPkg.pkg_type === 'transmission' && matchedPkg.trans_oil_cost_per_l != null && (
                              <div className="flex justify-between text-xs text-muted">
                                <span>{matchedPkg.trans_oil_litres ?? '?'}L trans fluid @${matchedPkg.trans_oil_cost_per_l}/L</span>
                                <span>${((matchedPkg.trans_oil_litres ?? 0) * matchedPkg.trans_oil_cost_per_l).toFixed(2)}</span>
                              </div>
                            )}
                            {matchedPkg.freight != null && <div className="flex justify-between text-xs text-muted"><span>Freight</span><span>${matchedPkg.freight}</span></div>}
                            {matchedPkg.scan_tool_fee != null && <div className="flex justify-between text-xs text-muted"><span>Scan tool</span><span>${matchedPkg.scan_tool_fee}</span></div>}
                            {Array.isArray(matchedPkg.included_items) && matchedPkg.included_items.length > 0 && (
                              <div className="pt-2 border-t border-border/30">
                                <p className="text-[10px] font-black uppercase text-muted tracking-widest mb-1.5">Included</p>
                                {matchedPkg.included_items.map((item: string, i: number) => (
                                  <div key={i} className="flex items-center gap-1.5 text-[11px] text-emerald-400 font-medium">
                                    <span>✓</span><span>{item}</span>
                                  </div>
                                ))}
                              </div>
                            )}
                            {(vehicleOilType || vehicleOilCapacity) && matchedPkg.pkg_type === 'standard' && (
                              <div className="flex items-center gap-2 py-1 px-2 rounded-lg bg-torqued-red/5 border border-torqued-red/20 mt-1">
                                <span className="text-[10px] font-black uppercase tracking-widest text-torqued-red">Oil Spec</span>
                                <span className="text-xs text-foreground font-medium">{vehicleOilCapacity ? `${vehicleOilCapacity}L · ` : ''}Manufacturer Approved {vehicleOilType || 'Engine Oil'}</span>
                              </div>
                            )}
                          </div>
                        ) : (() => {
                          const fp = fleetPricesRaw[id];
                          if (!fp || (fp.partsLow === 0 && fp.labourLow === 0)) return null;
                          const isFluid = id === 'transmission' || id === 'brake_fluid' || id === 'coolant_flush';
                          // oil/full(Gold)/transmission are consumable-based: real fluid cost
                          // (capacity x $/L) + real filter cost + fixed labour + an explicit fee
                          // (freight for oil/Gold, shop fee for transmission) — never a bundled guess.
                          const isConsumableService = id === 'oil' || id === 'full' || id === 'transmission';
                          if (isConsumableService && fp.filterCostHigh !== undefined) {
                            return (
                              <div className="border-t border-border/50 pt-3 space-y-1.5">
                                {fp.fluidType && (
                                  <div className="flex items-center gap-2 py-1 px-2 rounded-lg bg-torqued-red/5 border border-torqued-red/20">
                                    <span className="text-[10px] font-black uppercase tracking-widest text-torqued-red">{id === 'transmission' ? 'Trans Fluid' : 'Oil Spec'}</span>
                                    <span className="text-xs text-foreground font-medium">{fp.fluidCapacityL ? `${fp.fluidCapacityL}L · ` : ''}{fp.fluidType}</span>
                                  </div>
                                )}
                                <div className="flex justify-between text-xs text-muted">
                                  <span>{id === 'transmission' ? 'Transmission fluid' : 'Engine oil'}{fp.fluidCapacityL ? ` (${fp.fluidCapacityL}L)` : ''}</span>
                                  <span>${fp.fluidCostHigh}</span>
                                </div>
                                {fp.gearOilCostHigh > 0 && (
                                  <div className="flex justify-between text-xs text-muted">
                                    <span>{fp.gearOilType || 'Final drive gear oil'}{fp.gearOilCapacityL ? ` (${fp.gearOilCapacityL}L)` : ''}</span>
                                    <span>${fp.gearOilCostHigh}</span>
                                  </div>
                                )}
                                <div className="flex justify-between text-xs text-muted">
                                  <span>{fp.filterName || 'Filter'}</span>
                                  <span>${fp.filterCostHigh}</span>
                                </div>
                                <div className="flex justify-between text-xs text-muted">
                                  <span>Labour{fp.labourHours ? ` (${fp.labourHours} hrs)` : ''}</span>
                                  <span>${fp.labourLow}</span>
                                </div>
                                {fp.feeAmount > 0 && (
                                  <div className="flex justify-between text-xs text-muted">
                                    <span>{fp.feeType === 'shop' ? 'Shop fee' : 'Freight'}</span>
                                    <span>${fp.feeAmount}</span>
                                  </div>
                                )}
                              </div>
                            );
                          }
                          return (
                            <div className="border-t border-border/50 pt-3 space-y-1.5">
                              {isFluid && fp.fluidType && (
                                <div className="flex justify-between text-xs text-muted">
                                  <span>Fluid ({fp.fluidType}{fp.fluidCapacityL ? ` · ${fp.fluidCapacityL}L` : ''})</span>
                                  <span>${fp.fluidCostHigh ?? fp.partsHigh}</span>
                                </div>
                              )}
                              {!isFluid && fp.partsLow > 0 && (
                                <div className="flex justify-between text-xs text-muted">
                                  <span>Parts</span>
                                  <span>${fp.partsHigh}</span>
                                </div>
                              )}
                              {fp.labourLow > 0 && (
                                <div className="flex justify-between text-xs text-muted">
                                  <span>Labour{fp.labourHours ? ` (${fp.labourHours} hrs)` : ''}</span>
                                  <span>${fp.labourLow}</span>
                                </div>
                              )}
                              {fp.shopFee > 0 && (
                                <div className="flex justify-between text-xs text-muted"><span>Shop fee</span><span>${fp.shopFee}</span></div>
                              )}
                              {!fp.shopFee && fp.feeAmount > 0 && (
                                <div className="flex justify-between text-xs text-muted">
                                  <span>{fp.feeType === 'shop' ? 'Shop fee' : 'Freight'}</span>
                                  <span>${fp.feeAmount}</span>
                                </div>
                              )}
                              {(id === 'brake_fluid' || id === 'coolant_flush') && fp.sundries > 0 && (
                                <div className="flex justify-between text-xs text-muted"><span>Sundries</span><span>${fp.sundries}</span></div>
                              )}
                              {fp.indicative && (
                                <p className="text-[10px] text-muted italic">Indicative range — exact quote confirmed by workshop after inspection.</p>
                              )}
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })}

                  {/* Water pump add-on line item */}
                  {addWaterPump && waterPump && selectedServices.includes('timing') && (
                    <div className="space-y-3 bg-orange-500/5 p-4 rounded-2xl border border-orange-500/20">
                      <div className="flex justify-between items-center text-foreground">
                        <span className="text-sm font-semibold text-orange-400">Water Pump & Thermostat Housing</span>
                        <span className="text-sm font-semibold">${waterPump.high}</span>
                      </div>
                      <div className="border-t border-orange-500/20 pt-3 space-y-1.5">
                        <div className="flex justify-between text-xs text-muted">
                          <span>Parts (pump kit + auxiliary belt)</span>
                          <span>${waterPump.partsHigh}</span>
                        </div>
                        {(waterPump as any).coolantHigh > 0 && (
                          <div className="flex justify-between text-xs text-muted">
                            <span>Coolant refill</span>
                            <span>${(waterPump as any).coolantHigh}</span>
                          </div>
                        )}
                        <div className="flex justify-between text-xs text-muted">
                          <span>Labour (1 hr extra)</span>
                          <span>${waterPump.labourExtra}</span>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex justify-between items-center gap-4 py-5 border-t border-b border-border">
                  <span className="text-sm font-semibold text-foreground">Total estimate <span className="font-normal text-muted">GST incl.</span></span>
                  {(selectedMechanic?.estimatedPrice || totalPrice) > 0
                    ? <span className="text-3xl font-bold text-torqued-red tabular-nums">${selectedMechanic?.estimatedPrice || totalPrice}</span>
                    : <span className="text-base font-semibold text-muted">Confirmed by the workshop</span>
                  }
                </div>
                <p className="text-xs text-muted leading-relaxed">
                  Estimates include a standard workshop fee (where applicable, shown per service above) covering freight, sundries, and consumables required to complete the service.
                </p>
                {isRepairFromDiagnostic && (
                  <div className="pt-2">
                    <p className="text-[10px] text-emerald-600 font-bold bg-emerald-500/5 p-3 rounded-xl border border-emerald-500/10 italic leading-relaxed text-center">
                      * $99 Diagnostic Fee from previous visit was already paid and is excluded from this quote.
                    </p>
                  </div>
                )}

                {hasMBI && mbiStatus === 'pre-approved' && !isClaimApproved && (
                  <div className="pt-4 space-y-5 bg-emerald-500/5 p-6 rounded-3xl border border-emerald-500/10">
                    <div className="flex items-center gap-3">
                       <div className="bg-emerald-500 text-white p-1.5 rounded-lg shadow-lg shadow-emerald-500/20">
                          <CheckCircle2 size={16} />
                       </div>
                       <label className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600">Pre-Approved Provident Claim</label>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-muted uppercase tracking-widest">Claim Number</label>
                        <Input 
                          placeholder="CL-998877" 
                          value={claimNumber}
                          onChange={(e) => setClaimNumber(e.target.value)}
                          className="bg-card border-border h-12"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-muted uppercase tracking-widest">Date of Birth</label>
                        <Input 
                          type="text"
                          placeholder="DD/MM/YYYY" 
                          value={dob}
                          onChange={(e) => setDob(e.target.value)}
                          className="bg-card border-border h-12"
                        />
                      </div>
                    </div>

                    <Button 
                      fullWidth 
                      size="lg" 
                      className="bg-emerald-600 hover:bg-emerald-700 h-14 text-white uppercase tracking-widest text-[10px] font-black rounded-2xl shadow-xl shadow-emerald-600/20"
                      disabled={!claimNumber || !dob}
                      onClick={() => setIsClaimApproved(true)}
                    >
                      Verify & Link Claim
                    </Button>
                    
                    <p className="text-[10px] text-emerald-600/60 font-medium leading-relaxed text-center max-w-xs mx-auto">
                      Your mechatronics unit repair was pre-approved. Verifying will deduct the covered amount from your total.
                    </p>
                  </div>
                )}

                {hasMBI && mbiStatus === 'not-claimed' && (
                  <div className="pt-4 space-y-4 bg-torqued-red/5 p-6 rounded-3xl border border-torqued-red/10 italic">
                    <div className="flex items-center gap-3 mb-1">
                       <Info size={18} className="text-torqued-red" />
                       <span className="text-[10px] font-black uppercase text-torqued-red tracking-widest">Insurance Claim Required</span>
                    </div>
                    <p className="text-[10px] text-muted leading-relaxed">
                      We'll submit this $6,997 quote to Provident Insurance for approval on your behalf. Your booking will remain <span className="font-black text-torqued-red uppercase">Pending Insurance Approval</span> until processed.
                    </p>
                  </div>
                )}

                {isClaimApproved && (
                  <div className="pt-4 space-y-4">
                    <div className="p-6 bg-emerald-500 text-white rounded-3xl flex items-center justify-between shadow-2xl shadow-emerald-500/20 border-core border-background -mx-2">
                       <div className="space-y-1">
                          <p className="text-[10px] font-black uppercase opacity-80 tracking-widest">MBI Approved</p>
                          <p className="font-black text-xl leading-none">Claim {claimNumber}</p>
                       </div>
                       <div className="text-right space-y-1">
                          <p className="text-[10px] font-black uppercase opacity-80 tracking-widest">Covered</p>
                          <p className="font-black text-xl text-emerald-100 leading-none">$6,547.00</p>
                       </div>
                    </div>
                    <div className="flex justify-between items-center px-2 pt-2">
                      <span className="text-[10px] font-black uppercase text-muted tracking-widest">Excess to Pay Today</span>
                      <span className="text-3xl font-black text-emerald-500 tracking-tighter">$450.00</span>
                    </div>
                  </div>
                )}
              </Card>

              {/* Pickup scheduling */}
              <div className="p-5 bg-card border border-border rounded-2xl space-y-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted">Collection Schedule</p>
                {/* Same-day pickup */}
                <button
                  type="button"
                  onClick={() => setCollectNextDay(false)}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${!collectNextDay ? 'border-torqued-red bg-torqued-red/5' : 'border-border bg-background/50 hover:border-torqued-red/30'}`}
                >
                  <div className="flex items-center gap-2 mb-0.5">
                    <div className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 ${!collectNextDay ? 'border-torqued-red bg-torqued-red' : 'border-border'}`}>
                      {!collectNextDay && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                    <span className="text-sm font-semibold text-foreground">
                      {onlineReady ? `Estimated ready by ${fmtReady(onlineReady, '')}` : isComplexJob ? `Ready between ${samePickupWindow} on ${selectedDate}` : `Ready by ${samePickupWindow} on ${selectedDate}`}
                    </span>
                  </div>
                  <p className="text-xs text-muted pl-5">
                    {onlineReady
                      ? `Drop off at ${fmtClock(selectedTime)}. We'll send you an email when your vehicle is ready to collect.`
                      : isComplexJob
                      ? `Drop off by ${dropOffDeadline}. Your workshop closes at ${mechanicClosingTime} — we'll send you an email when your vehicle is ready.`
                      : `Drop off by ${dropOffDeadline}. We'll send you an email when your vehicle is ready to collect.`}
                  </p>
                </button>
                {/* Next day option */}
                <button
                  type="button"
                  onClick={() => setCollectNextDay(true)}
                  className={`w-full text-left p-4 rounded-xl border transition-all ${collectNextDay ? 'border-torqued-red bg-torqued-red/5' : 'border-border bg-background/50 hover:border-torqued-red/30'}`}
                >
                  <div className="flex items-center gap-2 mb-0.5">
                    <div className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 ${collectNextDay ? 'border-torqued-red bg-torqued-red' : 'border-border'}`}>
                      {collectNextDay && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                    <span className="text-sm font-semibold text-foreground">Collect next business day instead</span>
                  </div>
                  <p className="text-xs text-muted pl-5">{nextBizDay} — between {mechanicOpeningTime} and {mechanicClosingTime}. Workshop will confirm your preferred time by email.</p>
                </button>
              </div>

              <div className="space-y-6">
                <div className="space-y-3">
                  <label className="text-[11px] font-black uppercase tracking-widest text-muted block">Direct Secure Payments (Via Stripe)</label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {[
                      { name: 'Credit or Debit Card', label: 'Credit or Debit Card', sublabel: '', icon: <CreditCard size={18} />, color: 'bg-blue-600', internalName: 'Credit or Debit Card' },
                      { name: 'Afterpay', label: 'Afterpay', sublabel: 'Pay in 4 Today', icon: <Repeat size={20} strokeWidth={2.5} />, color: 'bg-[#B2FCE4]', iconText: 'text-black', internalName: 'Afterpay' },
                      { name: 'Klarna', label: 'Klarna', sublabel: 'Pay in 4 Today', icon: <span className="text-base font-black italic leading-none">K.</span>, color: 'bg-[#FFB3C7]', iconText: 'text-black', internalName: 'Klarna' },
                    ].map(method => (
                      <button
                        key={method.name}
                        type="button"
                        onClick={() => setPaymentMethod(method.internalName)}
                        className={cn(
                          "p-5 border rounded-2xl flex flex-col items-center gap-3 transition-all relative group cursor-pointer",
                          paymentMethod === method.internalName ? "border-torqued-red bg-torqued-red text-white shadow-xl shadow-torqued-red/20" : "border-border bg-card hover:border-torqued-red/30"
                        )}
                      >
                        <div className={cn(
                          "w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg transition-transform group-hover:scale-110",
                          paymentMethod === method.internalName ? "bg-white text-torqued-red" : `${method.color} ${method.iconText || 'text-white'}`
                        )}>
                          {method.icon}
                        </div>
                        <span className="flex flex-col items-center gap-0.5">
                          <span className="text-[10px] font-black uppercase tracking-tight text-center">{method.label}</span>
                          {method.sublabel && <span className={cn("text-[9px] font-semibold uppercase tracking-wide text-center", paymentMethod === method.internalName ? "text-white/80" : "text-muted")}>{method.sublabel}</span>}
                        </span>
                        {paymentMethod === method.internalName && <div className="absolute top-2 right-2"><CheckCircle2 size={12} /></div>}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <Button 
                fullWidth 
                size="lg" 
                disabled={!paymentMethod || isBookingLoading} 
                onClick={handleBooking} 
                className="h-16 text-lg rounded-2xl bg-torqued-red text-white shadow-2xl shadow-torqued-red/20 uppercase tracking-widest font-black flex items-center justify-center gap-3"
              >
                {isBookingLoading ? (
                  <>
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Processing Payment...</span>
                  </>
                ) : (
                  paymentMethod === 'Finance Now' ? 'Apply for Finance Now' : 'Confirm & Secure Booking'
                )}
              </Button>
            </div>
          </motion.div>
        );
      }

      case 7: {
        const isConfirmed = latestBooking?.paymentStatus === 'confirmed';
        const isPartiallyPaid = latestBooking?.paymentStatus === 'partially_paid';
        const isAwaitingApproval = latestBooking?.paymentStatus === 'awaiting_approval';
        
        let stepTitle = "Booking Requested!";
        let stepSubtitle = "Your reservation request is submitted and pending payment approval.";
        let iconBgColor = "bg-amber-500 shadow-amber-500/40";
        let iconElement = <Clock size={56} className="text-white" />;
        
        if (isConfirmed) {
          stepTitle = "Booking Confirmed!";
          stepSubtitle = "Your workshop has been notified and your slot is locked in.";
          iconBgColor = "bg-emerald-500 shadow-emerald-500/40";
          iconElement = <CheckCircle2 size={56} className="text-white" />;
        } else if (isPartiallyPaid) {
          stepTitle = "Deposit Processed!";
          stepSubtitle = "Your payment was successful. Your slot is locked in.";
          iconBgColor = "bg-emerald-500 shadow-emerald-500/40";
          iconElement = <CheckCircle2 size={56} className="text-white" />;
        } else if (isAwaitingApproval) {
          if (latestBooking?.paymentMethod === 'Finance Now') {
            stepTitle = "Application Sent!";
            stepSubtitle = "Your Finance Now application has been submitted. Your booking is reserved pending finance approval.";
            iconBgColor = "bg-blue-500 shadow-blue-500/40";
            iconElement = <Monitor size={56} className="text-white" />;
          } else if (latestBooking?.paymentMethod === 'Provident Insurance') {
            stepTitle = "Claim Submitted!";
            stepSubtitle = "Your Provident Insurance claim details have been prepared. Your slot is reserved pending insurance clearance.";
            iconBgColor = "bg-purple-500 shadow-purple-500/40";
            iconElement = <Info size={56} className="text-white" />;
          }
        }

        return (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="space-y-12 text-center py-8"
          >
            <div className="relative inline-block">
              <div className="absolute inset-0 bg-emerald-500/20 blur-3xl rounded-full" />
              <div className={`relative w-28 h-28 ${iconBgColor} rounded-full flex items-center justify-center mx-auto shadow-2xl border-4 border-background`}>
                {iconElement}
              </div>
            </div>

            <div className="space-y-3">
              <h2 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tighter">{stepTitle}</h2>
              <p className="text-muted text-lg">{stepSubtitle}</p>
            </div>

            <Card className="p-8 bg-card border-border text-left space-y-6 max-w-md mx-auto shadow-xl">
              <div className="flex justify-between items-center border-b border-border pb-6">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase text-muted tracking-widest">Workshop</p>
                  <p className="text-lg font-bold">{selectedMechanic?.name || latestBooking?.mechanicName || 'Your Workshop'}</p>
                  {selectedMechanic?.address && <p className="text-xs text-muted">{selectedMechanic.address.split(',').slice(0, 2).join(',')}</p>}
                </div>
                {selectedMechanic?.mapsUrl ? (
                  <a href={selectedMechanic.mapsUrl} target="_blank" rel="noreferrer" className="w-12 h-12 bg-background rounded-xl flex items-center justify-center border border-border hover:border-torqued-red/50 hover:bg-torqued-red/5 transition-all">
                    <MapPin size={20} className="text-torqued-red" />
                  </a>
                ) : (
                  <div className="w-12 h-12 bg-background rounded-xl flex items-center justify-center border border-border opacity-40">
                    <MapPin size={20} className="text-muted" />
                  </div>
                )}
              </div>

              {(() => {
                const svcIds = latestBooking?.serviceIds || [];
                const diagServices = svcIds.filter((id: string) => id === 'diag_inspection');
                const repairServices = svcIds.filter((id: string) => id !== 'diag_inspection');
                const isDual = diagServices.length > 0 && repairServices.length > 0;
                return (
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold uppercase text-muted tracking-widest">
                      {isDual ? 'Bookings (2 jobs created)' : 'Services'}
                    </p>
                    {isDual ? (
                      <div className="space-y-2">
                        <div className="flex items-center gap-2 px-3 py-2 bg-background rounded-xl border border-border">
                          <span className="w-2 h-2 rounded-full bg-torqued-red shrink-0" />
                          <span className="text-xs font-bold text-foreground">Diagnostic Inspection</span>
                          <span className="ml-auto text-[10px] text-muted">Job 1</span>
                        </div>
                        <div className="flex items-center gap-2 px-3 py-2 bg-background rounded-xl border border-border">
                          <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                          <span className="text-xs font-bold text-foreground">{repairServices.map((id: string) => SERVICES.find(s => s.id === id)?.name || id).join(', ')}</span>
                          <span className="ml-auto text-[10px] text-muted">Job 2</span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm font-bold">{svcIds.map((id: string) => SERVICES.find(s => s.id === id)?.name || id).join(', ')}</p>
                    )}
                  </div>
                );
              })()}

              <div className="grid grid-cols-2 gap-4 border-t border-border pt-4">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold uppercase text-muted tracking-widest">Drop-off</p>
                  <p className="text-sm font-bold">{selectedDate}</p>
                </div>
                <div className="space-y-1 text-right">
                  <p className="text-[10px] font-bold uppercase text-muted tracking-widest">Time</p>
                  <p className="text-sm font-bold">{selectedTime}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-border flex justify-between items-center">
                <p className="text-[10px] font-bold uppercase text-muted tracking-widest">Payment Info</p>
                <div className="text-right">
                  <span className="text-xs font-bold text-foreground mr-2">{latestBooking?.paymentMethod || paymentMethod}</span>
                  {isConfirmed || isPartiallyPaid ? (
                    <span className="text-[10px] bg-emerald-500/15 text-emerald-500 px-2 py-0.5 rounded font-black uppercase">PAID</span>
                  ) : (
                    <span className="text-[10px] bg-amber-500/15 text-amber-500 px-2 py-0.5 rounded font-black uppercase">PENDING APPROVAL</span>
                  )}
                </div>
              </div>
            </Card>

            {/* Email Preview Terminal Button */}

            <div className="pt-8 space-y-6 max-w-md mx-auto">
              <Button 
                fullWidth 
                size="lg" 
                className="bg-torqued-red shadow-xl shadow-torqued-red/20 text-white text-lg h-16 rounded-2xl"
                onClick={() => {
                  setStep(1);
                  setView('dashboard');
                }}
              >
                Go to My Garage →
              </Button>
              <button 
                className="w-full text-xs font-bold uppercase tracking-[0.2em] text-muted hover:text-foreground transition-colors"
                onClick={() => {
                  setVehicle(null);
                  setRego('');
                  setStep(1);
                  setView('quote');
                }}
              >
                + Add Another Vehicle
              </button>
            </div>
          </motion.div>
        );
      }

      default:
        return null;
    }
  };

  const [isManagingGarage, setIsManagingGarage] = useState(false);
  const ARCHIVE_KEY = 'torqued_archived_regos';
  const [archivedRegos, setArchivedRegos] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(ARCHIVE_KEY) || '[]'); } catch { return []; }
  });
  const [showArchived, setShowArchived] = useState(false);
  const toggleArchive = (rego: string) => {
    setArchivedRegos(prev => {
      const next = prev.includes(rego) ? prev.filter(r => r !== rego) : [...prev, rego];
      try { localStorage.setItem(ARCHIVE_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  };
  const [removingRego, setRemovingRego] = useState<string | null>(null);
  const removeVehicle = async (rego: string) => {
    if (!window.confirm(`Remove ${rego} from your account?\n\nWe'll remove this vehicle from your account. See our privacy policy to learn more about how we handle service history data.`)) return;
    setRemovingRego(rego);
    try {
      if (customerOwnerId) {
        const r = await customerFetch('/api/customer/remove-vehicle', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ rego }),
        });
        // 404 = already gone from DB; 403 handled by email fallback on server — either way remove locally
        if (!r.ok && r.status !== 404 && r.status !== 403) {
          const d = await r.json(); alert(d.error || 'Could not remove vehicle'); return;
        }
      }
      // Remove from local state and persisted session regardless
      const updated = garageVehicles.filter(v => v.rego !== rego);
      setGarageVehicles(updated);
      persistCustomerSession({ ownerId: customerOwnerId, email: customerEmail, rego: updated[0]?.rego ?? '', vehicles: updated, emptyConfirmed: true });
      if (vehicle?.rego === rego) setVehicle(null);
    } catch { alert('Could not remove vehicle — try again.'); }
    finally { setRemovingRego(null); }
  };

  const loadMechanicAccess = async () => {
    setAccessLoading(true);
    try {
      const res = await customerFetch('/api/customer/mechanic-access');
      if (res.ok) {
        const data = await res.json();
        setMechanicAccess(data.mechanics || []);
      }
    } catch (err) {
      console.error('Failed to load mechanic access:', err);
    } finally {
      setAccessLoading(false);
    }
  };

  const revokeMechanicAccess = async (mechanicId: string) => {
    if (!confirm('Revoke this mechanic\'s access to your vehicle details and service history?\n\nThey will only regain access if you book or request another quote with them.')) return;

    try {
      const res = await customerFetch('/api/customer/mechanic-access/revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mechanicId }),
      });

      if (res.ok) {
        setMechanicAccess(prev => prev.filter(m => m.mechanicId !== mechanicId));
        alert('Access revoked. This mechanic can no longer see your data unless you request another quote from them.');
      } else {
        const d = await res.json().catch(() => ({}));
        alert(d.error || 'Failed to revoke access. Have you run roster-schema.sql in Supabase?');
      }
    } catch (err) {
      console.error('Failed to revoke mechanic access:', err);
      alert('Error revoking access.');
    }
  };

  const renderProfile = () => {
    return (
      <ProfileView
        userName={userName}
        setUserName={setUserName}
        customerEmail={customerEmail}
        customerOwnerId={customerOwnerId}
        location={location}
        setLocation={setLocation}
        user={user}
        updateProfile={updateProfile}
        rego={rego}
        vehicle={vehicle}
        garageVehicles={garageVehicles}
        passkeyCardState={passkeyCardState}
        setPasskeyCardState={setPasskeyCardState}
        mechanicAccess={mechanicAccess}
        accessLoading={accessLoading}
        loadMechanicAccess={loadMechanicAccess}
        revokeMechanicAccess={revokeMechanicAccess}
        clearCustomerSession={clearCustomerSession}
        logout={logout}
        setView={setView}
        onEmailChanged={(email, pkGrant, token) => {
          setCustomerEmail(email);
          const s = readCustomerSession();
          if (s) writeCustomerSession({ ...s, email, pkGrant: pkGrant || null, token: token || s.token });
        }}
        onVehicleTransferred={(r) => {
          setGarageVehicles(prev => prev.filter(v => v.rego !== r));
          if (vehicle?.rego === r) setVehicle(null);
        }}
      />
    );
  };

  const renderDashboard = () => {
    // Gate: My Garage requires a verification (passkey or magic link) within the last 48h, on this browser
    if (!garageUnlocked) {
      return (
        <div className="max-w-md mx-auto py-10">
          <Card className="p-8 space-y-5 bg-card border-border text-center shadow-md">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-torqued-red/10 border border-torqued-red/20 flex items-center justify-center text-torqued-red"><Lock size={22} /></div>
            <div className="space-y-1.5">
              <h3 className="text-2xl font-black tracking-tight">Verify it's you</h3>
              <p className="text-sm text-muted">{verifyAgain
                ? 'To keep your account safe, please verify once more. Your cars and bookings are still here.'
                : 'Access to My Garage expires after 48 hours and on new devices.'}</p>
            </div>
            <div className="space-y-3">
              <Input value={rego} onChange={e => setRego(e.target.value.toUpperCase())} placeholder="Number plate (e.g. RAH190)" className="text-center text-lg font-black tracking-widest" />
              {plateMatchError && <p className="text-xs text-torqued-red font-bold">{plateMatchError}</p>}
              {/* Primary: email a 6-digit verification code to the plate's registered owner */}
              <Button fullWidth className="bg-torqued-red text-white" disabled={!rego || isSearchingRego} onClick={handleRegoLookup}>
                {isSearchingRego ? 'Sending…' : 'Email me a verification code'}
              </Button>
              {/* Secondary: passkey for those who set one up. Gracefully tells you to use the code if none exists. */}
              {passkeysSupported() && (
                <button
                  type="button"
                  disabled={!rego || magicVerifying}
                  onClick={() => verifyWithPasskey(rego.toUpperCase().trim())}
                  className="w-full text-xs font-bold text-muted hover:text-foreground py-2 disabled:opacity-40"
                >
                  {magicVerifying ? 'Waiting for your passkey…' : 'Or sign in with a passkey (Face ID, Touch ID or your phone)'}
                </button>
              )}
              {passkeyError && <p className="text-xs text-torqued-red font-bold">{passkeyError}</p>}
            </div>
          </Card>
        </div>
      );
    }
    return (
      <div className="space-y-12">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-6">
          <div className="space-y-2">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tighter leading-tight">
              G'day{userName ? `, ${userName}` : ''} 👋 <br />
            </h2>
            <div className="flex gap-2" />
          </div>
          <div className="w-12 h-12 bg-torqued-red rounded-full flex items-center justify-center text-white font-bold shadow-lg shadow-torqued-red/20 border border-border">
            {(userName || customerEmail || 'T').charAt(0).toUpperCase()}
          </div>
        </div>

        {/* Workshop requests for service-history access */}
        {historyRequests.length > 0 && (
          <div className="space-y-3" aria-live="polite">
            {historyRequests.filter(r => !r.granted).map(r => (
              <Card key={r.id} className="p-5 bg-card border-torqued-red/40 space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 shrink-0 rounded-xl bg-torqued-red/10 border border-torqued-red/20 flex items-center justify-center text-torqued-red"><History size={18} /></div>
                  <div className="min-w-0">
                    <p className="text-sm font-black">{r.workshop} wants to view your service history</p>
                    <p className="text-xs text-muted mt-0.5">
                      For your <span className="text-foreground font-bold">{r.vehicleLabel}</span> ({r.rego}) — e.g. to prepare a quote or pre-purchase inspection.
                      If you approve, they can see it until {new Date(r.expiresAt).toLocaleString('en-NZ', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}.
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button className="flex-1 bg-torqued-red text-white" disabled={historyRequestBusy === r.id} onClick={() => respondToHistoryRequest(r.id, 'approve')}>
                    {historyRequestBusy === r.id ? 'Updating…' : 'Approve'}
                  </Button>
                  <Button variant="outline" className="flex-1 border-border text-foreground" disabled={historyRequestBusy === r.id} onClick={() => respondToHistoryRequest(r.id, 'decline')}>Decline</Button>
                </div>
              </Card>
            ))}
            {historyRequests.filter(r => r.granted).map(r => (
              <div key={r.id} className="flex items-center justify-between gap-3 text-xs bg-card border border-border rounded-xl px-4 py-3">
                <span className="text-muted min-w-0">
                  <span className="text-emerald-500 font-black">✓</span> <span className="text-foreground font-bold">{r.workshop}</span> can view the history for {r.rego} until {new Date(r.expiresAt).toLocaleString('en-NZ', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}
                </span>
                <button className="shrink-0 font-black uppercase tracking-wider text-torqued-red hover:underline disabled:opacity-40" disabled={historyRequestBusy === r.id} onClick={() => respondToHistoryRequest(r.id, 'revoke')}>Revoke</button>
              </div>
            ))}
          </div>
        )}


        {/* Manage Garage Modal */}
        <AnimatePresence>
          {isManagingGarage && (
            <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsManagingGarage(false)}
                className="absolute inset-0 bg-background/90 backdrop-blur-sm"
              />
              <motion.div 
                initial={{ opacity: 0, scale: 0.9, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.9, y: 20 }}
                className="relative w-full max-w-md bg-card border border-border shadow-2xl rounded-3xl overflow-hidden"
              >
                <div className="p-8 space-y-8">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <h3 className="text-2xl font-black tracking-tighter">My Profile</h3>
                      <p className="text-sm text-muted">Update your details and account preferences.</p>
                    </div>
                    <button
                      onClick={() => setIsManagingGarage(false)}
                      className="p-2 hover:bg-background rounded-full transition-all"
                    >
                      <Plus className="rotate-45" />
                    </button>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase text-muted tracking-widest">Display Name</label>
                      <Input
                        value={userName || ''}
                        onChange={(e) => setUserName(e.target.value)}
                        className="bg-background border-border"
                        placeholder="Your name"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase text-muted tracking-widest">Email Address</label>
                      <Input
                        value={customerEmail || ''}
                        readOnly
                        className="bg-background border-border opacity-70 cursor-not-allowed"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase text-muted tracking-widest">City / Location</label>
                      <Input
                        placeholder="e.g. Dunedin, Wellington, Auckland"
                        value={location}
                        onChange={(e) => setLocation(e.target.value)}
                        className="bg-background border-border"
                      />
                      <p className="text-[10px] text-muted">Used to find nearby workshops for your quotes.</p>
                    </div>
                  </div>

                  <Button
                    fullWidth
                    size="lg"
                    className="bg-torqued-red text-white h-14 rounded-2xl shadow-xl shadow-torqued-red/20 uppercase tracking-widest font-black text-[10px]"
                    onClick={async () => {
                      if (user) {
                        await updateProfile({ ...(userName ? { name: userName } : {}), homeLocation: location });
                      }
                      setIsManagingGarage(false);
                    }}
                  >
                    Save Changes
                  </Button>

                  {/* Passkey */}
                  {passkeysSupported() && customerEmail && (
                    <div className="border-t border-border pt-5 space-y-2 font-raleway">
                      <p className="text-xs font-semibold text-muted">Passkey</p>
                      <div className="flex items-center justify-between gap-4">
                        <p className="text-xs text-muted">{customerCanAddPasskey() ? 'Sign in with Face ID, Touch ID or your phone — no code needed. Manage passkeys in Profile.' : 'Verify with an emailed code first, then add a passkey.'}</p>
                        <Button size="sm" className="bg-torqued-red text-white shrink-0 normal-case tracking-normal" disabled={!customerCanAddPasskey()} onClick={() => setOfferPasskey('ask')}>Add passkey</Button>
                      </div>
                    </div>
                  )}

                  {/* Sign out */}
                  <div className="border-t border-border pt-4">
                    <Button
                      fullWidth
                      variant="ghost"
                      className="text-muted hover:text-torqued-red hover:bg-torqued-red/5 border border-border text-sm font-bold"
                      onClick={() => {
                        clearCustomerSession();
                        logout();
                        setIsManagingGarage(false);
                      }}
                    >
                      Sign Out
                    </Button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        <div className="space-y-6">
          <section className="space-y-6">
            <div className="flex justify-between items-center">
              <h3 className="text-2xl font-bold tracking-tight">My Vehicles</h3>
            </div>

            {vehicle && (
              <div className="flex items-center gap-2 text-sm">
                <span className="text-muted">Currently viewing:</span>
                <span className="font-black text-foreground">{vehicle.make} {vehicle.model}</span>
                <span className="torqued-badge text-[10px]">{vehicle.rego}</span>
              </div>
            )}

            <div className="space-y-3">
              {(() => {
                const base = garageVehicles.length > 0 ? garageVehicles : (vehicle ? [vehicle] : []);
                const list = base.filter(gv => showArchived ? archivedRegos.includes(gv.rego) : !archivedRegos.includes(gv.rego));
                return list.map(gv => {
                const isActive = vehicle?.rego === gv.rego;
                const isArchived = archivedRegos.includes(gv.rego);
                return (
                  <Card
                    key={gv.rego}
                    className={cn(
                      "overflow-hidden transition-all",
                      isArchived ? "opacity-60 border-border" : "liquid-glass border-border",
                      isActive ? "border-torqued-red ring-2 ring-torqued-red bg-torqued-red/5" : "hover:border-torqued-red/30"
                    )}
                  >
                    {/* Vehicle identity row — tap to select & load history */}
                    <div
                      onClick={() => !isArchived && selectGarageVehicle(gv.rego)}
                      className={cn("p-4 flex items-center gap-4", !isArchived && "cursor-pointer active:scale-[0.99]")}
                    >
                      {(() => {
                        const brandLogo = getCarBrandLogo(gv.make);
                        if (gv.thumbnail) return <img src={gv.thumbnail} alt="Car" className="w-16 h-16 rounded-xl object-cover ring-1 ring-white/10 shrink-0" onError={e => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }} />;
                        if (brandLogo) return <div className="w-16 h-16 rounded-xl bg-card border border-border flex items-center justify-center p-2.5 shrink-0"><img src={brandLogo} alt={gv.make} className="w-full h-full object-contain" /></div>;
                        return <div className="w-16 h-16 rounded-xl bg-card flex items-center justify-center ring-1 ring-white/10 shrink-0"><Car size={24} className="text-muted" /></div>;
                      })()}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <div className="torqued-badge text-[10px]">{gv.rego}</div>
                          {isActive && <span className="text-[9px] font-black uppercase bg-torqued-red text-white px-2 py-0.5 rounded-full tracking-widest">✓ Viewing</span>}
                        </div>
                        <h4 className="text-base leading-tight font-bold truncate">{gv.year} {gv.make} {gv.model}</h4>
                        {gv.variant && <p className="text-xs text-muted mt-0.5 truncate">{gv.variant}</p>}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={(e) => { e.stopPropagation(); toggleArchive(gv.rego); }}
                          className="text-[10px] font-bold uppercase tracking-widest text-muted hover:text-torqued-red px-2"
                        >{isArchived ? 'Restore' : 'Archive'}</button>
                        <button
                          onClick={(e) => { e.stopPropagation(); removeVehicle(gv.rego); }}
                          disabled={removingRego === gv.rego}
                          className="text-[10px] font-bold uppercase tracking-widest text-muted hover:text-torqued-red px-2 disabled:opacity-40"
                        >{removingRego === gv.rego ? '…' : 'Remove'}</button>
                      </div>
                    </div>
                    {/* Get a Quote CTA — only on active (non-archived) vehicles */}
                    {!isArchived && (
                      <div className="px-4 pb-4">
                        <button
                          onClick={async () => {
                            setRego(gv.rego);
                            setSelectedServices([]);
                            setStep(1);
                            await loadVehicleByRego(gv.rego);
                            setView('quote');
                          }}
                          className="w-full py-2.5 rounded-xl bg-torqued-red text-white text-sm font-black tracking-tight hover:bg-red-600 active:scale-[0.98] transition-all flex items-center justify-center gap-2"
                        >
                          <Wrench size={14} /> Get a Quote
                        </button>
                      </div>
                    )}
                  </Card>
                );
                });
              })()}

              {garageVehicles.length === 0 && !vehicle && (
                <p className="text-sm text-muted text-center py-4">No vehicles yet. Add one below to start tracking its history.</p>
              )}

              {archivedRegos.length > 0 && (
                <button onClick={() => setShowArchived(s => !s)} className="w-full text-xs font-bold text-muted hover:text-foreground py-2">
                  {showArchived ? '← Back to active vehicles' : `View archived (${archivedRegos.length})`}
                </button>
              )}

              <button
                onClick={() => {
                  setVehicle(null);
                  setRego('');
                  setVehiclePrices({});
                  setStep(1);
                  setView('quote');
                }}
                className="w-full p-4 border border-dashed border-border rounded-2xl flex items-center justify-center gap-2 text-muted hover:text-foreground hover:border-border/80 hover:bg-card transition-all text-sm font-bold active:scale-[0.98]"
              >
                <Plus size={16} /> Add Another Vehicle
              </button>
            </div>
          </section>

              {/* Vehicle Health */}
              <section className="space-y-4">
                <div className="flex justify-between items-center gap-3">
                  <div>
                    <h3 className="text-2xl font-bold tracking-tight normal-case">Vehicle health</h3>
                    {vehicle && <p className="text-sm text-muted mt-0.5">{vehicle.make}'s service schedule for your {vehicle.year} {vehicle.model}{vehicle.mileage ? ` at ${Number(vehicle.mileage).toLocaleString()} km` : ''}{healthHasHistory ? ', checked against your service history' : ''}.</p>}
                  </div>
                  <div className="flex gap-2">
                    <input id="history-upload-input" type="file" accept="image/*,application/pdf" multiple className="hidden"
                      onChange={(e) => { handleMultiUpload(Array.from(e.target.files || [])); e.target.value = ''; }} />
                    <button
                      className="shrink-0 whitespace-nowrap h-9 px-3.5 rounded-xl border border-border text-foreground text-sm font-semibold hover:border-foreground/30 transition-colors"
                      onClick={() => setShowHistorySheet(true)}>
                      Service history
                    </button>
                  </div>
                </div>

                {/* AI health cards */}
                {!vehicle ? (
                  <Card className="p-6 bg-card border-border text-center text-sm text-muted italic">Select a vehicle above to see personalised service recommendations.</Card>
                ) : healthLoading ? (
                  <div className="space-y-3">
                    {[...Array(4)].map((_, i) => (
                      <div key={i} className="h-16 rounded-2xl bg-card animate-pulse" />
                    ))}
                  </div>
                ) : healthInsights.length === 0 ? (
                  <Card className="p-6 bg-card border-border text-center space-y-2">
                    <p className="text-sm text-muted">Could not load vehicle health insights.</p>
                    <p className="text-xs text-muted/60">This may be a temporary issue — try refreshing the page.</p>
                  </Card>
                ) : (
                  <div className="space-y-3">
                  {!healthHasHistory && (
                    <Card className="p-4 sm:p-5 bg-card border-border flex items-center justify-between gap-4 flex-wrap">
                      <div className="min-w-0 space-y-0.5">
                        <p className="text-sm font-semibold text-foreground">We can't tell what's due yet</p>
                        <p className="text-sm text-muted">There's no service history on file for this car. Add your records and we'll work it out. This is {vehicle.make}'s usual schedule.</p>
                      </div>
                      <button onClick={() => setShowHistorySheet(true)} className="h-9 px-3.5 rounded-xl bg-torqued-red text-white text-sm font-semibold hover:bg-red-700 transition-colors shrink-0">Add a record</button>
                    </Card>
                  )}
                  {/* The server orders them: overdue, due soon, no record, up to date. */}
                  {(() => {
                    const sorted = healthInsights;
                    const LIMIT = 6;
                    const visible = showAllInsights ? sorted : sorted.slice(0, LIMIT);
                    return (
                      <>
                        <Card className="bg-card border-border rounded-3xl divide-y divide-border overflow-hidden">
                          {visible.map((insight, i) => {
 const isDue      = insight.severity === 'due';
                            const isOverdue  = insight.severity === 'overdue';
                            const short = insightDetail(insight);
                            const pill = insightPill(insight.severity, insight.noRecord);
                            return (
                              <div key={i} className="px-4 sm:px-5 py-4 flex items-start gap-3">
                                <div className="min-w-0 flex-1 space-y-1">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <span className={cn('text-[11px] font-semibold px-2 py-0.5 rounded-md border shrink-0', pill.c)}>{pill.t}</span>
                                    <p className="text-sm font-semibold text-foreground leading-snug">{insight.title}</p>
                                  </div>
                                  <p className="text-sm text-muted leading-snug">{short}</p>
                                </div>
                                {(isDue || isOverdue || insight.noRecord) && (
                                  <button
                                    onClick={async () => {
                                      const sid = insightToServiceId(insight.title);
                                      setRego(vehicle.rego);
                                      setSelectedServices(sid ? [sid] : []);
                                      setStep(sid ? 2 : 1);
                                      await loadVehicleByRego(vehicle.rego);
                                      setView('quote');
                                    }}
                                    className={cn('shrink-0 h-9 px-3.5 rounded-xl border text-sm font-semibold transition-colors', insight.noRecord ? 'border-border text-foreground hover:border-foreground/30' : 'border-torqued-red/30 text-torqued-red hover:bg-torqued-red/5')}
                                  >Book</button>
                                )}
                              </div>
                            );
                          })}
                        </Card>
                        {sorted.length > LIMIT && (
                          <button
                            onClick={() => setShowAllInsights(v => !v)}
                            className="w-full py-2.5 text-xs font-bold text-muted hover:text-foreground border border-dashed border-border rounded-xl transition-colors"
                          >
                            {showAllInsights ? 'Show less ↑' : `See ${sorted.length - LIMIT} more insight${sorted.length - LIMIT !== 1 ? 's' : ''} ↓`}
                          </button>
                        )}
                        {/* AI disclaimer */}
                        <div className="flex items-start gap-2 px-3 py-2.5 bg-card rounded-xl border border-border">
                          <span className="text-muted text-[11px] shrink-0 mt-0.5">ℹ</span>
                          <p className="text-[11px] text-muted leading-relaxed">
                            These insights are generated by AI and may not be fully accurate.{' '}
                            <button onClick={() => setShowHistorySheet(true)} className="underline font-bold text-foreground/70 hover:text-foreground">View your service history in-full</button>
                          </p>
                        </div>
                      </>
                    );
                  })()}
                  </div>
                )}

                {/* History log — managed via the Service History sheet (Review / Edit button) */}
                {false && manualHistory.length > 0 && (
                  <details className="group">
                    <summary className="cursor-pointer text-xs font-bold text-muted hover:text-foreground py-1 list-none flex items-center gap-1">
                      <span className="group-open:hidden">▸</span>
                      <span className="hidden group-open:inline">▾</span>
                      View full service log ({manualHistory.length} record{manualHistory.length !== 1 ? 's' : ''})
                    </summary>
                    <div className="space-y-2 mt-3">
                      {[...manualHistory].sort((a, b) => parseServiceDate(b.date) - parseServiceDate(a.date)).map((history, idx) => {
                        const originalIdx = manualHistory.indexOf(history);
                        const headline = histSummaries[history.service] || history.service;
                        const isTorqued = history.source_type === 'torqued_job';
                        const isAI = history.source_type === 'ai_autoscan';
                        const isEditing = editingLogIdx === idx;
                        return (
                          <Card key={idx} className="p-3 bg-card border-border space-y-3">
                            {isEditing ? (
                              <div className="space-y-2">
                                <div className="grid grid-cols-2 gap-2">
                                  <Input label="Date" placeholder="E.g. Oct 14th 2025" className="bg-background text-xs" value={editLogDate} onChange={e => setEditLogDate(e.target.value)} />
                                  <Input label="Mileage (km)" placeholder="E.g. 103,000" className="bg-background text-xs" value={editLogMileage} onChange={e => setEditLogMileage(e.target.value)} />
                                </div>
                                <Input label="Service Performed" placeholder="Oil change..." className="bg-background text-xs" value={editLogService} onChange={e => setEditLogService(e.target.value)} />
                                <div className="grid grid-cols-2 gap-2">
                                  <Input label="Provider" placeholder="Workshop name" className="bg-background text-xs" value={editLogProvider} onChange={e => setEditLogProvider(e.target.value)} />
                                  <Input label="Price" placeholder="E.g. $150" className="bg-background text-xs" value={editLogPrice} onChange={e => setEditLogPrice(e.target.value)} />
                                </div>
                                <Input label="Notes (Optional)" placeholder="Any extra details" className="bg-background text-xs" value={editLogNotes} onChange={e => setEditLogNotes(e.target.value)} />
                                <div className="flex gap-2 pt-1">
                                  <button
                                    onClick={async () => {
                                      const updated = { ...history, date: editLogDate, service: editLogService, provider: editLogProvider, mileage: editLogMileage, price: editLogPrice, notes: editLogNotes };
                                      setManualHistory(prev => prev.map((h, i) => i === originalIdx ? updated : h));
                                      setEditingLogIdx(null);
                                      if (history.id) {
                                        await customerFetch('/api/customer/update-history', {
                                          method: 'POST', headers: { 'Content-Type': 'application/json' },
                                          body: JSON.stringify({ id: history.id, fields: { date: editLogDate, service: editLogService, provider: editLogProvider, mileage: editLogMileage, price: editLogPrice, notes: editLogNotes } }),
                                        }).catch(() => {});
                                      }
                                    }}
                                    className="flex-1 py-1.5 bg-torqued-red text-white text-xs font-bold rounded-lg hover:bg-red-600 transition-all"
                                  >Save Changes</button>
                                  <button onClick={() => setEditingLogIdx(null)} className="px-3 py-1.5 border border-border text-xs font-bold rounded-lg hover:bg-card transition-all">Cancel</button>
                                </div>
                              </div>
                            ) : (
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex items-start gap-3 min-w-0">
                                  <Clock size={14} className="text-muted shrink-0 mt-0.5" />
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <p className="text-xs font-bold truncate">{headline}</p>
                                      {isTorqued && <span className="text-[9px] font-bold uppercase tracking-widest bg-emerald-500/10 text-emerald-600 px-1.5 py-0.5 rounded">Torqued Completed Job</span>}
                                      {isAI && <span className="text-[9px] font-bold uppercase tracking-widest bg-blue-500/10 text-blue-500 px-1.5 py-0.5 rounded">AI Autoscan</span>}
                                      {!isTorqued && !isAI && <span className="text-[9px] font-bold uppercase tracking-widest bg-muted/10 text-muted px-1.5 py-0.5 rounded">Manual Entry</span>}
                                    </div>
                                    <p className="text-[10px] text-muted">{history.date}{history.provider ? ` · ${history.provider}` : ''}</p>
                                  </div>
                                </div>
                                <div className="flex items-start gap-2 shrink-0">
                                  <div className="text-right">
                                    {history.mileage && <p className="text-[10px] font-mono text-muted">{Number(history.mileage).toLocaleString()} km</p>}
                                    {history.price && <p className="text-xs font-bold text-torqued-red">{String(history.price).startsWith('$') ? history.price : `$${history.price}`}</p>}
                                  </div>
                                  {!isTorqued && (
                                    <>
                                      <button
                                        onClick={() => {
                                          setEditingLogIdx(idx);
                                          setEditLogDate(history.date || '');
                                          setEditLogService(history.service || '');
                                          setEditLogProvider(history.provider || '');
                                          setEditLogMileage(history.mileage || '');
                                          setEditLogPrice(history.price || '');
                                          setEditLogNotes(history.notes || '');
                                        }}
                                        className="p-1 hover:bg-card rounded text-muted hover:text-foreground transition-colors"
                                        title="Edit record"
                                      >
                                        <Edit2 size={11} />
                                      </button>
                                      <button
                                        onClick={() => setManualHistory(prev => prev.filter((_, i) => i !== originalIdx))}
                                        className="p-1 hover:bg-torqued-red/10 rounded text-muted hover:text-torqued-red transition-colors"
                                        title="Delete record"
                                      >
                                        <Plus size={11} className="rotate-45" />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </div>
                            )}
                          </Card>
                        );
                      })}
                    </div>
                  </details>
                )}
              </section>


          <section className="space-y-6">
            {(() => {
              const sortByDate = (a: Job, b: Job) => (new Date(b.date || '').getTime() || 0) - (new Date(a.date || '').getTime() || 0);
              // Only show jobs for the currently selected vehicle
              const currentVehicleRego = vehicle?.rego?.toUpperCase();
              const vehicleJobs = currentVehicleRego
                ? activeJobs.filter(j => {
                    const jobRego = ((j as any).vehicle_rego || j.vehicleId || '').toUpperCase();
                    return !jobRego || jobRego === currentVehicleRego;
                  })
                : activeJobs;
              const upcomingJobs = vehicleJobs.filter(j => j.status !== 'completed').sort(sortByDate);
              const pastJobs = vehicleJobs.filter(j => j.status === 'completed').sort(sortByDate);
              const visibleJobs = jobsView === 'past' ? pastJobs : upcomingJobs;
              return (
            <>
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <h3 className="text-2xl font-bold tracking-tight">My Jobs</h3>
              <div className="flex rounded-xl border border-border overflow-hidden text-xs font-black">
                <button type="button" onClick={() => setJobsView('active')} className={`px-4 py-2 transition-all ${jobsView === 'active' ? 'bg-torqued-red text-white' : 'bg-card text-muted hover:text-foreground'}`}>Upcoming{upcomingJobs.length ? ` (${upcomingJobs.length})` : ''}</button>
                <button type="button" onClick={() => setJobsView('past')} className={`px-4 py-2 transition-all ${jobsView === 'past' ? 'bg-torqued-red text-white' : 'bg-card text-muted hover:text-foreground'}`}>Completed{pastJobs.length ? ` (${pastJobs.length})` : ''}</button>
              </div>
            </div>
            {visibleJobs.length === 0 ? (
              <Card className="p-12 text-center text-muted italic bg-card border-border">{jobsView === 'past' ? 'No completed jobs yet.' : 'No upcoming jobs. Book a service to see it here.'}</Card>
            ) : (
              visibleJobs.map(job => (
                <Card key={job.id} id={`job-${job.id}`} className="p-6 space-y-6 bg-card border-border scroll-mt-24">
                  <div className="flex justify-between items-start">
                    <div>
                      {(() => {
                        const isDiag = job.serviceIds.length === 1 && job.serviceIds[0] === 'diag_inspection';
                        const qi = (job as any).quoteItems || jobDetail[job.id]?.quoteItems;
                        if (qi) {
                          const isEVQuote = (job.description || '').startsWith('[EV Quote Request]');
                          const rawDesc = isEVQuote ? (job.description || '').replace('[EV Quote Request] ', '') : null;
                          const quoteTitle = isEVQuote ? (rawDesc || summariseQuote(qi, false)) : summariseQuote(qi, isDiag);
                          const isPaid = job.paymentStatus === 'confirmed';
                          const isCompleted = job.status === 'completed';
                          const subLine = isCompleted ? null : isPaid ? '✓ Booked, scheduled & paid'
                            : isEVQuote ? '✓ Quote ready — no inspection fee'
                            : isDiag ? '✓ Diagnostic inspection complete'
                            : '✓ Your quote is ready';
                          const jobRego = ((job as any).vehicle_rego || job.vehicleId || vehicle?.rego || '').toUpperCase();
                          const jobVehicle = garageVehicles.find(gv => gv.rego?.toUpperCase() === jobRego) || (vehicle?.rego?.toUpperCase() === jobRego ? vehicle : null);
                          const vehicleLabel = jobVehicle ? [jobVehicle.year, jobVehicle.make, jobVehicle.model, (jobVehicle as any).variant || null].filter(Boolean).join(' ') : '';
                          const vehicleMileage = jobVehicle?.mileage ? `${Number(jobVehicle.mileage).toLocaleString()} km` : '';
                          return (
                            <div className="space-y-0.5">
                              <h4 className="text-xl font-bold tracking-tight">{quoteTitle}</h4>
                              {jobRego && <p className="text-[10px] font-bold uppercase tracking-wider text-muted">{jobRego}{vehicleLabel ? ` · ${vehicleLabel}` : ''}{vehicleMileage ? ` · ${vehicleMileage}` : ''}</p>}
                              {subLine && <p className="text-xs text-emerald-500 font-bold">{subLine}</p>}
                            </div>
                          );
                        }
                        return (() => {
                          const isCompleted = job.status === 'completed';
                          const jobTotal = jobDetail[job.id]?.total || (job as any).totalPrice || (job as any).quotedPrice;
                          const isEVQuote = (job.description || '').startsWith('[EV Quote Request]');
                          const names = isEVQuote ? 'Quote Pending' : job.serviceIds.map(id => SERVICES.find(s => s.id === id)?.name || id).join(' & ') || 'Torqued Service';
                          const jobRego2 = ((job as any).vehicle_rego || job.vehicleId || vehicle?.rego || '').toUpperCase();
                          const jobVehicle2 = garageVehicles.find(gv => gv.rego?.toUpperCase() === jobRego2) || (vehicle?.rego?.toUpperCase() === jobRego2 ? vehicle : null);
                          const vehicleLabel2 = jobVehicle2 ? [jobVehicle2.year, jobVehicle2.make, jobVehicle2.model, (jobVehicle2 as any).variant || null].filter(Boolean).join(' ') : '';
                          const vehicleMileage2 = jobVehicle2?.mileage ? `${Number(jobVehicle2.mileage).toLocaleString()} km` : '';
                          return (
                            <div className="space-y-0.5">
                              <h4 className="text-xl font-bold tracking-tight">{names}</h4>
                              {jobRego2 && <p className="text-[10px] font-bold uppercase tracking-wider text-muted">{jobRego2}{vehicleLabel2 ? ` · ${vehicleLabel2}` : ''}{vehicleMileage2 ? ` · ${vehicleMileage2}` : ''}</p>}
                              {isEVQuote && <p className="text-xs text-amber-400 font-bold">Your mechanic will review and send you a price.</p>}
                              {!isEVQuote && jobTotal > 0 && <p className="text-xs text-muted font-bold">${Number(jobTotal).toFixed(2)} {isCompleted ? '· Completed' : ''}</p>}
                            </div>
                          );
                        })();
                      })()}
                      <div className="flex items-center gap-2 text-xs text-muted">
                        <span>at {(job as any).mechanicName || realMechanics.find(m => m.id === job.mechanicId)?.name || 'your workshop'}</span>
                        {!(job.description || '').startsWith('[EV Quote Request]') && (
                          <>
                            <span>•</span>
                            {isEditingDate === job.id ? (
                              <div className="flex items-center gap-2">
                                <input
                                  type="date"
                                  className="bg-background border border-border rounded-xl px-2 py-1 outline-none text-foreground text-[10px] focus:border-torqued-red transition-all"
                                  value={newDate}
                                  onChange={(e) => setNewDate(e.target.value)}
                                />
                                <button onClick={() => {
                                  setActiveJobs(prev => prev.map(j => j.id === job.id ? { ...j, date: newDate } : j));
                                  setIsEditingDate(null);
                                }} className="text-torqued-red font-bold">Save</button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-1">
                                <span>{job.date ? (() => { const d = new Date(job.date); return isNaN(d.getTime()) ? job.date : d.toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' }); })() : 'TBC'}</span>
                                <button onClick={() => {
                                  setIsEditingDate(job.id);
                                  setNewDate(job.date);
                                }} className="p-1 hover:bg-background rounded">
                                  <Edit2 size={12} className="text-muted" />
                                </button>
                              </div>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                    {job.status !== 'completed' && (
                      <div className="text-right">
                        <span className={cn(
                          "text-[10px] font-bold uppercase px-2 py-1 rounded",
                          job.paymentStatus === 'confirmed' ? "bg-emerald-500/10 text-emerald-400" :
                          job.paymentStatus === 'awaiting_approval' ? "bg-indigo-500/10 text-indigo-400" :
                          (job.description || '').startsWith('[EV Quote Request]') ? "bg-amber-500/10 text-amber-400" :
                          "bg-torqued-red/10 text-torqued-red"
                        )}>
                          {job.paymentStatus === 'confirmed' ? 'Confirmed' :
                           job.paymentStatus === 'awaiting_approval' ? 'Pending Approval' :
                           job.paymentStatus === 'partially_paid' ? 'Partially Paid' :
                           (job.description || '').startsWith('[EV Quote Request]') ? 'Quote Requested' :
                           'Pending Payment'}
                        </span>
                        <p className="text-[10px] text-muted mt-1 uppercase font-bold tracking-widest">{job.paymentMethod}</p>
                      </div>
                    )}
                  </div>

                  {(() => {
                    const isDiag = job.serviceIds.includes('diag_inspection');
                    const qi = (job as any).quoteItems || jobDetail[job.id]?.quoteItems;
                    const hasQuote = !!qi;
                    const isPaid = job.paymentStatus === 'confirmed';
                    const isCompleted = job.status === 'completed';
                    // Paid & upcoming → confirmation banner
                    if (hasQuote && isPaid && !isCompleted) {
                      const dateStr = job.date ? (() => { const dt = new Date(job.date); return isNaN(dt.getTime()) ? job.date : dt.toLocaleDateString('en-NZ', { weekday: 'long', day: 'numeric', month: 'long' }); })() : null;
                      return (
                        <div className="p-4 bg-emerald-500/8 border border-emerald-500/20 rounded-2xl flex items-start gap-3">
                          <CheckCircle2 size={16} className="text-emerald-500 mt-0.5 shrink-0" />
                          <div className="space-y-0.5">
                            <p className="text-xs font-bold text-foreground">Booked, scheduled & paid.</p>
                            {dateStr && <p className="text-xs text-muted">Drop off {dateStr}. We'll let you know when your vehicle is ready.</p>}
                          </div>
                        </div>
                      );
                    }
                    // Quote ready — only show for non-completed jobs
                    if (hasQuote && !isCompleted) {
                      const isEVQuote = (job.description || '').startsWith('[EV Quote Request]');
                      return (
                        <div className="p-4 bg-emerald-500/8 border border-emerald-500/20 rounded-2xl flex items-start gap-3">
                          <CheckCircle2 size={16} className="text-emerald-500 mt-0.5 shrink-0" />
                          <div className="space-y-0.5">
                            <p className="text-xs font-bold text-foreground">
                              {isEVQuote ? 'Your quote is ready — review and accept below.'
                               : isDiag ? 'Inspection complete — your repair quote is ready below.'
                               : 'Your quote is ready — review the details below.'}
                            </p>
                            {isDiag && !isEVQuote && <p className="text-xs text-muted">The $99 diagnostic fee has already been paid and is not included in the quote total.</p>}
                          </div>
                        </div>
                      );
                    }
                    // EV quote request — pending quote (no diag fee)
                    if (isDiag && (job.description || '').startsWith('[EV Quote Request]')) {
                      return (
                        <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-2xl flex items-start gap-3">
                          <Info size={16} className="text-amber-400 mt-0.5 shrink-0" />
                          <p className="text-xs text-foreground/80 leading-relaxed">
                            <span className="font-bold">Quote request sent.</span> Your mechanic will review the work requested and send you a price. You'll receive an email when your quote is ready.
                          </p>
                        </div>
                      );
                    }
                    // Diagnostic booked but not yet quoted
                    if (isDiag) {
                      return (
                        <div className="p-4 bg-torqued-red/5 border border-torqued-red/15 rounded-2xl flex items-start gap-3">
                          <Info size={16} className="text-torqued-red mt-0.5 shrink-0" />
                          <p className="text-xs text-foreground/80 leading-relaxed">
                            <span className="font-bold">Diagnostic Inspection booked.</span> We'll let you know once the mechanic has diagnosed your vehicle, and you'll be able to review and accept your repair quote right here.
                          </p>
                        </div>
                      );
                    }
                    return null;
                  })()}

                  {(() => {
                    const isDiag = job.serviceIds.includes('diag_inspection');
                    const isEVQuotePending = (job.description || '').startsWith('[EV Quote Request]') && job.status !== 'completed';
                    if (isEVQuotePending) return null;
                    const hasQuote = !!jobDetail[job.id]?.quoteItems;
                    const progress = job.status === 'completed' ? '100%'
                      : job.status === 'in_progress' ? '50%'
                      : isDiag && hasQuote ? '66%'
                      : isDiag ? '20%'
                      : ['booked', 'accepted', 'confirmed'].includes(job.status) ? '10%'
                      : '5%';
                    return (
                      <div className="space-y-3">
                        <div className="flex justify-between text-[10px] font-bold uppercase text-muted">
                          <span>Booked</span>
                          <span>In Progress</span>
                          <span>Ready</span>
                        </div>
                        <div className="h-2 bg-border rounded-full overflow-hidden">
                          <motion.div initial={{ width: 0 }} animate={{ width: progress }} className="h-full bg-torqued-red" />
                        </div>
                      </div>
                    );
                  })()}

                  {/* Itemised quote (parts + labour) — loaded on demand from the booking detail */}
                  {(() => {
                    const d = jobDetail[job.id];
                    const qi = d?.quoteItems || (job as any).quoteItems;
                    if (!qi) return null;
                    const isDiag = job.serviceIds.includes('diag_inspection');
                    const parts = Array.isArray(qi.parts) ? qi.parts.filter((p: any) => p.name) : [];
                    const labourTotal = (qi.labourHours || 0) * (qi.labourRate || 0);
                    // Compute a fallback total if the booking detail hasn't loaded yet.
                    const computedTotal = parts.reduce((s: number, p: any) => s + (p.unitPrice || 0) * (p.qty || 1), 0)
                      + labourTotal + (Number(qi.shopFee) || 0)
                      + (Array.isArray(qi.other) ? qi.other.reduce((s: number, o: any) => s + (o.amount || 0), 0) : 0)
                      - (qi.discount || 0);
                    const displayTotal = d?.total > 0 ? d.total : computedTotal;
                    return (
                      <div className="pt-4 border-t border-border space-y-2">
                        <p className="text-[10px] font-black uppercase tracking-widest text-muted">Itemised Quote</p>
                        {parts.length === 0 && labourTotal === 0 ? (
                          // Flat quote — mechanic set a total without a parts breakdown
                          <div className="flex justify-between text-xs">
                            <span className="text-foreground/80">{job.serviceIds.map((id: string) => SERVICES.find(s => s.id === id)?.name || id).join(' & ') || 'Workshop Service'}</span>
                            <span className="font-mono">{displayTotal > 0 ? `$${Number(displayTotal).toFixed(2)}` : '—'}</span>
                          </div>
                        ) : (
                          <>
                            {parts.map((p: any, i: number) => (
                              <div key={i} className="flex justify-between text-xs">
                                <span className="text-foreground/80">{p.name}{p.qty > 1 ? ` ×${p.qty}` : ''}</span>
                                <span className="font-mono">${((p.unitPrice || 0) * (p.qty || 1)).toFixed(2)}</span>
                              </div>
                            ))}
                            {labourTotal > 0 && (
                              <div className="flex justify-between text-xs">
                                <span className="text-foreground/80">Labour ({qi.labourHours}h @ ${qi.labourRate}/hr)</span>
                                <span className="font-mono">${labourTotal.toFixed(2)}</span>
                              </div>
                            )}
                            {qi.shopFee > 0 && (
                              <div className="flex justify-between text-xs">
                                <span className="text-foreground/80">Workshop fee</span>
                                <span className="font-mono">${Number(qi.shopFee).toFixed(2)}</span>
                              </div>
                            )}
                          </>
                        )}
                        {displayTotal > 0 && (
                          <div className="flex justify-between text-sm font-bold pt-2 border-t border-border">
                            <span>Total (GST incl.)</span>
                            <span className="text-torqued-red font-mono">${Number(displayTotal).toFixed(2)}</span>
                          </div>
                        )}
                        {!displayTotal && (
                          <p className="text-xs text-muted italic">Total awaiting confirmation from workshop.</p>
                        )}
                        {isDiag && (
                          <p className="text-[10px] text-muted italic pt-1">$99 diagnostic inspection fee already paid — not included above.</p>
                        )}
                        {!['confirmed'].includes(job.paymentStatus) && !['completed', 'cancelled'].includes(job.status) && (
                          <Button fullWidth className="bg-torqued-red text-white mt-2" onClick={() => {
                            const amount = d?.total || (job as any).quotedPrice || job.totalPrice;
                            if (!amount) return;
                            openRepairAccept(job, amount);
                          }}>
                            {isDiag ? 'Accept & pay for this repair' : 'Accept & pay for this quote'}
                          </Button>
                        )}
                      </div>
                    );
                  })()}

                  {/* Reschedule editor (business-day date + workshop time slots, like the initial booking) */}
                  {reschedJob === job.id && (
                    <div className="pt-4 border-t border-border space-y-3">
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted">Reschedule drop-off</p>
                      <input type="date" min={new Date().toISOString().slice(0, 10)} value={reschedDate}
                        onChange={(e) => setReschedDate(e.target.value)}
                        className="bg-background border border-border rounded-xl px-3 py-2 outline-none text-foreground text-sm focus:border-torqued-red w-full" />
                      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                        {RESCHED_SLOTS.map(t => (
                          <button key={t} onClick={() => setReschedTime(t)}
                            className={cn("p-2 rounded-lg border text-[11px] font-bold transition-all",
                              reschedTime === t ? "border-torqued-red bg-torqued-red text-white" : "border-border bg-card text-muted hover:border-torqued-red/30")}>{t}</button>
                        ))}
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" disabled={!reschedDate || jobBusy === job.id} onClick={() => saveReschedule(job)} className="bg-torqued-red">{jobBusy === job.id ? 'Saving…' : 'Save new time'}</Button>
                        <Button size="sm" variant="ghost" onClick={() => setReschedJob(null)}>Cancel</Button>
                      </div>
                    </div>
                  )}

                  <div className="pt-4 border-t border-border flex flex-wrap gap-2 justify-end">
                    {job.status !== 'completed' && job.status !== 'cancelled' && job.paymentStatus !== 'awaiting_approval' && (
                      <Button size="sm" variant="outline"
                        className="border-border text-foreground hover:bg-background flex items-center gap-1.5 h-9 rounded-xl font-bold text-xs"
                        onClick={() => { setReschedJob(reschedJob === job.id ? null : job.id); setReschedDate((job.date || '').slice(0, 10)); loadJobDetail(job); }}>
                        <Edit2 size={14} className="text-torqued-red" /> Reschedule
                      </Button>
                    )}
                    {job.status !== 'completed' && job.status !== 'cancelled' && (
                      <Button size="sm" variant="outline"
                        className="border-border text-foreground hover:bg-background flex items-center gap-1.5 h-9 rounded-xl font-bold text-xs"
                        disabled={jobBusy === job.id}
                        onClick={() => cancelJob(job)}>
                        <X size={14} className="text-torqued-red" /> Cancel booking
                      </Button>
                    )}
                    <Button size="sm" variant="outline"
                      className="border-border text-foreground hover:bg-background flex items-center gap-1.5 h-9 rounded-xl font-bold text-xs"
                      onClick={() => generateBookingPDF(job)}>
                      <Download size={14} className="text-torqued-red" /> {(job.paymentStatus === 'confirmed' || job.status === 'completed') ? 'Download Invoice' : 'Download Quote PDF'}
                    </Button>
                    {job.serviceIds?.includes('ppi') && job.status === 'completed' && (
                      <Button size="sm" variant="outline"
                        className="border-border text-foreground hover:bg-background flex items-center gap-1.5 h-9 rounded-xl font-bold text-xs"
                        onClick={async () => {
                          const rego = (job as any).vehicleId || '';
                          const res = await customerFetch(`/api/customer/ppi-report?rego=${encodeURIComponent(rego)}`);
                          const d = await res.json();
                          if (!d.ppi) { alert('PPI report not found. The mechanic may not have completed the digital report yet.'); return; }
                          const ppi = d.ppi;
                          const jsPDF = (await import('jspdf')).default;
                          const doc = new jsPDF({ unit: 'mm', format: 'a4' });
                          doc.setFillColor(255, 24, 0); doc.rect(0, 30, 210, 2, 'F');
                          doc.setTextColor(21, 4, 2); doc.setFont('Helvetica', 'bold'); doc.setFontSize(11);
                          doc.text('PRE-PURCHASE INSPECTION REPORT', 195, 16, { align: 'right' });
                          doc.setFont('Helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(80, 80, 80);
                          doc.text(new Date(ppi.completed_at || ppi.created_at).toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' }), 195, 24);
                          doc.setTextColor(21, 4, 2); doc.setFontSize(9.5); doc.setFont('Helvetica', 'bold'); doc.text('VEHICLE', 15, 44);
                          doc.setFont('Helvetica', 'normal');
                          const vDesc = [ppi.make, ppi.model, ppi.submodel].filter(Boolean).join(' ');
                          if (vDesc) doc.text(vDesc, 15, 50); doc.text(String(ppi.rego || rego), 15, vDesc ? 55 : 50);
                          if (ppi.mileage) doc.text(`${Number(ppi.mileage).toLocaleString()} km`, 15, 60);
                          doc.setFont('Helvetica', 'bold'); doc.text('CUSTOMER', 115, 44);
                          doc.setFont('Helvetica', 'normal');
                          if (ppi.customer_name) doc.text(ppi.customer_name, 115, 50);
                          if (ppi.customer_email) doc.text(ppi.customer_email, 115, ppi.customer_name ? 55 : 50);
                          let y = 70;
                          const checklist = Array.isArray(ppi.checklist) ? ppi.checklist : [];
                          let lastCat = '';
                          checklist.forEach((c: any) => {
                            if (c.category !== lastCat) {
                              if (y + 14 > 280) { doc.addPage(); y = 20; }
                              doc.setFont('Helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(255, 24, 0);
                              doc.text(c.category.toUpperCase(), 15, y); doc.setDrawColor(226, 232, 240); doc.line(15, y + 2, 195, y + 2);
                              y += 8; lastCat = c.category;
                            }
                            if (y + 6 > 280) { doc.addPage(); y = 20; }
                            doc.setFontSize(8.5); doc.setFont('Helvetica', 'normal'); doc.setTextColor(21, 4, 2);
                            doc.text(doc.splitTextToSize(c.item, 150), 15, y);
                            const stColor: [number,number,number] = c.status === 'Pass' ? [16,185,129] : c.status === 'Fail' ? [255,24,0] : String(c.status || '').startsWith('Attention') ? [217,119,6] : [120,120,120];
                            doc.setFont('Helvetica', 'bold'); doc.setTextColor(...stColor); doc.text(c.status, 195, y, { align: 'right' });
                            doc.setTextColor(21, 4, 2); y += 5;
                            if (c.note) {
                              const isRec = c.noteType === 'recommendation';
                              doc.setFont('Helvetica', isRec ? 'bolditalic' : 'italic'); doc.setFontSize(7.5);
                              doc.setTextColor(...(isRec ? [180,83,9] : [100,100,100]) as [number,number,number]);
                              doc.splitTextToSize(`— ${isRec ? 'Recommendation' : 'Note'}: ${c.note}`, 170).forEach((l: string) => { if (y + 4 > 280) { doc.addPage(); y = 20; } doc.text(l, 18, y); y += 4; });
                            }
                          });
                          const block = (t: string, txt: string) => { if (!txt?.trim()) return; if (y + 14 > 280) { doc.addPage(); y = 20; } doc.setFont('Helvetica','bold'); doc.setFontSize(10); doc.setTextColor(255,24,0); doc.text(t, 15, y); y += 6; doc.setFont('Helvetica','normal'); doc.setFontSize(8.5); doc.setTextColor(21,4,2); doc.splitTextToSize(txt.trim(), 180).forEach((l: string) => { if (y + 5 > 280) { doc.addPage(); y = 20; } doc.text(l, 15, y); y += 4.5; }); y += 3; };
                          const itemRecs = checklist.filter((c: any) => c.note?.trim() && c.noteType === 'recommendation').map((c: any) => `• ${c.item}: ${c.note.trim()}`);
                          block("INSPECTOR'S COMMENTS", ppi.inspector_comments); block('RECOMMENDATIONS', [String(ppi.recommendations || '').trim(), ...itemRecs].filter(Boolean).join('\n'));
                          doc.setFontSize(7.5); doc.setTextColor(150,150,150);
                          doc.text('Pre-Purchase Inspection via Torqued. A visual & functional assessment only — not a guarantee of future reliability.', 15, 285, { maxWidth: 180 });
                          doc.save(`Torqued-PPI-${String(ppi.rego || rego).toUpperCase()}.pdf`);
                        }}>
                        <Download size={14} className="text-torqued-red" /> Download PPI Report
                      </Button>
                    )}
                  </div>
                </Card>
              ))
            )}
            </>
              );
            })()}
          </section>

          {/* Pre-Purchase Inspection — routes into the standard quote flow */}
          {ppiWorkshops.length > 0 && (
            <section className="space-y-4">
              <Card className="p-6 bg-card border-border flex items-center gap-4 cursor-pointer hover:border-torqued-red/40 transition-all"
                onClick={() => { setSelectedServices(['ppi']); setStep(1); setView('quote'); }}>
                <div className="w-12 h-12 rounded-2xl bg-torqued-red/15 flex items-center justify-center shrink-0 text-xl">🔎</div>
                <div className="flex-1 min-w-0">
                  <h4 className="text-lg font-bold">Pre-Purchase Inspection</h4>
                  <p className="text-sm text-muted">Buying a used car? Get an independent $199 inspection by a Torqued workshop.</p>
                </div>
                <ChevronRight size={20} className="text-muted shrink-0" />
              </Card>
            </section>
          )}

          {/* Sign out — always visible at the bottom of the garage */}
          {(user || customerVerifiedAt) && (
            <div className="pt-4 border-t border-border">
              <button
                onClick={async () => { clearCustomerSession(); try { await logout(); } catch {} }}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-border text-sm font-bold text-muted hover:text-torqued-red hover:border-torqued-red/40 hover:bg-torqued-red/5 transition-all"
              >
                Sign Out
              </button>
            </div>
          )}

        </div>
      </div>
    );
  };

  // Full-screen standalone service-history grant page
  if (grantHistoryMode) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md space-y-6 text-center">
          <div className="flex justify-center"><Logo /></div>
          {grantState === 'loading' || grantState === 'idle' ? (
            <div className="space-y-3"><div className="w-10 h-10 border-4 border-torqued-red border-t-transparent rounded-full animate-spin mx-auto" /><p className="text-sm text-muted font-bold">Granting access…</p></div>
          ) : grantState === 'done' ? (
            <div className="bg-card border border-border rounded-3xl p-8 space-y-4 shadow-xl">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500"><CheckCircle2 size={26} /></div>
              <h2 className="text-2xl font-black tracking-tight">Access granted</h2>
              <p className="text-sm text-muted">The workshop can now view your vehicle's Torqued service history for the next 12 hours. You can close this page.</p>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-3xl p-8 space-y-4 shadow-xl">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-torqued-red/10 border border-torqued-red/20 flex items-center justify-center text-torqued-red"><X size={26} /></div>
              <h2 className="text-2xl font-black tracking-tight">Link expired</h2>
              <p className="text-sm text-muted">This access link is invalid or has expired (links last 12 hours). Ask the workshop to send a new one.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Full-screen standalone reschedule-confirmation page — no portal chrome / rego gate
  if (rescheduleMode) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md space-y-6 text-center">
          <div className="flex justify-center"><Logo /></div>
          {rescheduleAcceptState === 'loading' || rescheduleAcceptState === 'idle' ? (
            <div className="space-y-3">
              <div className="w-10 h-10 border-4 border-torqued-red border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-muted font-bold">Confirming your new appointment…</p>
            </div>
          ) : rescheduleAcceptState === 'done' ? (
            <div className="bg-card border border-border rounded-3xl p-8 space-y-4 shadow-xl">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500"><CheckCircle2 size={26} /></div>
              <h2 className="text-2xl font-black tracking-tight">Reschedule confirmed</h2>
              <p className="text-sm text-muted">Your new appointment is</p>
              <p className="text-lg font-black text-torqued-red">{rescheduleAcceptDate}</p>
              <p className="text-xs text-muted">Your mechanic has been notified. You can close this page.</p>
              <Button fullWidth className="bg-torqued-red text-white mt-2" onClick={() => { window.location.href = '/customer'; }}>Go to My Garage</Button>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-3xl p-8 space-y-4 shadow-xl">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-torqued-red/10 border border-torqued-red/20 flex items-center justify-center text-torqued-red"><X size={26} /></div>
              <h2 className="text-2xl font-black tracking-tight">Couldn't confirm</h2>
              <p className="text-sm text-muted">This reschedule link may have expired or already been used. Please contact your workshop directly.</p>
              <Button fullWidth variant="outline" className="border-border text-foreground mt-2" onClick={() => { window.location.href = '/customer'; }}>Go to My Garage</Button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Full-screen standalone direct-booking-link landing page — no portal chrome.
  // A mechanic's own shareable link (?book=<mechanicId>): shows their public
  // profile with a single "Book with [Name]" CTA. Confirming it proceeds into
  // the normal Step 1 flow with the mechanic-choice step silently skipped.
  if (directBookMechanicIdParam && !directBookConfirmed) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md space-y-6">
          <Logo />
          {directBookError ? (
            <div className="bg-card border border-border rounded-3xl p-8 space-y-4 shadow-xl text-center">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-torqued-red/10 border border-torqued-red/20 flex items-center justify-center text-torqued-red"><X size={26} /></div>
              <h2 className="text-2xl font-black tracking-tight">Link unavailable</h2>
              <p className="text-sm text-muted">This booking link isn't active right now. You can still book with any Torqued workshop below.</p>
              <Button fullWidth className="bg-torqued-red text-white mt-2" onClick={() => setDirectBookError(false)}>Browse All Workshops</Button>
            </div>
          ) : !directBookProfile ? (
            <div className="text-center space-y-3">
              <div className="w-10 h-10 border-4 border-torqued-red border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-muted font-bold">Loading workshop profile…</p>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-xl">
              <div className="h-28 bg-gradient-to-br from-torqued-red/20 to-background" />
              <div className="px-7 pb-7 -mt-12 space-y-5">
                <img src={directBookProfile.logo} alt={directBookProfile.name} className="w-20 h-20 rounded-2xl object-cover ring-4 ring-card shadow-lg" />
                <div className="space-y-1">
                  <h2 className="text-2xl font-black tracking-tight">{directBookProfile.name}</h2>
                  {directBookProfile.address && (
                    <p className="text-xs text-muted flex items-center gap-1"><MapPin size={12} className="text-torqued-red shrink-0" />{directBookProfile.address}</p>
                  )}
                  <div className="flex items-center gap-1.5 pt-1">
                    <Star size={13} className="text-yellow-400 fill-current" />
                    <span className="text-sm font-bold">{directBookProfile.rating}</span>
                    <span className="text-xs text-muted">({directBookProfile.reviews} reviews)</span>
                  </div>
                </div>
                <p className="text-xs text-muted leading-relaxed border-t border-border pt-4">
                  You've been invited to book directly with <span className="text-foreground font-semibold">{directBookProfile.name}</span>. Your quote and job will go straight to this workshop — no need to choose from a list.
                </p>
                <Button fullWidth size="lg" className="bg-torqued-red text-white h-14 rounded-2xl shadow-xl shadow-torqued-red/10" onClick={() => setDirectBookConfirmed(true)}>
                  Book with {directBookProfile.name} →
                </Button>
                <button
                  className="w-full text-center text-xs text-muted hover:text-foreground underline"
                  onClick={() => setDirectBookProfile(null)}
                >
                  Not what you're after? Browse all workshops instead
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Full-screen standalone quote page — no portal chrome
  if (quoteOnlyMode) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-lg space-y-6">
          <Logo />
          {!quoteReview ? (
            <div className="text-center space-y-3">
              <div className="w-10 h-10 border-4 border-torqued-red border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-sm text-muted font-bold">Loading your quote…</p>
            </div>
          ) : (
            <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 shadow-xl">
              {renderQuoteCard()}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={cn(
      "cust-ui font-raleway min-h-screen transition-colors duration-300 flex flex-col",
      "bg-background text-foreground"
    )}>
      <nav className="px-6 md:px-12 flex justify-between items-center h-20 sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border relative group transition-all">
        {/* Subtle top glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-px bg-gradient-to-r from-transparent via-torqued-red/30 to-transparent" />
        
        <button onClick={() => onBack ? onBack() : (window.location.href = '/')} className="focus:outline-none hover:opacity-80 transition-opacity">
          <Logo />
        </button>
        <div className="flex gap-4 items-center">
          <div className="hidden sm:flex bg-card p-1 rounded-xl border border-border">
            {[
              { name: 'light', icon: Sun },
              { name: 'dark', icon: Moon },
              { name: 'system', icon: Monitor },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.name}
                  onClick={() => setTheme(t.name as any)}
                  className={cn(
                    "p-2 rounded-lg transition-all",
                    theme === t.name 
                      ? "bg-torqued-red text-white shadow-lg shadow-torqued-red/20" 
                      : "text-muted hover:text-foreground hover:bg-background"
                  )}
                  title={t.name.charAt(0).toUpperCase() + t.name.slice(1)}
                >
                  <Icon size={14} />
                </button>
              );
            })}
          </div>

          <div className="flex gap-2 items-center">
            <Button
              variant="outline"
              size="sm"
              className={cn("text-[10px] font-bold uppercase tracking-widest border-border transition-all", view === 'profile' ? 'bg-torqued-red text-white border-torqued-red' : 'text-foreground hover:text-torqued-red hover:bg-card')}
              onClick={() => setView('profile')}
              title="Manage profile and permissions"
            >
              <Settings size={14} className="mr-1.5" /> Profile
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="text-foreground hover:text-torqued-red hover:bg-card rounded-full px-6 font-bold uppercase tracking-widest text-[10px] border-border transition-all"
              onClick={() => {
                setStep(1);
                setView(view === 'quote' ? 'dashboard' : 'quote');
              }}
            >
              {view === 'quote' ? <><Car size={16} className="mr-2" /> My Garage</> : <><Wrench size={16} className="mr-2" /> Get Quote</>}
            </Button>
          </div>
        </div>
      </nav>

      {rescheduleAcceptState !== 'idle' && (
        <div className={`w-full px-4 py-3 text-sm font-bold text-center ${rescheduleAcceptState === 'done' ? 'bg-emerald-500/10 text-emerald-600 border-b border-emerald-500/20' : rescheduleAcceptState === 'error' ? 'bg-torqued-red/10 text-torqued-red border-b border-torqued-red/20' : 'bg-muted/10 text-muted border-b border-border'}`}>
          {rescheduleAcceptState === 'loading' && 'Confirming your reschedule…'}
          {rescheduleAcceptState === 'done' && `Reschedule confirmed. New appointment: ${rescheduleAcceptDate}. Your mechanic has been notified.`}
          {rescheduleAcceptState === 'error' && 'Could not confirm reschedule — the link may have expired. Please contact us directly.'}
        </div>
      )}

      {/* Vehicle claim flow — triggered by ?claim=<token> invite link */}
      {(claimToken || claimInfo || claimDone || claimError) && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="w-full max-w-sm bg-card border border-border rounded-3xl shadow-2xl p-6 space-y-5">
            <div className="text-center space-y-2">
              <div className="torqued-badge text-[10px] w-fit mx-auto mb-2">VEHICLE INVITE</div>
              {claimDone ? (
                <>
                  <div className="w-14 h-14 bg-emerald-500 rounded-2xl flex items-center justify-center mx-auto text-white text-2xl">✓</div>
                  <h3 className="text-xl font-black tracking-tight">Vehicle claimed!</h3>
                  <p className="text-sm text-muted">It's now in your Torqued garage. You can view its full service history and get quotes.</p>
                  <button onClick={() => { setClaimToken(null); setClaimInfo(null); setClaimDone(false); setView('dashboard'); }} className="w-full mt-2 py-2.5 rounded-xl bg-torqued-red text-white text-sm font-black hover:bg-red-600 transition-all">Go to My Garage →</button>
                </>
              ) : claimError ? (
                <>
                  <h3 className="text-lg font-black tracking-tight text-torqued-red">Invite error</h3>
                  <p className="text-sm text-muted">{claimError}</p>
                </>
              ) : !claimInfo ? (
                <div className="py-6 flex flex-col items-center gap-3">
                  <div className="w-5 h-5 border-2 border-torqued-red/30 border-t-torqued-red rounded-full animate-spin" />
                  <p className="text-sm text-muted">Loading invite…</p>
                </div>
              ) : (
                <>
                  <h3 className="text-xl font-black tracking-tight">You've been sent a vehicle</h3>
                  <div className="p-3 bg-torqued-red/8 border border-torqued-red/20 rounded-xl">
                    <p className="text-sm font-bold text-foreground">{claimInfo.vehicleLabel}</p>
                    <p className="text-[10px] font-mono text-muted uppercase tracking-widest">{claimInfo.rego}</p>
                  </div>
                  <p className="text-xs text-muted leading-relaxed">Including its full service history. To claim it, we'll send a 6-digit code to <strong className="text-foreground">{claimInfo.recipientEmail}</strong>.</p>
                  {claimCodeError && <p role="alert" className="text-xs text-torqued-red font-bold">{claimCodeError}</p>}
                  {claimOtpSent ? (
                    <div className="space-y-3 pt-2">
                      <input
                        type="tel" maxLength={6} value={claimOtp} onChange={e => setClaimOtp(e.target.value.replace(/\D/g, ''))}
                        placeholder="000000"
                        className="w-full text-center text-2xl font-black tracking-[0.4em] px-4 py-3 rounded-xl bg-background border border-border focus:outline-none focus:border-torqued-red/50"
                      />
                                            <button
                        disabled={claimLoading || claimOtp.length !== 6}
                        onClick={async () => {
                          setClaimLoading(true); setClaimCodeError(null);
                          try {
                            // The code proves they're the person invited; this claims the car and signs them in.
                            const cr = await fetch('/api/customer/claim-transfer', {
                              method: 'POST', headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ token: claimToken, code: claimOtp }),
                            });
                            const cd = await cr.json();
                            if (!cr.ok) { setClaimCodeError(cd.error || 'Could not claim vehicle.'); return; }
                            const cars = (cd.vehicles || []).map((v: any) => ({ ...v, id: v.rego, variant: v.variant ?? undefined, mileage: v.mileage ?? 0, thumbnail: v.thumbnail ?? undefined }));
                            setCustomerOwnerId(cd.ownerId);
                            setCustomerEmail(cd.email);
                            persistCustomerSession({ ownerId: cd.ownerId, email: cd.email, rego: cd.rego, vehicles: cars, token: cd.customerToken, pkGrant: cd.pkGrant });
                            setGarageVehicles(cars);
                            setClaimDone(true);
                          } catch { setClaimCodeError('Something went wrong — please try again.'); }
                          finally { setClaimLoading(false); }
                        }}
                        className="w-full py-2.5 rounded-xl bg-torqued-red text-white text-sm font-black disabled:opacity-40 hover:bg-red-600 transition-all flex items-center justify-center gap-2"
                      >
                        {claimLoading ? <><div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Verifying…</> : 'Claim Vehicle'}
                      </button>
                    </div>
                  ) : (
                    <button
                      disabled={claimLoading}
                      onClick={async () => {
                        setClaimLoading(true); setClaimCodeError(null);
                        try {
                          const r = await fetch('/api/customer/transfer-code', {
                            method: 'POST', headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ token: claimToken }),
                          });
                          const d = await r.json();
                          if (!r.ok) { setClaimCodeError(d.error || 'Could not send code.'); return; }
                          setClaimOtpSent(true);
                        } catch { setClaimCodeError('Network error — try again.'); }
                        finally { setClaimLoading(false); }
                      }}
                      className="w-full py-2.5 rounded-xl bg-torqued-red text-white text-sm font-black disabled:opacity-40 hover:bg-red-600 transition-all flex items-center justify-center gap-2"
                    >
                      {claimLoading ? <><div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />Sending…</> : 'Send me a code →'}
                    </button>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}

      <main className="flex-1 max-w-4xl mx-auto w-full p-6 py-8 md:py-16">
        <AnimatePresence mode="wait">
          {view === 'quote' ? renderStep() : view === 'profile' ? renderProfile() : renderDashboard()}
        </AnimatePresence>
      </main>

      {/* Load mechanic access on profile view mount */}
      <> {view === 'profile' && !accessLoading && mechanicAccess.length === 0 && (customerOwnerId || garageVehicles.length > 0) && (() => { setTimeout(loadMechanicAccess, 0); return null; })()}</>

      {/* Verification overlay for registered plates */}
      <AnimatePresence>
        {showVerificationRequired && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowVerificationRequired(false)}
              className="absolute inset-0 bg-background/90 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-card border border-border shadow-2xl rounded-3xl overflow-hidden text-center p-8 space-y-6"
            >
              <div className="w-16 h-16 bg-torqued-red/10 text-torqued-red rounded-full flex items-center justify-center mx-auto shadow-inner">
                <Lock size={32} />
              </div>
              
              <div className="space-y-2">
                <h3 className="text-2xl font-black tracking-tighter leading-tight text-foreground">Car History Locked 🔒</h3>
                <p className="text-sm text-muted text-balance mx-auto">
                  This vehicle's records are protected on Torqued. To proceed and schedule services, verify your email login.
                </p>
              </div>

              <div className="p-4 bg-background/50 border border-border rounded-xl text-left space-y-1">
                <span className="text-[10px] uppercase font-black tracking-widest text-muted">Awaiting Verification Owner</span>
                <p className="text-xs font-bold text-foreground truncate">{verifiedEmailTarget || 'S**@g****.com'}</p>
              </div>

              <div className="space-y-3">
                <Button
                  fullWidth
                  size="lg"
                  className="bg-torqued-red text-white uppercase tracking-widest font-black text-[10px] h-12"
                  onClick={() => {
                    setShowVerificationRequired(false);
                    setTimeout(() => handleRegoLookup(), 100);
                  }}
                >
                  Try Again
                </Button>
                <Button 
                  variant="ghost" 
                  fullWidth 
                  className="text-[10px] text-muted tracking-widest uppercase font-black hover:text-foreground h-10"
                  onClick={() => setShowVerificationRequired(false)}
                >
                  Cancel
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Verified Review Modal */}
      <AnimatePresence>
        {reviewCtx && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-md bg-card border border-border rounded-3xl p-8 space-y-5 shadow-2xl text-center"
            >
              {reviewDone ? (
                <>
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400"><CheckCircle2 size={32} /></div>
                  <h3 className="text-2xl font-black tracking-tight">Thanks for your review!</h3>
                  <p className="text-sm text-muted">Your verified review helps other NZ drivers choose with confidence.</p>
                  <Button fullWidth className="bg-torqued-red text-white" onClick={() => { setReviewCtx(null); setReviewDone(false); }}>Done</Button>
                </>
              ) : (
                <>
                  <h3 className="text-2xl font-black tracking-tight">Rate your service</h3>
                  <p className="text-sm text-muted">How was your experience? Your review is verified against a real booking.</p>
                  <div className="flex justify-center gap-2 py-2">
                    {[1,2,3,4,5].map(n => (
                      <button key={n} onClick={() => setReviewRating(n)} className="transition-transform active:scale-90">
                        <Star size={36} className={n <= reviewRating ? 'text-yellow-400 fill-current' : 'text-muted/30'} />
                      </button>
                    ))}
                  </div>
                  <textarea
                    value={reviewComment}
                    onChange={e => setReviewComment(e.target.value)}
                    placeholder="Tell us about the work, communication, value… (optional)"
                    className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red min-h-[90px]"
                  />
                  {reviewError && <p className="text-sm text-torqued-red text-center font-semibold" role="alert">{reviewError}</p>}
                  <div className="flex gap-3">
                    <Button fullWidth className="bg-torqued-red text-white" onClick={async () => {
                      setReviewError(null);
                      try {
                        const r = await customerFetch('/api/reviews/submit', {
                          method: 'POST', headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ bookingId: reviewCtx.bookingId, rating: reviewRating, comment: reviewComment, reviewToken: reviewCtx.reviewToken }),
                        });
                        if (r.ok) { setReviewDone(true); return; }
                        const d = await r.json().catch(() => ({}));
                        setReviewError(r.status === 401 || r.status === 404
                          ? 'Sign in to My Garage, then open the review link again.'
                          : (d.error || 'Could not send your review. Please try again.'));
                      } catch { setReviewError('Could not send your review. Please try again.'); }
                    }}>Submit Review</Button>
                    <Button variant="ghost" onClick={() => setReviewCtx(null)}>Skip</Button>
                  </div>
                </>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* New Customer Registration Modal */}
      <AnimatePresence>
        {showNewCustomerForm && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-md bg-card border border-border rounded-3xl p-8 space-y-6 shadow-2xl"
            >
              <div className="space-y-1">
                <h3 className="text-2xl font-black tracking-tight">Welcome to Torqued</h3>
                {carjamVehicle ? (
                  <p className="text-sm text-muted">We've identified your <span className="font-semibold text-foreground">{carjamVehicle.year} {carjamVehicle.make} {carjamVehicle.model}</span>. Enter your details to create your account.</p>
                ) : (
                  <p className="text-sm text-muted">We found your plate in our system. Enter your details to create your account.</p>
                )}
              </div>

              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="First name"
                  value={newCustomerName}
                  onChange={e => setNewCustomerName(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-4 h-12 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red"
                />
                <input
                  type="email"
                  placeholder="Email address"
                  value={newCustomerEmail}
                  onChange={e => setNewCustomerEmail(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-4 h-12 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red"
                />
                <input
                  type="tel"
                  placeholder="Phone number (e.g. 021 123 4567)"
                  value={newCustomerPhone}
                  onChange={e => setNewCustomerPhone(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-4 h-12 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red"
                />
              </div>

              {newCustomerError && (
                <p className="text-xs text-torqued-red font-bold">{newCustomerError}</p>
              )}

              <div className="flex gap-3">
                <Button
                  fullWidth
                  disabled={newCustomerLoading}
                  className="bg-torqued-red text-white"
                  onClick={async () => {
                    if (!newCustomerName || !newCustomerEmail) {
                      setNewCustomerError('Name and email are required.');
                      return;
                    }
                    setNewCustomerLoading(true);
                    setNewCustomerError(null);
                    try {
                      const res = await fetch('/api/customer/register', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          rego: rego.toUpperCase().trim(),
                          name: newCustomerName,
                          email: newCustomerEmail,
                          phone: newCustomerPhone,
                        }),
                      });
                      const data = await res.json();
                      if (!res.ok) { setNewCustomerError(data.error || 'Registration failed'); return; }
                      setUserName(newCustomerName);
                      setCustomerEmail(newCustomerEmail);
                      setShowNewCustomerForm(false);
                      setOtpSentEmail(data.maskedEmail || newCustomerEmail);
                      setShowOTPModal(true);
                    } catch {
                      setNewCustomerError('Could not connect. Please try again.');
                    } finally {
                      setNewCustomerLoading(false);
                    }
                  }}
                >
                  {newCustomerLoading ? 'Creating account...' : 'Get Started →'}
                </Button>
                <Button variant="ghost" onClick={() => setShowNewCustomerForm(false)}>Cancel</Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Magic-link verifying overlay */}
      <AnimatePresence>
        {magicVerifying && (
          <div className="fixed inset-0 z-[130] flex items-center justify-center bg-background">
            <div className="text-center space-y-4">
              <div className="w-12 h-12 border-4 border-torqued-red border-t-transparent rounded-full animate-spin mx-auto" />
              <p className="text-muted font-bold text-sm uppercase tracking-widest">Verifying your link…</p>
            </div>
          </div>
        )}
      </AnimatePresence>

      {/* Manual vehicle entry — shown when rego lookup returns 404 */}
      <AnimatePresence>
        {showManualVehicle && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="w-full max-w-md bg-card border border-border rounded-3xl p-8 space-y-6 shadow-2xl"
            >
              <div className="space-y-1">
                <h3 className="text-2xl font-black tracking-tight">Enter your vehicle details</h3>
                <p className="text-sm text-muted">We couldn't find <span className="font-bold text-foreground">{rego.toUpperCase()}</span> in our registry — no worries, just fill this in and we'll get you sorted.</p>
              </div>
              <div className="space-y-3">
                <input
                  type="number"
                  placeholder="Year (e.g. 2018)"
                  min={1980} max={new Date().getFullYear() + 1}
                  value={manualYear}
                  onChange={e => setManualYear(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-4 h-12 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red"
                />
                <input
                  type="text"
                  placeholder="Make (e.g. Toyota)"
                  value={manualMake}
                  onChange={e => setManualMake(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-4 h-12 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red"
                />
                <input
                  type="text"
                  placeholder="Model (e.g. Corolla)"
                  value={manualModel}
                  onChange={e => setManualModel(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-4 h-12 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red"
                />
                <input
                  type="text"
                  placeholder="Submodel / variant (e.g. GX, Limited — optional)"
                  value={manualSubmodel}
                  onChange={e => setManualSubmodel(e.target.value)}
                  className="w-full bg-background border border-border rounded-xl px-4 h-12 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red"
                />
              </div>
              {manualVehicleError && <p className="text-xs text-torqued-red font-bold">{manualVehicleError}</p>}
              <div className="flex gap-3">
                <Button variant="outline" fullWidth onClick={() => { setShowManualVehicle(false); setManualVehicleError(null); }}>Back</Button>
                <Button
                  fullWidth
                  className="bg-torqued-red text-white"
                  disabled={!manualMake || !manualModel || manualVehicleLoading}
                  onClick={async () => {
                    setManualVehicleLoading(true);
                    setManualVehicleError(null);
                    try {
                      const res = await fetch('/api/customer/manual-vehicle', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                          rego: rego.toUpperCase().trim(),
                          year: manualYear ? Number(manualYear) : null,
                          make: manualMake.trim(),
                          model: manualModel.trim(),
                          submodel: manualSubmodel.trim() || null,
                        }),
                      });
                      const data = await res.json();
                      if (!res.ok) { setManualVehicleError(data.error || 'Could not save vehicle'); return; }
                      setShowManualVehicle(false);
                      // isNew will always be true for manually entered vehicles without an owner
                      if (customerOwnerId) {
                        await loadVehicleByRego(rego.toUpperCase().trim());
                      } else {
                        openNewCustomerForm();
                      }
                    } catch {
                      setManualVehicleError('Could not connect. Please try again.');
                    } finally {
                      setManualVehicleLoading(false);
                    }
                  }}
                >
                  {manualVehicleLoading ? 'Saving…' : 'Continue →'}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Batch service-history review modal */}
      <AnimatePresence>
        {showBatchReview && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 20 }}
              className="w-full max-w-2xl max-h-[88vh] overflow-y-auto bg-card border border-border rounded-3xl p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-black tracking-tight">Review imported records</h3>
                  <p className="text-xs text-muted">Edit anything the AI got wrong, remove unwanted rows, then save to your vehicle.</p>
                </div>
                <button onClick={() => { if (!batchSaving) { setShowBatchReview(false); setParsedBatch([]); } }} className="text-muted hover:text-foreground text-2xl leading-none">×</button>
              </div>

              {batchProgress && (
                <div className="space-y-1.5">
                  <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-muted">
                    <span>Reading files…</span><span>{batchProgress.done} / {batchProgress.total}</span>
                  </div>
                  <div className="h-1.5 bg-background rounded-full overflow-hidden"><div className="h-full bg-torqued-red transition-all" style={{ width: `${(batchProgress.done / batchProgress.total) * 100}%` }} /></div>
                </div>
              )}

              {parsedBatch.length === 0 && !batchProgress && <p className="text-sm text-muted italic text-center py-8">No records parsed.</p>}

              <div className="space-y-3">
                {parsedBatch.map(r => (
                  <div key={r.id} className="p-3 bg-background border border-border rounded-2xl space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted/60 truncate">{r.fileName}</p>
                      <button onClick={() => removeBatchRecord(r.id)} className="text-torqued-red text-[10px] font-bold hover:underline">Remove</button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input value={r.date} onChange={e => updateBatchRecord(r.id, 'date', e.target.value)} placeholder="Date" className="bg-card border border-border rounded-lg px-2.5 h-9 text-xs" />
                      <input value={r.mileage} onChange={e => updateBatchRecord(r.id, 'mileage', e.target.value)} placeholder="Mileage (km)" className="bg-card border border-border rounded-lg px-2.5 h-9 text-xs" />
                      <input value={r.service} onChange={e => updateBatchRecord(r.id, 'service', e.target.value)} placeholder="Work done" className="bg-card border border-border rounded-lg px-2.5 h-9 text-xs col-span-2" />
                      <input value={r.provider} onChange={e => updateBatchRecord(r.id, 'provider', e.target.value)} placeholder="Provider" className="bg-card border border-border rounded-lg px-2.5 h-9 text-xs" />
                      <input value={r.price} onChange={e => updateBatchRecord(r.id, 'price', e.target.value)} placeholder="Price" className="bg-card border border-border rounded-lg px-2.5 h-9 text-xs" />
                      <input value={r.notes} onChange={e => updateBatchRecord(r.id, 'notes', e.target.value)} placeholder="Notes" className="bg-card border border-border rounded-lg px-2.5 h-9 text-xs col-span-2" />
                    </div>
                  </div>
                ))}
              </div>

              {receiptError && <p className="text-xs text-torqued-red font-bold">{receiptError}</p>}
              <div className="flex gap-3 pt-1">
                <Button variant="ghost" fullWidth disabled={batchSaving} onClick={() => { setShowBatchReview(false); setParsedBatch([]); }}>Cancel</Button>
                <Button fullWidth className="bg-torqued-red text-white" disabled={batchSaving || !!batchProgress || parsedBatch.length === 0} onClick={saveBatch}>
                  {batchSaving ? 'Saving…' : `Save ${parsedBatch.length} record${parsedBatch.length === 1 ? '' : 's'}`}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>



      {/* Upload or Add Service History sheet */}
      <AnimatePresence>
        {showHistorySheet && (
          <div className="fixed inset-0 z-[125] flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-sm" onClick={() => { setShowHistorySheet(false); setShowHistoryEntry(false); setEditingLogIdx(null); }}>
            <motion.div
              initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}
              className="w-full max-w-md bg-card border border-border rounded-t-3xl sm:rounded-3xl shadow-2xl flex flex-col max-h-[88vh]"
              onClick={e => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 pt-6 pb-4 shrink-0">
                <div className="flex items-center gap-2">
                  {(showHistoryEntry || editingLogIdx !== null) && (
                    <button onClick={() => { setShowHistoryEntry(false); setEditingLogIdx(null); }} className="text-muted hover:text-foreground">
                      <ArrowLeft size={16} />
                    </button>
                  )}
                  <h3 className="text-lg font-black tracking-tight">
                    {editingLogIdx !== null ? 'Edit Record' : showHistoryEntry ? 'Add Record' : 'Service History'}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  {!showHistoryEntry && editingLogIdx === null && (
                    <button
                      onClick={() => { setEntryDate(''); setEntryService(''); setEntryProvider(''); setEntryMileage(''); setEntryPrice(''); setEntryNotes(''); setShowHistoryEntry(true); }}
                      className="h-7 px-3 text-[10px] font-black rounded-lg bg-torqued-red/10 text-torqued-red hover:bg-torqued-red/20 transition-all flex items-center gap-1"
                    >
                      <Plus size={11} /> Enter Manually
                    </button>
                  )}
                  <button onClick={() => { setShowHistorySheet(false); setShowHistoryEntry(false); setEditingLogIdx(null); }} className="text-muted hover:text-foreground text-2xl leading-none">×</button>
                </div>
              </div>

              {/* Scrollable body */}
              <div className="overflow-y-auto flex-1 px-6 pb-6 space-y-3">

                {/* List view */}
                {!showHistoryEntry && editingLogIdx === null && (
                  <>
                    <button
                      onClick={() => { setShowHistorySheet(false); document.getElementById('history-upload-input')?.click(); }}
                      className="w-full flex items-center gap-3 p-3 rounded-2xl border border-dashed border-border hover:border-torqued-red/40 hover:bg-torqued-red/5 transition-all text-left"
                    >
                      <div className="w-8 h-8 rounded-xl bg-torqued-red/10 flex items-center justify-center shrink-0">
                        <Upload size={15} className="text-torqued-red" />
                      </div>
                      <div>
                        <p className="text-xs font-bold">Scan Receipt</p>
                        <p className="text-[10px] text-muted">Upload a photo or PDF — we'll extract the details automatically.</p>
                      </div>
                    </button>
                    {manualHistory.length === 0 ? (
                      <p className="text-xs text-muted text-center py-4">No records yet. Add one above.</p>
                    ) : (
                      <div className="space-y-2">
                        {[...manualHistory].sort((a, b) => parseServiceDate(b.date) - parseServiceDate(a.date)).map((item, idx) => {
                          const originalIdx = manualHistory.indexOf(item);
                          const isTorqued = item.source_type === 'torqued_job';
                          return (
                            <div key={idx} className="p-3 bg-background rounded-xl border border-border">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0 flex-1">
                                  <p className="text-xs font-bold truncate">{item.service}</p>
                                  <p className="text-[10px] text-muted">{item.date}{item.provider ? ` · ${item.provider}` : ''}{item.mileage ? ` · ${Number(item.mileage).toLocaleString()} km` : ''}</p>
                                  {item.price && <p className="text-[10px] font-bold text-torqued-red mt-0.5">{String(item.price).startsWith('$') ? item.price : `$${item.price}`}</p>}
                                </div>
                                {!isTorqued && (
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      onClick={() => { setEditingLogIdx(idx); setEditLogDate(item.date||''); setEditLogService(item.service||''); setEditLogProvider(item.provider||''); setEditLogMileage(item.mileage||''); setEditLogPrice(item.price||''); setEditLogNotes(item.notes||''); }}
                                      className="p-1.5 hover:bg-card rounded-lg text-muted hover:text-foreground transition-colors"
                                    ><Edit2 size={12} /></button>
                                    <button
                                      onClick={() => { setManualHistory(prev => prev.filter((_, i) => i !== originalIdx)); setHistoryVersion(v => v + 1); }}
                                      className="p-1.5 hover:bg-torqued-red/10 rounded-lg text-muted hover:text-torqued-red transition-colors"
                                    ><Plus size={12} className="rotate-45" /></button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                    {manualHistory.length > 0 && (
                      <Button variant="outline" size="sm" fullWidth className="border-border text-foreground mt-1 flex items-center justify-center gap-1.5" onClick={generateServiceHistoryPDF}>
                        <Download size={13} className="shrink-0" /> Export Service History (PDF)
                      </Button>
                    )}
                  </>
                )}

                {/* Add form */}
                {showHistoryEntry && editingLogIdx === null && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted">Date *</label>
                        <input type="date" value={entryDate} onChange={e => setEntryDate(e.target.value)}
                          className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:border-torqued-red transition-all" />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted">Mileage (km)</label>
                        <input type="text" value={entryMileage} onChange={e => setEntryMileage(e.target.value)} placeholder="e.g. 103000"
                          className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:border-torqued-red transition-all" />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted">Service Performed *</label>
                      <input type="text" value={entryService} onChange={e => setEntryService(e.target.value)} placeholder="e.g. Oil & filter change"
                        className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:border-torqued-red transition-all" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted">Provider</label>
                        <input type="text" value={entryProvider} onChange={e => setEntryProvider(e.target.value)} placeholder="e.g. Precision Mech"
                          className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:border-torqued-red transition-all" />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted">Price</label>
                        <input type="text" value={entryPrice} onChange={e => setEntryPrice(e.target.value)} placeholder="e.g. $250"
                          className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:border-torqued-red transition-all" />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black uppercase tracking-widest text-muted">Notes</label>
                      <input type="text" value={entryNotes} onChange={e => setEntryNotes(e.target.value)} placeholder="e.g. Full synthetic oil used"
                        className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:border-torqued-red transition-all" />
                    </div>
                    <div className="flex gap-2 pt-1">
                      <Button variant="ghost" size="sm" onClick={() => setShowHistoryEntry(false)}>Back</Button>
                      <Button size="sm" className="flex-1 bg-torqued-red text-white" disabled={!entryDate || !entryService} onClick={() => {
                        const newItem = { date: entryDate, service: entryService, provider: entryProvider || 'Unknown', mileage: entryMileage, price: entryPrice, notes: entryNotes };
                        setManualHistory(prev => [...prev, newItem].sort((a, b) => parseServiceDate(b.date) - parseServiceDate(a.date)));
                        setHistoryVersion(v => v + 1);
                        setShowHistoryEntry(false);
                        setEntryDate(''); setEntryService(''); setEntryProvider(''); setEntryMileage(''); setEntryPrice(''); setEntryNotes('');
                      }}>Save Record</Button>
                    </div>
                  </div>
                )}

                {/* Edit form */}
                {editingLogIdx !== null && (() => {
                  const sorted = [...manualHistory].sort((a, b) => parseServiceDate(b.date) - parseServiceDate(a.date));
                  const item = sorted[editingLogIdx];
                  const originalIdx = manualHistory.indexOf(item);
                  return (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-black uppercase tracking-widest text-muted">Date</label>
                          <input type="date" value={editLogDate} onChange={e => setEditLogDate(e.target.value)}
                            className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:border-torqued-red transition-all" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-black uppercase tracking-widest text-muted">Mileage (km)</label>
                          <input type="text" value={editLogMileage} onChange={e => setEditLogMileage(e.target.value)}
                            className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:border-torqued-red transition-all" />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted">Service Performed</label>
                        <input type="text" value={editLogService} onChange={e => setEditLogService(e.target.value)}
                          className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:border-torqued-red transition-all" />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="text-[10px] font-black uppercase tracking-widest text-muted">Provider</label>
                          <input type="text" value={editLogProvider} onChange={e => setEditLogProvider(e.target.value)}
                            className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:border-torqued-red transition-all" />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[10px] font-black uppercase tracking-widest text-muted">Price</label>
                          <input type="text" value={editLogPrice} onChange={e => setEditLogPrice(e.target.value)}
                            className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:border-torqued-red transition-all" />
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="text-[10px] font-black uppercase tracking-widest text-muted">Notes</label>
                        <input type="text" value={editLogNotes} onChange={e => setEditLogNotes(e.target.value)}
                          className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground outline-none focus:border-torqued-red transition-all" />
                      </div>
                      <div className="flex gap-2 pt-1">
                        <Button variant="ghost" size="sm" onClick={() => setEditingLogIdx(null)}>Cancel</Button>
                        <Button size="sm" className="flex-1 bg-torqued-red text-white" onClick={async () => {
                          const updated = { ...item, date: editLogDate, service: editLogService, provider: editLogProvider, mileage: editLogMileage, price: editLogPrice, notes: editLogNotes };
                          setManualHistory(prev => prev.map((h, i) => i === originalIdx ? updated : h));
                          setHistoryVersion(v => v + 1);
                          setEditingLogIdx(null);
                          if (item.id) await customerFetch('/api/customer/update-history', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: item.id, fields: { date: editLogDate, service: editLogService, provider: editLogProvider, mileage: editLogMileage, price: editLogPrice } }) }).catch(() => {});
                        }}>Save Changes</Button>
                      </div>
                    </div>
                  );
                })()}

              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Review-and-pay modal (opened from a quote QR / link) */}
      <AnimatePresence>
        {quoteReview && (
          <div className="fixed inset-0 z-[130] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96, y: 20 }}
              className="w-full max-w-lg max-h-[92vh] overflow-y-auto bg-card border border-border rounded-3xl p-6 sm:p-8 space-y-4 shadow-2xl"
            >
              {renderQuoteCard()}
              <button onClick={() => setQuoteReview(null)} className="w-full text-xs text-muted hover:text-foreground">Close</button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Verification Code OTP Modal */}
      <AnimatePresence>
        {ppiOpen && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm" onClick={() => !ppiBusy && setPpiOpen(false)}>
            <div onClick={e => e.stopPropagation()} className="bg-card border border-border rounded-3xl p-7 w-full max-w-md space-y-5 shadow-2xl">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-xl font-black tracking-tight text-foreground">Pre-Purchase Inspection</h3>
                  <p className="text-sm text-muted">$199 flat fee · independent inspection before you buy. Excludes high-voltage (hybrid/EV) battery testing.</p>
                </div>
                <button onClick={() => setPpiOpen(false)} className="text-muted hover:text-foreground text-xl leading-none">✕</button>
              </div>
              <div className="space-y-3">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">Number plate to inspect</label>
                  <input value={ppiRego} onChange={e => setPpiRego(e.target.value.toUpperCase())} placeholder="e.g. ABC123" className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm font-mono tracking-widest text-foreground outline-none focus:border-torqued-red" />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">Choose a workshop</label>
                  <select value={ppiMechId} onChange={e => setPpiMechId(e.target.value)} className="w-full bg-background border border-border rounded-xl px-3 h-11 text-sm text-foreground outline-none focus:border-torqued-red">
                    {ppiWorkshops.map(m => <option key={m.id} value={m.id}>{m.name}{m.suburb ? ` · ${m.suburb}` : ''}</option>)}
                  </select>
                </div>
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-border">
                <span className="text-sm font-bold text-foreground">Total</span>
                <span className="text-xl font-black text-torqued-red font-mono">$199.00</span>
              </div>
              <Button fullWidth className="bg-torqued-red text-white" disabled={ppiBusy || !ppiRego.trim() || !ppiMechId} onClick={bookPPI}>
                {ppiBusy ? 'Opening checkout…' : 'Book & pay $199 →'}
              </Button>
            </div>
          </div>
        )}

        {repairAccept && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm" onClick={() => !repairBusy && setRepairAccept(null)}>
            <div onClick={e => e.stopPropagation()} className="bg-card border border-border rounded-3xl p-7 w-full max-w-md space-y-5 shadow-2xl">
              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <h3 className="text-xl font-black tracking-tight text-foreground">Choose your drop-off</h3>
                  <p className="text-sm text-muted">Earliest dates from {(repairAccept.job as any).mechanicName || 'your workshop'}'s schedule.</p>
                  {(() => { const lead = (repairAccept.job as any).quoteItems?.leadTimeDays; return lead > 0 ? (
                    <p className="text-[11px] text-amber-400 font-bold">Parts lead time: {lead} business day{lead !== 1 ? 's' : ''} — earliest date already adjusted</p>
                  ) : null; })()}
                </div>
                <button onClick={() => setRepairAccept(null)} className="text-muted hover:text-foreground text-xl leading-none">✕</button>
              </div>
              {repairDatesLoading ? (
                <p className="text-sm text-muted italic py-2">Checking availability…</p>
              ) : repairDates.length === 0 ? (
                <p className="text-sm text-muted italic py-2">No published availability — your workshop will confirm a drop-off date after payment.</p>
              ) : (
                <div className="grid grid-cols-3 gap-2">
                  {repairDates.map((d, idx) => (
                    <button key={d.date} onClick={() => setRepairSelectedDate(d.date)}
                      className={cn('relative p-3 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all text-center',
                        repairSelectedDate === d.date ? 'border-torqued-red bg-torqued-red text-white' : 'border-border bg-background text-muted hover:border-torqued-red/40 hover:text-torqued-red')}>
                      {idx === 0 && <span className="absolute -top-2 left-1/2 -translate-x-1/2 bg-emerald-500 text-white text-[7px] px-1.5 py-0.5 rounded-full">Soonest</span>}
                      {d.label}
                    </button>
                  ))}
                </div>
              )}
              {repairDates.length > 0 && (
                <div className="space-y-2">
                  <p className="text-[10px] font-black uppercase tracking-widest text-muted">Preferred drop-off time</p>
                  <div className="grid grid-cols-3 gap-2">
                    {['08:00', '09:00', '10:00', '11:00', '13:00', '14:00'].map(t => (
                      <button key={t} onClick={() => setRepairDropTime(t)}
                        className={cn('p-2 rounded-lg border text-[11px] font-black transition-all text-center',
                          repairDropTime === t ? 'border-torqued-red bg-torqued-red text-white' : 'border-border bg-background text-muted hover:border-torqued-red/40 hover:text-torqued-red')}>
                        {t}
                      </button>
                    ))}
                  </div>
                  <div className="rounded-xl bg-emerald-500/8 border border-emerald-500/20 px-3 py-2 flex items-start gap-2">
                    <Clock size={13} className="text-emerald-500 mt-0.5 shrink-0" />
                    <p className="text-[11px] text-foreground/80">{repairReadyEstimate(repairAccept.job, repairDropTime)}.</p>
                  </div>
                </div>
              )}
              <div className="flex justify-between items-center pt-1 border-t border-border">
                <span className="text-sm font-bold text-foreground">Total</span>
                <span className="text-xl font-black text-torqued-red font-mono">${Number(repairAccept.amount).toFixed(2)}</span>
              </div>
              <Button fullWidth className="bg-torqued-red text-white" disabled={repairBusy || repairDatesLoading} onClick={confirmRepairAccept}>
                {repairBusy ? 'Opening checkout…' : repairSelectedDate ? `Confirm ${repairDates.find(d => d.date === repairSelectedDate)?.label || ''} & pay →` : 'Confirm & pay →'}
              </Button>
            </div>
          </div>
        )}

        {offerPasskey && (
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm" onClick={() => offerPasskey !== 'adding' && setOfferPasskey(null)}>
            <div role="dialog" aria-modal="true" aria-label="Add a passkey" onClick={e => e.stopPropagation()}
              className="font-raleway w-full max-w-sm bg-card border border-border rounded-3xl p-6 space-y-4 shadow-2xl text-center">
              <div className="w-14 h-14 rounded-2xl bg-torqued-red/10 text-torqued-red flex items-center justify-center mx-auto"><KeyRound size={28} /></div>
              {offerPasskey === 'done' ? (<>
                <p className="text-lg font-bold text-foreground">You're set</p>
                <p className="text-sm text-muted">{offerPasskeyMsg} Next time, tap “Sign in with a passkey”.</p>
                <Button fullWidth className="bg-torqued-red text-white normal-case tracking-normal" onClick={() => setOfferPasskey(null)}>Done</Button>
              </>) : (<>
                <p className="text-lg font-bold text-foreground">Skip the code next time?</p>
                <p className="text-sm text-muted">Add a passkey and sign in with Face ID, Touch ID or your phone's screen lock. It syncs to your other devices, and works on a computer by scanning a QR code with your phone.</p>
                {offerPasskey === 'error' && offerPasskeyMsg && <p className="text-xs font-semibold text-torqued-red" role="alert">{offerPasskeyMsg}</p>}
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" className="border-border text-foreground normal-case tracking-normal" disabled={offerPasskey === 'adding'} onClick={() => setOfferPasskey(null)}>Not now</Button>
                  <Button className="bg-torqued-red text-white normal-case tracking-normal" disabled={offerPasskey === 'adding'} onClick={addCustomerPasskey}>{offerPasskey === 'adding' ? 'Adding…' : 'Add passkey'}</Button>
                </div>
              </>)}
            </div>
          </div>
        )}

        {showOTPModal && (
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowOTPModal(false)}
              className="absolute inset-0 bg-background/90 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative w-full max-w-md bg-card border border-border shadow-2xl rounded-3xl overflow-hidden p-8 space-y-6 text-center"
            >
              <div className="w-16 h-16 bg-torqued-red/10 border border-torqued-red/20 text-torqued-red rounded-full flex items-center justify-center mx-auto shadow-inner animate-bounce">
                <Lock size={32} />
              </div>

              <div className="space-y-2">
                <h3 className="text-2xl font-black tracking-tighter leading-tight text-foreground">
                  {returningCustomerName ? `Welcome back, ${returningCustomerName} 👋` : 'Check Your Email 🔐'}
                </h3>
              </div>

              {passkeysSupported() && (
                <div className="space-y-2 font-raleway">
                  <button
                    type="button"
                    disabled={magicVerifying}
                    onClick={() => verifyWithPasskey(rego.toUpperCase().trim())}
                    className="w-full h-12 rounded-xl bg-foreground text-background font-semibold text-sm inline-flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-50 transition-opacity"
                  >
                    <KeyRound size={18} aria-hidden /> {magicVerifying ? 'Waiting for your passkey…' : 'Sign in with a passkey'}
                  </button>
                  <p className="text-xs text-muted">Face ID, Touch ID, Windows Hello — or scan a QR code with your phone.</p>
                  {passkeyError && <p className="text-xs font-semibold text-torqued-red" role="alert">{passkeyError}</p>}
                  <div className="flex items-center gap-3 pt-2 text-[11px] text-muted"><span className="h-px flex-1 bg-border" />or use the emailed code<span className="h-px flex-1 bg-border" /></div>
                </div>
              )}

              <div className="space-y-2">
                <p className="text-xs text-muted leading-relaxed">
                  We sent a 6-digit verification code to
                </p>
                <div className="p-3 bg-muted/40 border border-border rounded-xl">
                  <p className="text-sm font-extrabold text-foreground truncate">{otpSentEmail}</p>
                </div>
                <p className="text-[10px] text-muted leading-relaxed">
                  Enter the code from your email to continue.
                </p>
              </div>

              <div className="space-y-2 text-left">
                <label className="text-[10px] font-black uppercase text-muted tracking-widest block mb-1">6-Digit Verification Code</label>
                <Input 
                  type="text" 
                  maxLength={6}
                  placeholder="E.G. 123456" 
                  value={otpCode}
                  onChange={(e) => {
                    setOtpCode(e.target.value.replace(/\D/g, ''));
                    setOtpVerificationError('');
                  }}
                  className="text-center text-3xl font-display font-black tracking-[0.3em] h-14 bg-background border-border text-foreground dark:text-white"
                />
                {otpVerificationError && (
                  <p className="text-xs font-bold text-torqued-red mt-1">{otpVerificationError}</p>
                )}
              </div>

              <div className="space-y-3 pt-2">
                <Button
                  fullWidth
                  size="lg"
                  className="bg-torqued-red text-white uppercase tracking-widest font-black text-[10px] h-12"
                  onClick={handleConfirmOTP}
                >
                  Verify & Unlock History
                </Button>

                <div className="text-center">
                  {otpResendMsg && <p className="text-[10px] font-bold text-emerald-500 mb-1">{otpResendMsg}</p>}
                  <button
                    disabled={otpResendCooldown > 0}
                    onClick={async () => {
                      setOtpResendMsg(null);
                      setOtpVerificationError('');
                      try {
                        const r = await fetch('/api/customer/send-code', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ rego: rego.toUpperCase().trim() }),
                        });
                        const rd = await r.json();
                        if (r.ok && rd.sent) { setOtpResendMsg('New code sent — check your email.'); setOtpResendCooldown(30); }
                        else { setOtpVerificationError('Could not resend. Please try again.'); }
                      } catch {
                        setOtpVerificationError('Could not resend. Please try again.');
                      }
                    }}
                    className="text-[10px] font-black uppercase tracking-widest text-torqued-red hover:text-red-400 disabled:text-muted/40 disabled:cursor-not-allowed transition-colors"
                  >
                    {otpResendCooldown > 0 ? `Resend code in ${otpResendCooldown}s` : "Didn't get it? Resend code"}
                  </button>
                </div>

                <Button
                  variant="ghost"
                  fullWidth
                  className="text-[10px] text-muted tracking-widest uppercase font-black hover:text-foreground h-10"
                  onClick={() => {
                    setShowOTPModal(false);
                    setOtpCode('');
                    setOtpVerificationError('');
                  }}
                >
                  Cancel
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Customer AI assistant chat modal */}
      <AnimatePresence>
        {chatOpen && (
          <div className="fixed inset-0 z-[110] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-background/80 backdrop-blur-md" onClick={() => setChatOpen(false)}>
            <motion.div
              initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-lg h-[85vh] sm:h-[640px] bg-card border border-border sm:rounded-3xl rounded-t-3xl flex flex-col overflow-hidden shadow-2xl">
              <div className="flex items-center gap-3 p-4 border-b border-border">
                <div className="w-9 h-9 rounded-xl bg-torqued-red/15 flex items-center justify-center"><Sparkles size={18} className="text-torqued-red" /></div>
                <div className="flex-1"><h3 className="font-bold leading-none">Torqued Assistant</h3><p className="text-[11px] text-muted mt-0.5">{vehicle ? `Helping with your ${vehicle.make} ${vehicle.model}` : 'Diagnostic & maintenance help'}</p></div>
                <button onClick={() => setChatOpen(false)} className="p-2 hover:bg-background rounded-lg"><X size={18} className="text-muted" /></button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {chatMessages.length === 0 && (
                  <div className="space-y-3">
                    <Card className="p-4 bg-background border-border"><p className="text-sm text-muted">Tell me what's worrying you about your car, or ask a maintenance question. I can see your vehicles and service history to tailor the answer — then help you book.</p></Card>
                    {chatStarters.map(s => (
                      <button key={s} onClick={() => sendChat(s)} className="w-full text-left text-sm p-3 rounded-xl border border-border bg-background hover:border-torqued-red/30 transition-all flex items-center justify-between gap-2">
                        <span>{s}</span><ChevronRight size={16} className="text-torqued-red shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
                {chatMessages.map((m, i) => (
                  <div key={i} className={cn('flex flex-col', m.role === 'user' ? 'items-end' : 'items-start')}>
                    {m.image && (
                      <img src={m.image} alt="attached" className="max-h-36 rounded-xl object-cover mb-1 border border-border" />
                    )}
                    <div className={cn('max-w-[85%] rounded-2xl px-4 py-2.5 text-sm whitespace-pre-wrap', m.role === 'user' ? 'bg-torqued-red text-white' : 'bg-background border border-border text-foreground')}>
                      {m.text}
                      {m.role === 'assistant' && i === chatMessages.length - 1 && !chatBusy && (
                        <button onClick={() => { setChatOpen(false); setView('quote'); setStep(2); }} className="mt-3 inline-flex items-center gap-1.5 bg-torqued-red text-white text-xs font-bold px-3 py-1.5 rounded-lg">
                          <Wrench size={13} /> Book a service
                        </button>
                      )}
                    </div>
                  </div>
                ))}
                {chatBusy && <div className="flex justify-start"><div className="bg-background border border-border rounded-2xl px-4 py-3 text-sm text-muted">Thinking…</div></div>}
              </div>

              <div className="p-3 border-t border-border space-y-2">
                {chatPhoto && (
                  <div className="relative w-fit">
                    <img src={chatPhoto} alt="pending" className="h-16 rounded-xl object-cover border border-torqued-red/40" />
                    <button onClick={() => setChatPhoto(null)} className="absolute -top-1 -right-1 w-5 h-5 bg-torqued-red rounded-full flex items-center justify-center text-white text-[10px]">✕</button>
                  </div>
                )}
                <div className="flex items-end gap-2">
                  <label className="cursor-pointer flex items-center justify-center w-10 h-10 bg-background border border-border rounded-xl text-muted hover:border-torqued-red hover:text-torqued-red transition-all shrink-0">
                    <Camera size={17} />
                    <input type="file" accept="image/*" className="hidden" onChange={e => {
                      const f = e.target.files?.[0]; if (!f) return;
                      const reader = new FileReader();
                      reader.onload = ev => setChatPhoto(ev.target?.result as string);
                      reader.readAsDataURL(f);
                      e.target.value = '';
                    }} />
                  </label>
                  <textarea
                    value={chatInput} onChange={(e) => setChatInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChat(chatInput); } }}
                    rows={1} placeholder="Ask about your car or attach a photo…"
                    className="flex-1 resize-none bg-background border border-border rounded-xl px-3 py-2.5 text-sm outline-none focus:border-torqued-red text-foreground max-h-28" />
                  <button onClick={() => sendChat(chatInput)} disabled={chatBusy || (!chatInput.trim() && !chatPhoto)} className="w-10 h-10 rounded-xl bg-torqued-red text-white flex items-center justify-center disabled:opacity-40 shrink-0">
                    <Send size={18} />
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Dynamic Email Confirmation Layout Modal */}
      <AnimatePresence>
        {showEmailModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-background/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 15 }}
              className="bg-background border border-border w-full max-w-4xl h-[88vh] rounded-3xl overflow-hidden flex flex-col shadow-2xl relative"
            >
              {/* Header */}
              <div className="p-6 border-b border-border bg-card">
                <div className="flex justify-between items-start gap-4">
                  <div className="space-y-1">
                    <span className="text-[9px] font-black uppercase text-torqued-red tracking-widest leading-none">Otago Service Relay Operations</span>
                    <h3 className="text-xl font-black uppercase tracking-tight text-foreground">Interactive Email & SMS Terminal</h3>
                    <p className="text-xs text-muted">Verify secure consumer dispatches and active Otago mechanic alerts.</p>
                  </div>
                  <button
                    onClick={() => {
                      setShowEmailModal(false);
                      setTestSendStatus('idle');
                    }}
                    className="w-10 h-10 rounded-full bg-card border border-border flex items-center justify-center hover:bg-background text-foreground transition-colors font-bold text-sm"
                  >
                    ✕
                  </button>
                </div>

                {/* Tab Selector */}
                <div className="flex flex-wrap items-center gap-1.5 mt-5 border-t border-border/50 pt-4">
                  {[
                    { id: 'customer', label: '1. Client Confirmation', icon: <Mail size={12} /> },
                    { id: 'mechanic', label: '2. Workshop Dispatch', icon: <Wrench size={12} /> },
                    { id: 'dropoff', label: '3. 12h Dropoff Alert', icon: <Clock size={12} /> },
                    { id: 'service', label: '4. Service Reminder', icon: <Info size={12} /> },
                    { id: 'sms', label: '5. SMS Secure Notice', icon: <Smartphone size={12} /> },
                  ].map(tab => (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setSelectedEmailTab(tab.id as any);
                        setTestSendStatus('idle');
                      }}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold uppercase transition-all",
                        selectedEmailTab === tab.id
                          ? "bg-torqued-red text-white shadow-md shadow-torqued-red/10"
                          : "bg-background text-muted hover:text-foreground hover:bg-muted border border-border/80"
                      )}
                    >
                      {tab.icon}
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* View Content Canvas */}
              <div className="flex-1 bg-zinc-100 p-2 overflow-hidden relative dark:bg-zinc-950">
                {selectedEmailTab === 'sms' ? (
                  <div className="flex items-center justify-center h-full bg-zinc-200 p-4 dark:bg-zinc-900 rounded-2xl overflow-y-auto">
                    <div className="w-full max-w-xs bg-black rounded-[40px] p-4 pt-10 pb-10 shadow-2xl border-[6px] border-zinc-800 relative my-auto">
                      <div className="absolute top-3 left-1/2 -translate-x-1/2 w-20 h-4 bg-black rounded-full flex justify-center items-center">
                        <div className="w-10 h-1 bg-zinc-800 rounded-full" />
                      </div>
                      <div className="bg-zinc-950 rounded-[28px] p-4 text-white min-h-[220px] flex flex-col justify-between font-sans">
                        <div className="flex items-center gap-2 border-b border-zinc-900 pb-2 mb-4">
                          <div className="w-8 h-8 rounded-full bg-torqued-red flex items-center justify-center font-bold text-xs text-white">TQ</div>
                          <div>
                            <p className="text-xs font-bold text-zinc-100">Torqued NZ</p>
                            <p className="text-[9px] text-zinc-500">Secure Direct Notify</p>
                          </div>
                        </div>
                        <div className="bg-zinc-900/80 border border-zinc-800/50 rounded-2xl p-3.5 text-xs text-zinc-200 leading-relaxed font-semibold self-end shadow-md max-w-[90%] relative">
                          {emittedSmsText || (latestBooking ? `TORQUED: Booking Ref #${latestBooking.id} is confirmed for vehicle (${vehicle ? `${vehicle.year} ${vehicle.make} ${vehicle.model}` : vehicle?.rego || ''} - ${vehicle?.rego || ''}). Drop off date is ${latestBooking.date} @ ${selectedTime}.` : 'Booking confirmation SMS will appear here.')}
                        </div>
                        <div className="text-[8px] text-zinc-600 text-center font-mono mt-4">Authorized Otago Dispatch Hub</div>
                      </div>
                    </div>
                  </div>
                ) : (
                  (() => {
                    let activeHtml = '';
                    if (selectedEmailTab === 'customer') activeHtml = emittedEmailHtml || '';
                    else if (selectedEmailTab === 'mechanic') activeHtml = emittedMechanicHtml || '';
                    else if (selectedEmailTab === 'dropoff') activeHtml = emittedDropoffHtml || '';
                    else if (selectedEmailTab === 'service') activeHtml = emittedServiceReminderHtml || '';

                    return (
                      <iframe
                        title="Email Template Sandbox Preview"
                        srcDoc={activeHtml || `
                          <html>
                            <body style="font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; background-color: #150402; color: white; margin: 0; padding: 20px; box-sizing: border-box; text-align: center;">
                              <div>
                                <p style="font-size: 16px; font-weight: bold; margin-bottom: 8px; color: #FF1800; letter-spacing: 0.5px;">⌛ GENERATING DYNAMIC DATA STYLES</p>
                                <p style="font-size: 11px; color: rgba(255,255,255,0.6); max-width: 320px; line-height: 1.5; margin: 0 auto;">Establishing secure connection to mail delivery network. Please confirm booking details if preview results do not update automatically.</p>
                              </div>
                            </body>
                          </html>
                        `}
                        className="w-full h-full border-0 rounded-2xl bg-white"
                        referrerPolicy="no-referrer"
                      />
                    );
                  })()
                )}
              </div>

              {/* SMTP Sandbox Send test console */}
              <div className="p-4 bg-card border-t border-border flex flex-col md:flex-row items-center gap-3.5 justify-between">
                <div className="flex items-center gap-2.5 w-full md:w-auto">
                  <div className="p-2 bg-torqued-red/10 text-torqued-red rounded-xl">
                    <Mail size={16} />
                  </div>
                  <div className="space-y-0.5 text-left">
                    <span className="text-[10px] font-black uppercase text-muted tracking-wide leading-none">SMTP Relay Test</span>
                    <h4 className="text-xs font-extrabold text-foreground leading-none">DELIVER DRAFT COPIES TO INBOX</h4>
                  </div>
                </div>

                <div className="flex gap-2 w-full md:w-auto flex-1 max-w-lg">
                  <input
                    type="email"
                    placeholder="Recipient e.g. sri.140nz@gmail.com"
                    value={testEmailAddress || ''}
                    onChange={(e) => setTestEmailAddress(e.target.value)}
                    className="flex-1 bg-background text-sm px-3 py-2 rounded-xl border border-border focus:outline-none focus:border-torqued-red text-foreground font-semibold placeholder:text-muted/40 h-10"
                  />
                  <Button
                    onClick={handleSendTestSingle}
                    disabled={isSendingTest || selectedEmailTab === 'sms'}
                    className="bg-torqued-red hover:bg-torqued-red/90 text-white font-black text-xs uppercase px-5 rounded-xl shrink-0 h-10 flex gap-2 items-center shadow-lg shadow-torqued-red/10"
                  >
                    {isSendingTest ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-border border-t-white rounded-full animate-spin" />
                        Relaying...
                      </>
                    ) : (
                      <>
                        <Send size={12} />
                        Dispatch live test
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Notifications */}
              {testSendStatus !== 'idle' && (
                <div className={cn(
                  "px-6 py-2.5 border-t text-xs font-bold font-mono tracking-tight text-center sm:text-left",
                  testSendStatus === 'success' ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500" : "bg-red-500/10 border-red-500/20 text-red-500"
                )}>
                  {testSendStatus === 'success' ? '✓ ' : '✗ '} {testSendStatusMsg}
                </div>
              )}

              {/* Close Footer controls */}
              <div className="p-5 border-t border-border bg-card flex justify-between items-center bg-card/50">
                <p className="text-[9px] text-muted font-black uppercase tracking-wider">
                  SPEC: RACING COAL (#150402) & SOLID SCARLET (#FF1800)
                </p>
                <Button
                  onClick={() => {
                    setShowEmailModal(false);
                    setTestSendStatus('idle');
                  }}
                  className="bg-zinc-800 hover:bg-zinc-700 hover:text-white border border border-border text-foreground font-black text-xs uppercase px-6 h-11 rounded-xl shadow-md"
                >
                  Close Terminal
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {view === 'quote' && step < 5 && (
        <div className="p-4 border-t border-border bg-background md:hidden">
          <div className="flex justify-between items-center mb-4">
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5, 6].map(s => (
                <div key={s} className={cn("h-1 w-6 rounded-full", s <= step ? "bg-torqued-red" : "bg-border")} />
              ))}
            </div>
            <span className="text-[10px] font-bold uppercase text-muted">Step {step} of 6</span>
          </div>
        </div>
      )}
    </div>
  );
};

