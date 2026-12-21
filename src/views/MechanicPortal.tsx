import React, { useState, useMemo, useRef } from 'react';
import { jsPDF } from 'jspdf';
import { ImportWizard } from '../components/ImportWizard';
import { VehicleHistory } from '../components/ImportedRecords';
import { AccountPanel } from '../components/AccountPanel';
import { PricedJobs } from '../components/PricedJobs';
import { BookingDatePicker } from '../components/BookingDatePicker';
import { renderPpiReport } from '../lib/ppiReport';
import { checklistHtml, isPpiJob } from '../lib/ppiChecklist';
import { renderDocument, quoteItemLines, money, qrImageUrl, bookingLink, quoteLink, BOOK_HEADING } from '../lib/documents';
import type { PricedJob } from '../lib/jobPricing';
import { DecimalInput } from '../components/DecimalInput';
import { PLANS, LAUNCH_OFFER, planById, PlanTier } from '../plans';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown,
  LayoutDashboard,
  Inbox,
  Calendar as CalendarIcon,
  Package,
  CreditCard,
  User,
  Star,
  TrendingUp,
  Clock,
  CheckCircle2,
  X,
  MoreVertical,
  ChevronRight,
  ChevronLeft,
  AlertCircle,
  ExternalLink,
  Car,
  Search,
  Map,
  Award,
  PenSquare,
  History,
  MessageCircle,
  Trash2,
  Plus,
  Wrench,
  Filter,
  Info,
  Sun,
  Moon,
  Monitor,
  Activity,
  Camera,
  Sparkles,
  HeartPulse,
  LogOut,
  Link2,
  Copy
} from 'lucide-react';
import { Logo } from '../components/Logo';
import { Button } from '../components/Button';
import { Card } from '../components/Card';
import { Input } from '../components/Input';
import { VehicleTimelineAnalysis } from '../components/VehicleTimelineAnalysis';
import { PayoutAccount, savePayoutAccount } from '../components/PayoutAccount';
import { PrePurchaseInspection } from '../components/PrePurchaseInspection';
import { mechanicFetch } from '../lib/mechanicFetch';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';
import { formatCurrency, calculateGST, cn } from '../utils';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { authPasskey, registerPasskey, passkeysSupported, hasPasskey, listPasskeys, deletePasskey, describePasskey, passkeyAutofillSupported, cancelPasskeyRequest, type PasskeyRow } from '../lib/passkey';
import { SERVICES } from '../constants';
import {
  InventoryPart
} from '../types';


// ── Vehicle Health Lookup (mechanic side) ─────────────────────────────────────
type HealthInsight = { title: string; detail: string; severity: 'good' | 'due' | 'overdue' | 'info' };
const VehicleHealthLookup: React.FC<{ mechanicId?: string }> = ({ mechanicId }) => {
  const [rego, setRego] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [insights, setInsights] = React.useState<HealthInsight[] | null>(null);
  const [hasHistory, setHasHistory] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const lookup = async () => {
    const plate = rego.toUpperCase().trim();
    if (!plate) return;
    setLoading(true); setInsights(null); setError(null);
    try {
      const r = await mechanicFetch('/api/ai/health-insights', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rego: plate, mechanic_id: mechanicId }),
      });
      const d = await r.json();
      if (!r.ok) { setError(d.error || 'Could not load vehicle health'); return; }
      setInsights(d.insights || []);
      setHasHistory(d.hasHistory ?? true);
    } catch { setError('Could not connect — please try again.'); }
    finally { setLoading(false); }
  };

  const severityColor = (s: string) =>
    s === 'good' ? 'border-emerald-500/20 bg-emerald-500/5' :
    s === 'due'  ? 'border-amber-500/20 bg-amber-500/5' :
    s === 'overdue' ? 'border-torqued-red/30 bg-torqued-red/5' : 'border-border bg-card';
  const severityIcon = (s: string) => s === 'good' ? '✓' : s === 'overdue' ? '⚠' : s === 'due' ? '🔔' : 'ℹ';
  const severityText = (s: string) =>
    s === 'good' ? 'text-emerald-400' : s === 'due' ? 'text-amber-400' : s === 'overdue' ? 'text-torqued-red' : 'text-muted';

  return (
    <div className="space-y-6 max-w-2xl">
      <Card className="p-6 bg-card border-border space-y-4">
        <div>
          <h3 className="text-lg font-black tracking-tight">Vehicle Health Lookup</h3>
          <p className="text-xs text-muted mt-1">Only available for vehicles that have come through your system — cold quotes, bookings, or past jobs.</p>
        </div>
        <div className="flex gap-3">
          <input
            value={rego} onChange={e => setRego(e.target.value.toUpperCase())}
            onKeyDown={e => e.key === 'Enter' && lookup()}
            placeholder="e.g. ABC123"
            className="flex-1 bg-background border border-border rounded-xl px-4 py-2.5 text-sm font-mono tracking-widest outline-none focus:border-torqued-red/50 text-foreground placeholder:text-muted"
          />
          <Button onClick={lookup} disabled={loading || !rego.trim()} className="bg-torqued-red text-white shrink-0">
            {loading ? 'Analysing…' : 'Look up'}
          </Button>
        </div>
        {error && <p className="text-sm text-torqued-red font-bold">{error}</p>}
      </Card>

      {insights !== null && (
        <div className="space-y-4">
          {!hasHistory && (
            <Card className="p-4 border-amber-500/20 bg-amber-500/5 text-sm text-amber-400 font-medium">
              No service history on file, so we can't say what's due. This is the maker's usual schedule. Ask the customer to add past receipts.
            </Card>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {insights.map((insight, i) => (
              <Card key={i} className={cn('p-4 flex items-start gap-3 border', severityColor(insight.severity))}>
                <div className={cn('w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-base font-bold',
                  insight.severity === 'good' ? 'bg-emerald-500/15' :
                  insight.severity === 'due'  ? 'bg-amber-500/15' :
                  insight.severity === 'overdue' ? 'bg-torqued-red/15' : 'bg-white/5')}>
                  {severityIcon(insight.severity)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className={cn('text-sm font-bold leading-tight', severityText(insight.severity))}>{insight.title}</p>
                  <p className="text-xs text-muted mt-0.5 leading-snug">{insight.detail}</p>
                </div>
                {(insight.severity === 'due' || insight.severity === 'overdue') && (
                  <span className="shrink-0 text-[10px] font-black uppercase tracking-widest text-torqued-red">
                    {insight.severity === 'overdue' ? 'URGENT' : 'SOON'}
                  </span>
                )}
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

const MECH_DARK = {
  '--color-background': '#150402',
  '--color-foreground': '#ffffff',
  '--color-card': 'rgba(255,255,255,0.06)',
  '--color-border': 'rgba(255,255,255,0.12)',
  '--color-muted': 'rgba(255,255,255,0.55)',
} as React.CSSProperties;

// Short job title from quote parts/notes when there are no standard service ids.
// Format a Date as YYYY-MM-DD using LOCAL components (avoids UTC shift from toISOString in +12 NZ).
function localISO(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

const escHtml = (v: any) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

function jobSummaryTitle(j: any): string {
  if ((j?.service_ids || []).includes('ppi')) return 'Pre-Purchase Inspection';
  const qi = j?.quote_items || j?.quoteItems;
  const parts: string[] = Array.isArray(qi?.parts) ? qi.parts.filter((p: any) => p?.name).map((p: any) => String(p.name)) : [];
  const text = (parts.join(' ') + ' ' + (qi?.notes || '') + ' ' + (j?.description || '') + ' ' + (j?.services?.join(' ') || '')).toLowerCase();
  if (/pre.?purchase|ppi/.test(text)) return 'Pre-Purchase Inspection';
  const cats: [RegExp, string][] = [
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
  ];
  for (const [re, label] of cats) if (re.test(text)) return label;
  if (parts.length === 1) return parts[0];
  if (parts.length > 1) return `${parts[0]} + ${parts.length - 1} more`;
  return 'Custom Quote';
}

export const MechanicPortal: React.FC<{ onBack?: () => void }> = ({ onBack }) => {
  const { theme, setTheme } = useTheme();
  const { user, userProfile, isAuthReady, loginMechanic, signUpMechanic, resendMechanicLink, markSubscriptionActive, logout, updateProfile } = useAuth();
  const [mechEmail, setMechEmail] = useState('');
  const [mechPassword, setMechPassword] = useState('');
  const [mechName, setMechName] = useState('');
  const [mechAuthError, setMechAuthError] = useState<string | null>(null);
  const [mechAuthLoading, setMechAuthLoading] = useState(false);
  // Passkeys: sign in (button or the email field's autofill list) and manage them in Profile.
  const signInWithMechanicPasskey = async (autofill = false) => {
    if (!autofill) { setMechAuthError(null); setMechAuthLoading(true); }
    try {
      const r = await authPasskey('mechanic', autofill ? undefined : (mechEmail || undefined), { autofill });
      if (!r.tokenHash) throw new Error('Could not start your session — use your password this time.');
      if (autofill) setMechAuthLoading(true);
      const { error } = await supabase.auth.verifyOtp({ type: 'magiclink', token_hash: r.tokenHash });
      if (error) throw new Error(error.message);
      // AuthContext picks up the session via onAuthStateChange
    } catch (e: any) {
      if (!e?.aborted) setMechAuthError(e?.message || 'Passkey sign-in failed');
    } finally { setMechAuthLoading(false); }
  };
  // Signed out: offer saved passkeys in the email field's autofill list (conditional UI).
  useEffect(() => {
    if (!isAuthReady || user) return;
    let live = true;
    passkeyAutofillSupported().then(ok => { if (ok && live) signInWithMechanicPasskey(true); });
    return () => { live = false; cancelPasskeyRequest(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthReady, user?.id]);
  const [mechPasskeys, setMechPasskeys] = useState<PasskeyRow[] | null>(null);
  const [mechPasskeyBusy, setMechPasskeyBusy] = useState(false);
  const addMechanicPasskey = async (email: string) => {
    setMechPasskeyBusy(true);
    try {
      const r = await registerPasskey('mechanic', email, { displayName: (userProfile as any)?.name || email });
      alert(r.alreadyRegistered ? 'This device already has a passkey for your workshop login.' : r.synced ? 'Passkey added and synced to your other devices. Next time, tap "Sign in with passkey" — or pick it from the email field.' : 'Passkey added on this device.');
      setMechPasskeys(await listPasskeys('mechanic'));
    } catch (e: any) { alert(e?.message || 'Could not add a passkey.'); }
    finally { setMechPasskeyBusy(false); }
  };
  const [mechSignupSent, setMechSignupSent] = useState(false);
  const [showSignupModal, setShowSignupModal] = useState(false);
  const [subPromo, setSubPromo] = useState('');
  const [subPromoError, setSubPromoError] = useState<string | null>(null);
  const [subPromoLoading, setSubPromoLoading] = useState(false);
  // Local override: once activated this session, unlock the dashboard regardless of
  // userProfile load timing (which could be null and silently block the unlock).
  const [justActivated, setJustActivated] = useState(false);
  // Onboarding wizard
  const [onboardingComplete, setOnboardingComplete] = useState<boolean | null>(null);
  // Separate from onboardingComplete: admin-onboarded accounts start with
  // onboarding_complete already true (business details pre-filled by admin) but
  // still need to sign the contract themselves on first login.
  const [agreementSigned, setAgreementSigned] = useState(true);
  const [obStep, setObStep] = useState(0);
  const [obSaving, setObSaving] = useState(false);
  const [obError, setObError] = useState('');
  const [obBank, setObBank] = useState({ name: '', number: '' });   // saved on its own, never with the profile
  const [accountError, setAccountError] = useState(false);
  const [accountTry, setAccountTry] = useState(0);
  const [obLogo, setObLogo] = useState('');
  const [obLogoBusy, setObLogoBusy] = useState(false);
  const [ob, setOb] = useState<{
    name: string; legal_name: string; nzbn: string; address: string; phone: string;
    owner_name: string; owner_phone: string; years_in_trade: string; bio: string;
    labour_rate: number;
    technicians: number; parts_lead_days: number; billing_start_date: string;
    signer_title: string; gst_number: string; wants_wof: boolean; subscription_tier: PlanTier;
  }>({
    name: '', legal_name: '', nzbn: '', address: '', phone: '', owner_name: '', owner_phone: '',
    years_in_trade: '', bio: '',
    labour_rate: 145, technicians: 1, parts_lead_days: 1,
    billing_start_date: (() => { const d = new Date(); d.setDate(d.getDate() + 1); return localISO(d); })(),
    signer_title: '', gst_number: '', wants_wof: false, subscription_tier: 'pro',
  });
  // OTP email verification (step 0)
  const [obEmail, setObEmail] = useState('');
  const [obOtpSent, setObOtpSent] = useState(false);
  const [obOtp, setObOtp] = useState('');
  const [obOtpVerified, setObOtpVerified] = useState(false);
  const [obOtpError, setObOtpError] = useState('');
  const [obOtpLoading, setObOtpLoading] = useState(false);
  // Address autocomplete (onboarding)
  const [addrSuggestions, setAddrSuggestions] = useState<{ display_name: string }[]>([]);
  const [addrTimer, setAddrTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  // Address autocomplete (profile / Workshop Location card)
  const [profileAddrSuggestions, setProfileAddrSuggestions] = useState<{ display_name: string }[]>([]);
  const profileAddrTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // An uploaded logo as a PNG no wider or taller than 600px: every PDF can read it, and it stays small.
  const asLogo = (file: File): Promise<string> => new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 600 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(img.width * scale)); c.height = Math.max(1, Math.round(img.height * scale));
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL('image/png'));
    };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('That file couldn’t be read as an image.')); };
    img.src = url;
  });

  useEffect(() => {
    if (!user) return;
    mechanicFetch(`/api/mechanic/onboarding-status?id=${user.id}`)
      .then(r => r.ok ? r.json() : Promise.reject(new Error('unavailable')))
      .then(d => {
        setAccountError(false);
        setOnboardingComplete(!!d.complete);
        setAgreementSigned(!!d.agreementSigned);
        if (!d.complete) {
          // Pick up where they left off. Bank details are never kept in the browser.
          let draft: any = null;
          try { draft = JSON.parse(localStorage.getItem(`torqued_onboarding_${user.id}`) || 'null'); } catch {}
          setOb(o => {
            const next = { ...o, name: user.user_metadata?.name || o.name, ...(draft?.ob || {}) };
            if (next.billing_start_date < localISO(new Date())) next.billing_start_date = o.billing_start_date;
            return next;
          });
          setObEmail(draft?.email || user.email || '');
          setObOtpVerified(!!draft?.verified);
          setObStep(draft?.step || 0);
          setObLogo(draft?.logo || '');
        } else if (!d.agreementSigned && d.profile) {
          // Admin-onboarded account: business details are already filled in — only
          // the contract-signing step is outstanding, so jump straight to it.
          setOb(o => ({
            ...o,
            name: d.profile.name || o.name, legal_name: d.profile.legal_name || o.legal_name,
            address: d.profile.address || o.address, nzbn: d.profile.nzbn || o.nzbn,
            owner_name: d.profile.owner_name || o.owner_name, owner_phone: d.profile.owner_phone || o.owner_phone,
            phone: d.profile.phone || o.phone, years_in_trade: d.profile.years_in_trade ? String(d.profile.years_in_trade) : o.years_in_trade,
          }));
          setObStep(4);
        }
      })
      .catch(() => setAccountError(true));
  }, [user, accountTry]);

  useEffect(() => {
    if (!user || onboardingComplete !== false) return;
    try { localStorage.setItem(`torqued_onboarding_${user.id}`, JSON.stringify({ step: obStep, ob, email: obEmail, verified: obOtpVerified, logo: obLogo })); } catch {}
  }, [user, onboardingComplete, obStep, ob, obEmail, obOtpVerified, obLogo]);

  // The square logo shown on the booking page, quotes and invoices.
  const uploadWorkshopLogo = async (file: File): Promise<string> => {
    const imageBase64 = await asLogo(file);
    const r = await mechanicFetch('/api/mechanic/profile-photo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mechanicId: user!.id, imageBase64 }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok || !d.url) throw new Error(d.error || 'Could not upload the image.');
    return d.url;
  };

  // Capacity settings
  const [cap, setCap] = useState({ technicians: 1, parts_lead_days: 1, labour_rate: 145, cancellation_notice_hours: 72, cancellation_partial_refund_pct: 80 });
  const [capSaving, setCapSaving] = useState(false);

  // Service packages
  const [packages, setPackages] = useState<any[]>([]);
  const [newPkg, setNewPkg] = useState({
    name: '', price: '', durationMin: '60', description: '', vehicleRef: '',
    baseFee: '', oilLitres: '', oilCostPerL: '', oilGrade: '', filterCost: '',
    includedItems: [] as string[], newIncludedItem: '',
    type: 'standard' as 'standard' | 'transmission',
    transOilLitres: '', transOilCostPerL: '', freight: '', scanToolFee: '',
  });
  const [oilPriceLookupBusy, setOilPriceLookupBusy] = useState(false);
  const lookupOilPrice = async (grade: string) => {
    if (!grade.trim()) { alert('Enter an oil grade first (e.g. 5W-30).'); return; }
    setOilPriceLookupBusy(true);
    try {
      const r = await mechanicFetch('/api/ai/oil-price', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ grade }) });
      const d = await r.json();
      if (d.pricePerLitre) setNewPkg(p => ({ ...p, oilCostPerL: String(d.pricePerLitre) }));
      else alert(d.error || 'Could not retrieve oil price.');
    } catch { alert('Oil price lookup failed.'); }
    finally { setOilPriceLookupBusy(false); }
  };
  const [capacityLookupBusy, setCapacityLookupBusy] = useState(false);
  const lookupServiceData = async () => {
    const ref = (newPkg.vehicleRef || newPkg.name).trim();
    if (!ref) { alert('Enter a vehicle reference or package name first.'); return; }
    setCapacityLookupBusy(true);
    try {
      const r = await mechanicFetch('/api/ai/service-lookup', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: ref, type: newPkg.type }),
      });
      const d = await r.json();
      if (d.error) { alert(d.error); return; }
      setNewPkg(p => ({
        ...p,
        ...(d.oilCapacityL != null ? { oilLitres: String(d.oilCapacityL) } : {}),
        ...(d.oilGrade ? { oilGrade: d.oilGrade } : {}),
        ...(d.oilCostPerL != null ? { oilCostPerL: String(d.oilCostPerL) } : {}),
        ...(d.filterCostNZD != null ? { filterCost: String(d.filterCostNZD) } : {}),
        ...(d.transFluidCapacityL != null ? { transOilLitres: String(d.transFluidCapacityL) } : {}),
        ...(d.transFluidCostPerL != null ? { transOilCostPerL: String(d.transFluidCostPerL) } : {}),
      }));
    } catch { alert('Service data lookup failed.'); }
    finally { setCapacityLookupBusy(false); }
  };

  // Mechanic availability
  const [mechAvailability, setMechAvailability] = useState<{ id: string; day_of_week: number; start_time: string; end_time: string }[]>([]);
  const [closedPeriods, setClosedPeriods] = useState<{ id: string; start_date: string; end_date: string; reason: string }[]>([]);
  const [addAvailModal, setAddAvailModal] = useState<{ dayIdx: number; startTime: string; endTime: string } | null>(null);
  // Staff roster
  type RosterStaff = { id: string; name: string; role?: string | null };
  type RosterShift = { id: string; staff_id: string; shift_date: string; start_time: string; end_time: string; break_start?: string | null; break_end?: string | null };
  const [rosterStaff, setRosterStaff] = useState<RosterStaff[]>([]);
  const [rosterShifts, setRosterShifts] = useState<RosterShift[]>([]);
  const [rosterLoaded, setRosterLoaded] = useState(false);
  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffRole, setNewStaffRole] = useState('');
  const [rosterWeekStart, setRosterWeekStart] = useState<string>(() => {
    const d = new Date(); const day = (d.getDay() + 6) % 7; d.setDate(d.getDate() - day);
    return localISO(d);
  });
  const [shiftModal, setShiftModal] = useState<{ date: string; staffId: string; startTime: string; endTime: string; breakStart: string; breakEnd: string } | null>(null);
  const [newClosedPeriod, setNewClosedPeriod] = useState({ startDate: '', endDate: '', reason: '' });
  const [ohSaving, setOhSaving] = useState(false);
  const [ohStatus, setOhStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  const [ohError, setOhError] = useState<string | null>(null);
  const [closedSaving, setClosedSaving] = useState(false);
  const [closedError, setClosedError] = useState<string | null>(null);
  const [closedSuccess, setClosedSuccess] = useState(false);
  const [capSaveStatus, setCapSaveStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  const [profileSaveStatus, setProfileSaveStatus] = useState<'idle' | 'saved' | 'error'>('idle');
  const [profileSaveError, setProfileSaveError] = useState<string | null>(null);
  const [addressUpdateStatus, setAddressUpdateStatus] = useState<'idle' | 'updating' | 'updated' | 'error'>('idle');
  const [stockReportFrom, setStockReportFrom] = useState(() => { const d = new Date(); d.setMonth(d.getMonth() - 1); return localISO(d); });
  const [stockReportTo, setStockReportTo] = useState(() => localISO(new Date()));
  const [stockReportBusy, setStockReportBusy] = useState(false);
  const [stockReportError, setStockReportError] = useState<string | null>(null);
  const [mechLocating, setMechLocating] = useState(false);
  const [portalLoading, setPortalLoading] = useState(true);
  const [capSaveError, setCapSaveError] = useState<string | null>(null);
  const [operatingHours, setOperatingHours] = useState([
    { dayOfWeek: 0, label: 'Mon', enabled: true,  startTime: '08:00', endTime: '17:00' },
    { dayOfWeek: 1, label: 'Tue', enabled: true,  startTime: '08:00', endTime: '17:00' },
    { dayOfWeek: 2, label: 'Wed', enabled: true,  startTime: '08:00', endTime: '17:00' },
    { dayOfWeek: 3, label: 'Thu', enabled: true,  startTime: '08:00', endTime: '17:00' },
    { dayOfWeek: 4, label: 'Fri', enabled: true,  startTime: '08:00', endTime: '17:00' },
    { dayOfWeek: 5, label: 'Sat', enabled: false, startTime: '08:00', endTime: '12:00' },
    { dayOfWeek: 6, label: 'Sun', enabled: false, startTime: '08:00', endTime: '12:00' },
  ]);

  const [manualQuoteFilter, setManualQuoteFilter] = useState<'queue' | 'sent'>('queue');
  const [chatPhoto, setChatPhoto] = useState<string | null>(null);
  useEffect(() => {
    if (!user) return;
    mechanicFetch(`/api/mechanic/packages?mechanicId=${user.id}`).then(r => r.json()).then(d => setPackages(d.packages || [])).catch(() => {});
  }, [user]);

  // Quote builder
  const [quoteJob, setQuoteJob] = useState<any | null>(null);
  const [qParts, setQParts] = useState<{ name: string; qty: number; unitPrice: number; job?: string; lines?: { label: string; amount: number }[] }[]>([]);
  const pendingJobsRef = useRef<PricedJob[]>([]);
  const [coldJobs, setColdJobs] = useState<PricedJob[]>([]);
  const [coldManual, setColdManual] = useState<string[]>([]);     // jobs with no set price, to price by hand
  const [coldStep, setColdStep] = useState<'details' | 'book'>('details');
  const pendingManualRef = useRef<string[]>([]);
  const [qLabourHours, setQLabourHours] = useState(1);
  const [qLabourRate, setQLabourRate] = useState(145);
  const [qDiscount, setQDiscount] = useState(0);
  const [qOther, setQOther] = useState<{ name: string; amount: number }[]>([]);
  const [qShopFee, setQShopFee] = useState(0);
  const [qLeadTimeDays, setQLeadTimeDays] = useState(0);
  const [qNotes, setQNotes] = useState('');
  // Quote workspace: payment terms, how it'll be paid, online self-booking, booking time, autosave
  const [qTerms, setQTerms] = useState<{ require: string; depositAmount: number }>({ require: 'on_collection', depositAmount: 0 });
  const [qBilling, setQBilling] = useState<'torqued' | 'manual' | ''>('');
  const [qAllowOnline, setQAllowOnline] = useState(false);
  const [qSchedule, setQSchedule] = useState('');
  const [qDraftState, setQDraftState] = useState<{ status: 'idle' | 'saving' | 'saved' | 'error'; at?: string; restored?: string }>({ status: 'idle' });
  const qBaselineRef = useRef<string | null>(null);
  const qDraftTimer = useRef<any>(null);
  // Record-payment dialog + customer transactions panel
  const [payModal, setPayModal] = useState<{ rowId: string; choices?: string[] } | null>(null);
  const [payForm, setPayForm] = useState<{ amount: string; method: string; kind: 'deposit' | 'payment' | 'credit'; note: string; payer: 'customer' | 'account' }>({ amount: '', method: 'eftpos', kind: 'payment', note: '', payer: 'customer' });
  // Bill-to (an insurer, fleet or business paying all or part of a job)
  const BT_BLANK = { accountId: '', type: 'business' as 'business' | 'individual', legalName: '', company: '', name: '', email: '', phone: '', nzbn: '', address: '', amount: '', reference: '' };
  const [btOpen, setBtOpen] = useState(false);
  const [btForm, setBtForm] = useState(BT_BLANK);
  const [btBusy, setBtBusy] = useState(false);
  const [payBusy, setPayBusy] = useState(false);
  const [custPanel, setCustPanel] = useState<any | null>(null);
  // Parts-to-order is cached locally PER MECHANIC so one workshop never sees another's
  // list on a shared browser. Keyed by the signed-in user's id.
  const [partsToOrder, setPartsToOrder] = useState<{ id: string; name: string; qty: number; forRego?: string }[]>([]);
  const partsKey = user?.id ? `torqued_parts_to_order_${user.id}` : null;
  useEffect(() => {
    // Drop any legacy global cache so it can't leak between accounts.
    try { localStorage.removeItem('torqued_parts_to_order'); } catch {}
    if (!partsKey) { setPartsToOrder([]); return; }
    try { setPartsToOrder(JSON.parse(localStorage.getItem(partsKey) || '[]')); } catch { setPartsToOrder([]); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);
  const savePartsToOrder = (list: typeof partsToOrder) => {
    setPartsToOrder(list);
    if (partsKey) { try { localStorage.setItem(partsKey, JSON.stringify(list)); } catch {} }
  };
  // Match a needed part name against current inventory; returns stock qty (or 0)
  const stockFor = (name: string) => {
    if (!name?.trim()) return null;
    const hit = parts.find(p => p.name.trim().toLowerCase() === name.trim().toLowerCase());
    return hit ? hit.quantity : 0;
  };
  const [partLookupBusy, setPartLookupBusy] = useState<number | null>(null);
  const aiLookupPart = async (i: number) => {
    const p = qParts[i]; if (!p.name.trim()) { alert('Type a part name first.'); return; }
    setPartLookupBusy(i);
    try {
      const r = await mechanicFetch('/api/ai/parts-lookup', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: p.name, make: quoteJob?.model }),
      });
      const d = await r.json();
      if (!r.ok) { alert(d.error || 'Lookup failed.'); return; }
      const n = [...qParts];
      n[i] = { ...p, name: d.oemNumber ? `${d.name} (${d.oemNumber})` : (d.name || p.name), unitPrice: d.estPriceNZD || p.unitPrice };
      setQParts(n);
      if (d.suppliers?.length) alert(`${d.name}\nEst. $${d.estPriceNZD ?? '—'} NZD\nSuppliers: ${d.suppliers.join(', ')}${d.notes ? `\n\n${d.notes}` : ''}`);
    } catch { alert('Lookup failed.'); }
    finally { setPartLookupBusy(null); }
  };
  const [qSending, setQSending] = useState(false);

  // 'YYYY-MM-DDTHH:mm' for a datetime-local input, from whatever a booking stores.
  const toLocalInput = (d: any) => {
    if (!d) return '';
    const str = String(d);
    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return `${str}T09:00`;
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(str) && !/(Z|[+-]\d{2}:?\d{2})$/i.test(str)) return str.slice(0, 16);
    const x = new Date(str); if (isNaN(x.getTime())) return '';
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}T${pad(x.getHours())}:${pad(x.getMinutes())}`;
  };
  const openQuoteEditor = (job: any, rowIn?: any) => {
    // Switching quotes with edits still pending? Save them to the old quote's draft first.
    if (quoteJob?.id && quoteJob.id !== job.id && qBaselineRef.current !== null && qSnapshot !== qBaselineRef.current) { clearTimeout(qDraftTimer.current); saveDraftNow(); }
    setQuoteJob(job);
    setBtOpen(false);
    const row = rowIn || allJobRows.find((r: any) => r.id === job.id) || null;
    const qiRaw = row?.quote_items ?? job.quoteItems ?? null;
    // An autosaved draft wins over the last saved quote — it's the newer work.
    const draft = qiRaw?.draft?.items && Object.keys(qiRaw.draft.items).length ? qiRaw.draft : null;
    const meta = qiRaw?.meta || {};
    setQTerms(meta.paymentTerms || { require: row?.is_cold_quote ? 'on_collection' : 'none', depositAmount: 0 });
    setQBilling(meta.billing || '');
    setQAllowOnline(!!meta.allowOnlineBooking);
    setQSchedule(toLocalInput(row?.date));
    setQDraftState({ status: 'idle', restored: draft ? draft.savedAt : undefined });
    qBaselineRef.current = null;
    clearTimeout(qDraftTimer.current);
    // Re-open with the previously saved quote breakdown if there is one
    const qi = draft ? draft.items : qiRaw;
    if (qi) {
      setQParts(Array.isArray(qi.parts) && qi.parts.length ? qi.parts : [{ name: '', qty: 1, unitPrice: 0 }]);
      setQLabourHours(qi.labourHours ?? 1);
      setQLabourRate(qi.labourRate ?? (profileData.labourRate || 145));
      setQShopFee(qi.shopFee ?? profileData.shopFee ?? 25);
      setQLeadTimeDays(qi.leadTimeDays ?? 0);
      setQDiscount(qi.discount ?? 0);
      setQOther(Array.isArray(qi.other) ? qi.other : []);
      setQNotes(qi.notes ?? '');
    } else {
      setQParts([{ name: '', qty: 1, unitPrice: 0 }]);
      setQLabourHours(1);
      setQLabourRate(profileData.labourRate || 145);
      setQShopFee(profileData.shopFee ?? 25);
      setQLeadTimeDays(0);
      setQDiscount(0);
      setQOther([]);
      setQNotes('');
    }
  };
  const qPartsTotal = qParts.reduce((s, p) => s + (p.qty || 0) * (p.unitPrice || 0), 0);
  const qLabourTotal = (qLabourHours || 0) * (qLabourRate || 0);
  const qOtherTotal = qOther.reduce((s, o) => s + (o.amount || 0), 0);
  const qTotal = Math.max(0, qPartsTotal + qLabourTotal + qOtherTotal + (qShopFee || 0) - (qDiscount || 0));
  const jobRow = (j: PricedJob) => ({ name: j.name, qty: 1, unitPrice: j.total, job: j.id, lines: j.lines });
  // A priced job already includes its labour and shop fee, so an otherwise empty quote drops the defaults.
  const addPricedJobs = (jobs: PricedJob[]) => {
    if (!qParts.some(p => p.name.trim())) { setQLabourHours(0); setQShopFee(0); }
    setQParts(prev => [...prev.filter(p => p.name.trim()), ...jobs.map(jobRow)]);
  };
  const addManualLines = (names: string[]) => setQParts(prev => [...prev.filter(p => p.name.trim()), ...names.map(name => ({ name, qty: 1, unitPrice: 0 }))]);
  const togglePricedJob = (job: PricedJob) => {
    if (qParts.some(p => p.job === job.id)) setQParts(qParts.filter(p => p.job !== job.id));
    else addPricedJobs([job]);
  };
  // The itemised form customer bookings carry, for the jobs still on the quote.
  const jobServices = (rows: typeof qParts) => rows.filter(p => p.job).map(p => {
    const total = (p.qty || 0) * (p.unitPrice || 0);
    const adds = Math.abs((p.lines || []).reduce((t, l) => t + l.amount, 0) - total) < 0.005;
    return { name: p.name, total, lines: adds ? p.lines || [] : [] };
  });
  const qItemsNow = useMemo(() => ({ services: jobServices(qParts), parts: qParts, labourHours: qLabourHours, labourRate: qLabourRate, shopFee: qShopFee, other: qOther, discount: qDiscount, notes: qNotes, leadTimeDays: qLeadTimeDays || 0 }),
    [qParts, qLabourHours, qLabourRate, qShopFee, qOther, qDiscount, qNotes, qLeadTimeDays]);
  const qSnapshot = JSON.stringify(qItemsNow);
  // Autosave: every edit is saved to the quote's draft ~1s after typing stops.
  const saveDraftNow = async (jobId = quoteJob?.id, items: any = qItemsNow, total = qTotal, snapshot = qSnapshot) => {
    if (!jobId || !user?.id) return;
    setQDraftState(st => ({ ...st, status: 'saving' }));
    try {
      const r = await mechanicFetch('/api/mechanic/quote-draft', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mechanicId: user.id, bookingId: jobId, items, total }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'autosave failed');
      qBaselineRef.current = snapshot;
      const patch = (row: any) => row.id === jobId ? { ...row, quote_items: d.quoteItems } : row;
      setAllJobRows(prev => prev.map(patch));
      setPastJobs(prev => prev.map(patch));
      setQDraftState(st => ({ ...st, status: 'saved', at: d.savedAt }));
    } catch { setQDraftState(st => ({ ...st, status: 'error' })); }
  };
  useEffect(() => {
    if (!quoteJob?.id) return;
    if (qBaselineRef.current === null) {   // first render after opening
      qBaselineRef.current = qSnapshot;
      const jobs = pendingJobsRef.current; pendingJobsRef.current = [];
      if (jobs.length) addPricedJobs(jobs);   // picked on the New quote form; saved like any other edit
      const manual = pendingManualRef.current; pendingManualRef.current = [];
      if (manual.length) addManualLines(manual);
      return;
    }
    if (qSnapshot === qBaselineRef.current) return;
    clearTimeout(qDraftTimer.current);
    qDraftTimer.current = setTimeout(() => { saveDraftNow(); }, 1000);
    return () => clearTimeout(qDraftTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qSnapshot, quoteJob?.id]);
  // Closing never loses typing: flush any pending change straight to the draft.
  const closeQuoteEditor = () => {
    if (quoteJob?.id && qBaselineRef.current !== null && qSnapshot !== qBaselineRef.current) { clearTimeout(qDraftTimer.current); saveDraftNow(); }
    setQuoteJob(null);
  };

  const fetchDataUrl = (src: string): Promise<string | null> => new Promise(resolve => {
    setTimeout(() => resolve(null), 2500);
    fetch(src).then(r => r.ok && /^image\//.test(r.headers.get('content-type') || '') ? r.blob() : Promise.reject()).then(b => { const fr = new FileReader(); fr.onloadend = () => resolve(fr.result as string); fr.onerror = () => resolve(null); fr.readAsDataURL(b); }).catch(() => resolve(null));
  });

  // Prior completed week (Mon 00:00 → Sun 23:59) relative to now
  const priorWeekRange = () => {
    const now = new Date();
    const dow = (now.getDay() + 6) % 7; // 0 = Monday
    const thisMon = new Date(now); thisMon.setHours(0, 0, 0, 0); thisMon.setDate(now.getDate() - dow);
    const start = new Date(thisMon); start.setDate(thisMon.getDate() - 7);
    const end = new Date(thisMon); end.setMilliseconds(-1);
    return { start, end };
  };

  // Download the weekly revenue report (prior Mon–Sun — paid out in full, no commission)
  const downloadWeeklyReport = async () => {
    const { start, end } = priorWeekRange();
    const jobs = pastJobs.filter((j: any) => {
      if (j.payment_status !== 'confirmed') return false;
      const t = new Date(j.completed_at || j.created_at).getTime();
      return t >= start.getTime() && t <= end.getTime();
    });
    const gross = jobs.reduce((s: number, j: any) => s + (parseFloat(j.total_price) || 0), 0);
    const payout = gross; // subscription-only model: no per-job commission
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const logo = await fetchDataUrl('/torqued-logo.png');
    if (logo) doc.addImage(logo, 'PNG', 15, 8, 52, 17.4);
    doc.setFillColor(255, 24, 0); doc.rect(0, 30, 210, 2, 'F');
    doc.setTextColor(21, 4, 2); doc.setFont('Helvetica', 'bold'); doc.setFontSize(11); doc.text('WEEKLY REVENUE REPORT', 195, 16, { align: 'right' });
    doc.setFont('Helvetica', 'normal'); doc.setFontSize(8.5); doc.setTextColor(80, 80, 80);
    doc.text(`${start.toLocaleDateString('en-NZ')} – ${end.toLocaleDateString('en-NZ')}`, 195, 22, { align: 'right' });
    doc.text(profileData.name || 'Workshop', 195, 27, { align: 'right' });
    let y = 44; doc.setTextColor(21, 4, 2); doc.setFontSize(9);
    const row = (a: string, b: string, c: string, d: string, bold = false) => { doc.setFont('Helvetica', bold ? 'bold' : 'normal'); doc.text(a, 15, y); doc.text(b, 110, y); doc.text(c, 150, y); doc.text(d, 195, y, { align: 'right' }); y += 6.5; };
    row('Date', 'Vehicle', 'Customer', 'Amount', true); y += 1; doc.setDrawColor(226, 232, 240); doc.line(15, y - 4, 195, y - 4);
    if (jobs.length === 0) { doc.setFont('Helvetica', 'italic'); doc.text('No paid jobs in this period.', 15, y); y += 8; }
    jobs.forEach((j: any) => row(new Date(j.completed_at || j.created_at).toLocaleDateString('en-NZ'), (j.vehicle_rego || '—').slice(0, 18), (j.customer_name || '—').slice(0, 18), `$${(parseFloat(j.total_price) || 0).toFixed(2)}`));
    y += 4; doc.line(15, y, 195, y); y += 8; doc.setFontSize(10);
    row('', '', 'Gross (jobs)', `$${gross.toFixed(2)}`);
    row('', '', 'Torqued commission', '$0.00');
    doc.setTextColor(255, 24, 0); row('', '', 'PAID JOBS', `$${payout.toFixed(2)}`, true);
    doc.setTextColor(120, 120, 120); doc.setFontSize(8); doc.text('Includes payments you took yourself. Your Torqued payouts, less card processing fees, are under Payments in your portal.', 15, y + 4);
    doc.save(`Torqued-Weekly-Report-${start.toISOString().slice(0, 10)}.pdf`);
  };


  const exportInvoice = async (job: any) => {
    if (job.status === 'completed' || job.payment_status === 'confirmed') return accountInvoice(job, false);
    try {
      downloadBase64Pdf(await buildQuotePdf(rowToJobShape(job), quoteDataFromItems(job.quote_items, parseFloat(job.quoted_price ?? job.total_price) || 0)), `Torqued-Quote-${String(job.id).toUpperCase()}.pdf`);
    } catch (e: any) { alert(`Couldn’t make the PDF: ${e?.message || 'please try again'}`); }
  };

  // The saved inspection behind a job, as its report.
  const downloadPpiReport = async (job: any) => {
    try {
      const r = await mechanicFetch(`/api/mechanic/ppi-report?bookingId=${encodeURIComponent(job.id)}`);
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || 'Could not load the report');
      const p = d.ppi;
      if (!p) { alert('There’s no saved inspection report for this job yet.'); return; }
      const logo = (profileData.profilePhotoUrl ? await logoDataUrl(profileData.profilePhotoUrl) : null) || await fetchDataUrl('/torqued-logo.png');
      const doc = renderPpiReport(new jsPDF({ unit: 'mm', format: 'a4', compress: true }), {
        workshop: profileData.name || 'Workshop', address: profileData.address, logo,
        customerName: p.customer_name || '', customerEmail: p.customer_email || '',
        vehicle: [p.make, p.model, p.submodel].filter(Boolean).join(' '), rego: p.rego || '', mileage: p.mileage, date: p.completed_at,
        checklist: p.checklist || [], comments: p.inspector_comments || '', recommendations: p.recommendations || '',
      });
      downloadBase64Pdf(doc.output('datauristring').split(',')[1], `Torqued-PPI-${String(p.rego || job.id).toUpperCase()}.pdf`);
    } catch (e: any) { alert(e?.message || 'Couldn’t make the report.'); }
  };

  // Makes the quote, booked in when a drop-off was chosen, and opens it to review and edit.
  const createColdQuote = async (date: string) => {
    const form = { ...coldForm, date };
    setColdBusy(true);
    try {
      const r = await mechanicFetch('/api/mechanic/cold-quote', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mechanicId: user!.id, ...form }) });
      const d = await r.json();
      if (!r.ok) { alert(d.error || 'Could not create cold quote.'); return; }
      setShowColdQuote(false);
      setHistAccessState('idle'); setUnlockedHistory(null); setColdRegoLookedUp(false);
      // Show it in the diary + Quotes straight away (mirrors the row the server created)
      const fallbackRow = {
        id: d.bookingId, mechanic_id: user!.id, vehicle_rego: coldForm.rego || null, customer_name: coldForm.customerName,
        email: coldForm.email || null, customer_phone: coldForm.phone || null, service_ids: [], status: 'booked', payment_status: 'pending',
        date: date || null, description: coldForm.description || null, is_cold_quote: true, total_price: 0,
        quote_items: { meta: { channel: 'walk_in' } }, created_at: new Date().toISOString(),
        vehicle_label: [coldForm.make, coldForm.model].filter(Boolean).join(' ') || coldForm.rego || '',
      };
      const newRow = d.row ? { ...fallbackRow, ...d.row, vehicle_label: fallbackRow.vehicle_label, vehicle_make: coldForm.make || null, vehicle_model: coldForm.model || null } : fallbackRow;
      upsertRow(newRow);
      pendingJobsRef.current = coldJobs; pendingManualRef.current = coldManual; setColdJobs([]); setColdManual([]);
      openQuoteEditor({ ...rowToJobShape(newRow), model: `${coldForm.make} ${coldForm.model}`.trim() || coldForm.rego, services: [] }, newRow);
    } catch { alert('Could not create cold quote.'); }
    finally { setColdBusy(false); }
  };

  // Opens the inspection for a job, carrying on with anything saved for it.
  const openInspection = (j: any) => {
    setPpiPreloadRego(j.vehicle_rego || '');
    setPpiPreloadName(j.customer_name && j.customer_name !== j.vehicle_rego ? j.customer_name : '');
    setPpiPreloadEmail(j.email || j.customer_email || '');
    setPpiPreloadMileage(j.mileage_out ? String(j.mileage_out) : j.mileage_in ? String(j.mileage_in) : '');
    setPpiPreloadBooking(j.id);
    setActiveTab('vehicle-health'); setHealthSubtab('ppi');
  };

  // The checklist on paper, with the customer and car filled in. The window is opened before
  // anything is fetched, or the browser blocks it.
  const printChecklist = async (job: any | null, typed?: any) => {
    const w = window.open('', '_blank');
    if (!w) { alert('Your browser blocked the print window. Allow pop-ups for Torqued and try again.'); return; }
    let saved = typed?.saved, comments = typed?.comments, ppi: any = null;
    if (job && !typed) {
      w.document.write('<p style="font-family:Arial">Preparing the checklist…</p>');
      const d = await mechanicFetch(`/api/mechanic/ppi-report?draft=1&bookingId=${encodeURIComponent(job.id)}`).then(r => r.ok ? r.json() : null).catch(() => null);
      ppi = d?.ppi; saved = ppi?.checklist; comments = ppi?.inspector_comments;
      w.document.open();
    }
    const who = job?.customer_name && job.customer_name !== job.vehicle_rego ? job.customer_name : '';
    w.document.write(checklistHtml({
      workshop: profileData.name || 'Workshop', address: profileData.address, phone: profileData.phone, logo: profileData.profilePhotoUrl || undefined,
      customer: { name: typed?.name || who, phone: job?.customer_phone || job?.phone || '', email: typed?.email || job?.email || job?.customer_email || '' },
      vehicle: {
        description: typed?.vehicle || job?.vehicle_label || [job?.vehicle_year, job?.vehicle_make, job?.vehicle_model].filter(Boolean).join(' ') || [ppi?.make, ppi?.model].filter(Boolean).join(' '),
        rego: typed?.rego || job?.vehicle_rego || '', mileage: typed?.mileage || ppi?.mileage || job?.mileage_in || job?.mileage_out,
      },
      ref: job ? String(job.id).toUpperCase() : '', when: job?.date ? `Booked ${fmtJobWhen(job.date)}` : '',
      saved, comments,
    }));
    w.document.close();
    const print = () => { w.focus(); w.print(); };
    const logo = w.document.querySelector('img');
    if (logo && !logo.complete) { logo.onload = print; logo.onerror = print; } else print();
  };

  // ── Channels & quote status (shared by diary + Quotes section) ────────────
  type Channel = 'online' | 'phone' | 'walk_in' | 'manual';
  const CHANNEL_META: Record<Channel, { label: string; dot: string; block: string }> = {
    online:  { label: 'Online',  dot: 'bg-blue-500',   block: 'bg-blue-500' },
    phone:   { label: 'Workshop', dot: 'bg-amber-500', block: 'bg-amber-500' },
    walk_in: { label: 'Workshop', dot: 'bg-amber-500', block: 'bg-amber-500' },
    manual:  { label: 'Workshop', dot: 'bg-amber-500', block: 'bg-amber-500' },
  };
  // Card actions: sentence-case, compact — the Quotes / My Jobs design language.
  type ActTone = 'primary' | 'green' | 'plain' | 'blue' | 'amber' | 'muted';
  const actCls = (tone: ActTone = 'plain') => cn(
    'h-9 px-3.5 rounded-xl text-sm font-semibold border inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 disabled:pointer-events-none',
    {
      primary: 'bg-torqued-red border-torqued-red text-white hover:bg-red-700',
      green: 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700',
      plain: 'bg-card border-border text-foreground hover:border-foreground/30',
      blue: 'bg-card border-border text-blue-600 hover:border-blue-500/40',
      amber: 'bg-card border-border text-amber-600 hover:border-amber-500/40',
      muted: 'bg-card border-border text-muted hover:text-foreground',
    }[tone]);
  const PILL = 'text-[11px] font-semibold px-2 py-0.5 rounded-md border';
  // 'YYYY-MM-DDTHH:mm' (NZ wall clock) → 'Wed 18 Nov, 9:00 am'
  const fmtJobWhen = (d: any) => {
    const m = String(d || '').match(/^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2}))?/);
    if (!m) return String(d || '') || '—';
    const dt = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
    const day = dt.toLocaleDateString('en-NZ', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short', ...(Number(m[1]) !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
    if (!m[4]) return day;
    const h = Number(m[4]);
    return `${day}, ${((h + 11) % 12) + 1}:${m[5]} ${h < 12 ? 'am' : 'pm'}`;
  };
  const JOB_STATUS_META: Record<string, { label: string; cls: string }> = {
    accepted:    { label: 'Booked', cls: 'bg-blue-500/10 text-blue-600 border-blue-500/30' },
    in_progress: { label: 'In progress', cls: 'bg-violet-500/10 text-violet-600 border-violet-500/30' },
    completed:   { label: 'Completed', cls: 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30' },
    pending:     { label: 'Pending', cls: 'bg-amber-500/10 text-amber-600 border-amber-500/30' },
  };
  const channelOf = (row: any): Channel => row?.is_cold_quote ? (CHANNEL_META[row.quote_items?.meta?.channel as Channel] ? row.quote_items.meta.channel as Channel : 'manual') : 'online';
  const hasLiveItems = (qi: any) => !!(qi && ((qi.parts || []).some((x: any) => x?.name) || (qi.labourHours || 0) > 0 || (qi.other || []).some((x: any) => x?.name)));
  const quoteHasPrices = (row: any) => (parseFloat(row?.quoted_price) || 0) > 0 || hasLiveItems(row?.quote_items);
  const isDiagRow = (r: any) => (r?.service_ids || []).includes('diag_inspection') || String(r?.description || '').startsWith('[EV Quote Request]');
  // A booking is a JOB once it's booked in: accepted / in progress / done, or — for
  // phone & walk-in quotes — paid, or added to the calendar (by the workshop or the customer).
  const isJobRow = (r: any) => {
    if (!r || r.status === 'cancelled' || r.status === 'declined') return false;
    if (['accepted', 'in_progress', 'completed'].includes(r.status)) return true;
    return !!r.is_cold_quote && (r.payment_status === 'confirmed' || !!r.quote_items?.meta?.scheduledAt);
  };
  // Quotes = every phone/walk-in quote, plus online requests that need or have a quote.
  const isQuoteRow = (r: any) => {
    if (r?.is_cold_quote && r.status === 'cancelled' && r.quote_items?.meta?.cancelledBy === 'customer') return true;   // keep for the record / refund
    if (!r || ['cancelled', 'declined', 'pending_payment'].includes(r.status)) return false;
    if (r.is_cold_quote) return true;
    if (isJobRow(r)) return quoteHasPrices(r) || !!r.quote_items?.meta?.quoteStatus;
    return r.status === 'quoted' || isDiagRow(r) || quoteHasPrices(r) || !!r.quote_items?.draft;
  };
  type QuoteStatus = 'needs_quote' | 'draft' | 'saved' | 'not_sent' | 'sent' | 'booked' | 'paid' | 'cancelled';
  const quoteStatusOf = (row: any): QuoteStatus => {
    if (row?.status === 'cancelled') return 'cancelled';
    if (row?.payment_status === 'confirmed' && (row?.is_cold_quote || isJobRow(row))) return 'paid';
    if (isJobRow(row)) return 'booked';
    const st = row?.quote_items?.meta?.quoteStatus;
    if (st === 'sent' || st === 'not_sent' || st === 'saved') return st;
    if (row?.status === 'quoted') return 'sent';
    if (!row?.is_cold_quote && isDiagRow(row) && !quoteHasPrices(row) && !row?.quote_items?.draft) return 'needs_quote';
    return quoteHasPrices(row) ? 'saved' : 'draft';
  };
  const QUOTE_STATUS_META: Record<QuoteStatus, { label: string; cls: string }> = {
    needs_quote: { label: 'Needs a quote',     cls: 'bg-torqued-red/10 text-torqued-red border-torqued-red/30' },
    draft:       { label: 'Draft',             cls: 'bg-foreground/5 text-muted border-border' },
    saved:       { label: 'Saved · not sent',  cls: 'bg-foreground/5 text-muted border-border' },
    not_sent:    { label: 'Not emailed',       cls: 'bg-amber-500/15 text-amber-600 border-amber-500/40' },
    sent:        { label: 'Emailed',           cls: 'bg-blue-500/15 text-blue-600 border-blue-500/30' },
    booked:      { label: 'Booked · in My Jobs', cls: 'bg-violet-500/15 text-violet-600 border-violet-500/30' },
    paid:        { label: 'Paid · in My Jobs', cls: 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30' },
    cancelled:   { label: 'Cancelled by customer', cls: 'bg-torqued-red/10 text-torqued-red border-torqued-red/30' },
  };
  // ── Payments (phone/walk-in ledger; online bookings are prepaid via Torqued) ──
  const PAY_METHOD_LABEL: Record<string, string> = { cash: 'Cash', eftpos: 'EFTPOS', bank_transfer: 'Bank transfer', internal: 'Internal / account', other: 'Other', torqued_online: 'Online via Torqued' };
  const MANUAL_METHODS = ['cash', 'eftpos', 'bank_transfer', 'internal', 'other'];
  const PAY_REQ_LABEL: Record<string, string> = { none: 'No upfront payment', deposit: 'Minimum deposit before work', full_before: 'Full payment before work', on_collection: 'Pay on or before collection', on_account: 'On account (their payment terms)' };
  const ACCOUNT_TERMS_LABEL: Record<string, string> = { cash: 'Cash — pay on or before collection', month_20th: 'Due on the 20th of the following month', custom_date: 'Due in full on a set date', claim: 'Insurance / MBI — paid through their claims process' };
  const nzTodayIso = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Auckland', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  const billToWho = (bt: any) => bt ? (bt.company || bt.legalName || bt.name || 'the account') : '';
  const r2 = (n: number) => Math.round(n * 100) / 100;
  const quoteTotalOf = (r: any) => {
    const q = parseFloat(r?.quoted_price) || 0; if (q > 0) return r2(q);
    const d = Number(r?.quote_items?.draft?.total) || 0; if (d > 0) return r2(d);
    return r2(parseFloat(r?.total_price) || 0);
  };
  const paySummary = (r: any) => {
    const meta = r?.quote_items?.meta || {};
    const ledger: any[] = Array.isArray(meta.payments) ? meta.payments : [];
    const total = quoteTotalOf(r);
    if (!r?.is_cold_quote) {
      const paid = r?.payment_status === 'confirmed' ? r2(parseFloat(r?.total_price) || total) : 0;
      const bal = r?.payment_status === 'confirmed' ? 0 : total;
      return { online: true, ledger, paid, total, balance: bal, terms: { require: 'none', depositAmount: 0 }, depositRequired: 0, depositOutstanding: 0,
        billTo: null as any, accountShare: 0, customerShare: total, accountPaid: 0, customerPaid: paid, accountBalance: 0, customerBalance: bal };
    }
    const paidLedger = r2(ledger.filter(x => !x.voided).reduce((t, x) => t + (Number(x.amount) || 0), 0));
    const terms = meta.paymentTerms || { require: 'none', depositAmount: 0 };
    const settledOutside = r?.payment_status === 'confirmed' && meta.paidVia !== 'ledger';   // paid online before the ledger existed
    const paid = settledOutside ? Math.max(paidLedger, total) : paidLedger;
    const balance = settledOutside ? 0 : Math.max(0, r2(total - paid));
    // Split billing: the bill-to account pays its share (all of it unless an amount is set), the customer the rest.
    const billTo = meta.billTo || null;
    const accountShare = billTo ? (Number(billTo.amount) > 0 ? Math.min(r2(Number(billTo.amount)), total) : total) : 0;
    const customerShare = r2(Math.max(0, total - accountShare));
    const live = ledger.filter(x => !x.voided);
    const accountPaid = r2(live.filter(x => x.payer === 'account').reduce((t, x) => t + (Number(x.amount) || 0), 0));
    const customerPaid = r2(paid - accountPaid);
    const accountBalance = settledOutside ? 0 : Math.min(balance, Math.max(0, r2(accountShare - accountPaid)));
    const customerBalance = settledOutside ? 0 : Math.min(balance, Math.max(0, r2(customerShare - customerPaid)));
    const depositRequired = terms.require === 'deposit' ? r2(Math.min(Number(terms.depositAmount) || 0, (billTo ? customerShare : total) || Infinity)) : 0;
    const depBase = billTo ? customerPaid : paid;
    return { online: false, ledger, paid, total, balance, terms, depositRequired, depositOutstanding: Math.min(billTo ? customerBalance : balance, Math.max(0, r2(depositRequired - depBase))),
      billTo, accountShare, customerShare, accountPaid, customerPaid, accountBalance, customerBalance };
  };
  // Why a job needs paying attention (null = nothing owing).
  const paymentFlag = (r: any): { tone: 'red' | 'amber'; text: string } | null => {
    const ps = paySummary(r);
    if (ps.online) return r.payment_status === 'confirmed' ? null : { tone: 'amber', text: 'Awaiting online payment' };
    if (!(ps.total > 0) || ps.balance <= 0) return null;
    if (ps.billTo) {
      const meta = r.quote_items?.meta || {};
      const who = billToWho(ps.billTo);
      const out: { tone: 'red' | 'amber'; text: string }[] = [];
      if (ps.customerBalance > 0) {
        if (ps.depositOutstanding > 0 && r.status !== 'completed') out.push({ tone: 'red', text: `Deposit ${formatCurrency(ps.depositOutstanding)} from the customer before work starts` });
        else if (ps.terms.require === 'full_before' && r.status !== 'completed') out.push({ tone: 'red', text: `${formatCurrency(ps.customerBalance)} from the customer before work starts` });
        else out.push({ tone: r.status === 'completed' ? 'red' : 'amber', text: r.status === 'completed' ? `${formatCurrency(ps.customerBalance)} still owing from the customer` : `${formatCurrency(ps.customerBalance)} from the customer on collection` });
      }
      if (ps.accountBalance > 0 && (r.status === 'completed' || meta.invoicedAt)) {
        const ref = ps.billTo.reference ? ` (claim/PO ${ps.billTo.reference})` : '';
        if (!meta.invoicedAt) out.push({ tone: 'amber', text: `Invoice ${who} ${formatCurrency(ps.accountBalance)}${ref}` });
        else if (ps.billTo.terms !== 'claim' && meta.invoiceDue && meta.invoiceDue < nzTodayIso()) out.push({ tone: 'red', text: `${formatCurrency(ps.accountBalance)} overdue from ${who}${ref}` });
        else out.push({ tone: 'amber', text: `Awaiting ${formatCurrency(ps.accountBalance)} from ${who}${ref}${meta.invoiceDue && ps.billTo.terms !== 'claim' ? ` · due ${fmtJobWhen(meta.invoiceDue)}` : ''}` });
      }
      return out.length ? { tone: out.some(x => x.tone === 'red') ? 'red' : 'amber', text: out.map(x => x.text).join(' · ') } : null;
    }
    if (ps.terms.require === 'deposit' && ps.depositOutstanding > 0 && r.status !== 'completed') return { tone: 'red', text: `Deposit ${formatCurrency(ps.depositOutstanding)} required before work starts` };
    if (ps.terms.require === 'full_before' && r.status !== 'completed') return { tone: 'red', text: `Full payment ${formatCurrency(ps.balance)} required before work starts` };
    if (r.status === 'completed') return { tone: 'red', text: `${formatCurrency(ps.balance)} still owing` };
    return { tone: 'amber', text: ps.terms.require === 'on_collection' ? `${formatCurrency(ps.balance)} due on or before collection` : `${formatCurrency(ps.balance)} balance due` };
  };
  const digitsOnly = (v: any) => String(v || '').replace(/\D/g, '');
  // A job belongs in the diary (and the printed runsheet) once it has a date and isn't cancelled.
  const isDiaryJob = (j: any) => !!j.date && j.status !== 'cancelled' && (
    j.is_cold_quote ||
    ['booked', 'accepted', 'in_progress', 'completed'].includes(j.status) || j.payment_status === 'confirmed');
  // Printable one-day runsheet: every job for the day in time order, with what to collect and room to write.
  const printRunsheet = (iso: string) => {
    const jobs = allJobRows.filter((j: any) => isDiaryJob(j) && localISO(new Date(j.date)) === iso)
      .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
    const dayTitle = new Date(iso + 'T00:00:00').toLocaleDateString('en-NZ', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const crew = rosterShifts.filter(s => s.shift_date === iso).map(s => {
      const name = rosterStaff.find(st => st.id === s.staff_id)?.name;
      return name ? `${name} ${s.start_time.slice(0, 5)}–${s.end_time.slice(0, 5)}` : '';
    }).filter(Boolean);
    const rows = jobs.map((j: any) => {
      const when = new Date(j.date).toLocaleTimeString('en-NZ', { hour: 'numeric', minute: '2-digit' });
      const who = j.customer_name && j.customer_name !== j.vehicle_rego ? j.customer_name : '';
      const phone = j.customer_phone || j.phone || '';
      const car = j.vehicle_label || [j.vehicle_year, j.vehicle_make, j.vehicle_model].filter(Boolean).join(' ');
      const work = (j.service_ids || []).map((id: string) => SERVICES.find((x: any) => x.id === id)?.name || id).join(', ') || jobSummaryTitle(j);
      const qi = j.quote_items || {};
      const parts = (Array.isArray(qi.parts) ? qi.parts : []).filter((x: any) => x?.name).map((x: any) => String(x.name));
      const desc = String(j.description || '').replace(/^\[EV Quote Request\]\s*/, '').trim();
      const notes = [qi.notes, desc && desc !== qi.notes ? desc : ''].filter(Boolean).join(' — ');
      const flag = paymentFlag(j);
      const ps = paySummary(j);
      const money = flag ? flag.text : !ps.online && !(ps.total > 0) ? 'Not priced yet' : j.status === 'completed' ? 'Nothing owing' : 'Paid / nothing owing';
      return `<tr>
        <td class="t">${escHtml(when)}<div class="s">${escHtml(CHANNEL_META[channelOf(j)].label)}${j.status === 'in_progress' ? ' · in progress' : j.status === 'completed' ? ' · done' : ''}</div></td>
        <td><b>${escHtml(car || 'Vehicle not given')}</b>${j.vehicle_rego ? `<div><span class="rego">${escHtml(j.vehicle_rego)}</span></div>` : ''}<div class="s">${escHtml([who, phone].filter(Boolean).join(' · '))}</div></td>
        <td>${escHtml(work)}${parts.length ? `<div class="s">Parts: ${escHtml(parts.join(', '))}</div>` : ''}${notes ? `<div class="s">${escHtml(notes)}</div>` : ''}</td>
        <td class="m${flag?.tone === 'red' ? ' red' : ''}">${escHtml(money)}</td>
        <td class="w"></td>
        <td class="c"><span class="box"></span></td>
      </tr>`;
    }).join('');
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Runsheet — ${escHtml(dayTitle)}</title><style>
      @page { size: A4 landscape; margin: 12mm }
      body { font-family: Arial, Helvetica, sans-serif; color: #111; margin: 0 }
      h1 { font-size: 20px; margin: 0 } .sub { color: #555; font-size: 12px; margin: 4px 0 12px }
      table { border-collapse: collapse; width: 100% } th, td { border: 1px solid #bbb; padding: 7px 8px; font-size: 12px; vertical-align: top; text-align: left }
      th { background: #f1f1f1; font-size: 10px; text-transform: uppercase; letter-spacing: .05em } tr { page-break-inside: avoid }
      .t { white-space: nowrap; font-weight: bold; width: 70px } .s { color: #555; font-size: 10.5px; margin-top: 3px }
      .rego { display: inline-block; border: 1px solid #111; border-radius: 3px; padding: 0 5px; margin-top: 3px; font-weight: bold; letter-spacing: .08em; font-size: 11px }
      .m { width: 120px; font-size: 11px } .red { color: #b00020; font-weight: bold } .w { width: 150px; height: 46px } .c { width: 34px; text-align: center }
      .box { display: inline-block; width: 16px; height: 16px; border: 1.5px solid #111 }
      .empty { padding: 30px; text-align: center; color: #666 }
    </style></head><body>
      <h1>${escHtml(profileData.name || 'Workshop')} — Daily Runsheet</h1>
      <div class="sub">${escHtml(dayTitle)} · ${jobs.length} job${jobs.length === 1 ? '' : 's'} · Printed ${escHtml(new Date().toLocaleString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' }))}${crew.length ? ` · On: ${escHtml(crew.join(', '))}` : ''}</div>
      ${jobs.length ? `<table><thead><tr><th>Time</th><th>Vehicle / customer</th><th>Work</th><th>Collect</th><th>Tech notes</th><th>Done</th></tr></thead><tbody>${rows}</tbody></table>` : '<div class="empty">Nothing booked for this day.</div>'}
    </body></html>`;
    const w = window.open('', '_blank');
    if (!w) { alert('Your browser blocked the print window. Allow pop-ups for Torqued and try again.'); return; }
    w.document.write(html);
    w.document.close();
    w.focus();
    w.print();
  };
  const runsheetPicker = (iso: string, onPick: (v: string) => void, stacked = false) => (
    <div className={stacked ? 'flex flex-col gap-2' : 'flex items-center justify-center gap-2 flex-wrap'}>
      <input type="date" value={iso} aria-label="Runsheet date" onChange={e => { if (e.target.value) onPick(e.target.value); }}
        className="bg-background border border-border rounded-lg px-3 py-1.5 text-xs font-bold text-foreground outline-none focus:border-torqued-red" />
      <Button variant="outline" size="sm" className="border-border text-foreground hover:bg-background whitespace-nowrap" onClick={() => printRunsheet(iso)}>🖨 Print runsheet</Button>
    </div>
  );
  const customerForRow = (r: any) => ({ name: r?.customer_name && r.customer_name !== r.vehicle_rego ? r.customer_name : '', email: r?.email || r?.customer_email || '', phone: r?.customer_phone || r?.phone || '', regos: r?.vehicle_rego ? [r.vehicle_rego] : [] });
  const rowsForCustomer = (c: any) => allJobRows.filter((r: any) => {
    if (c?.account?.id && r.quote_items?.meta?.billTo?.accountId === c.account.id) return true;
    const em = String(r.email || r.customer_email || '').toLowerCase().trim();
    const ph = digitsOnly(r.customer_phone || r.phone);
    if (c?.email && em && em === String(c.email).toLowerCase().trim()) return true;
    if (c?.phone && ph && ph === digitsOnly(c.phone)) return true;
    return !c?.email && !c?.phone && !!c?.name && r.customer_name === c.name;
  });
  // A job can be billed to someone else (an insurer, a business). Its contact then owes only
  // any excess, and the account's payments on it aren't theirs.
  const billedElsewhere = (r: any, c: any) => { const bt = r?.quote_items?.meta?.billTo; return !!bt && bt.accountId !== c?.account?.id; };
  const owedBy = (r: any, c: any) => {
    if (['cancelled', 'declined'].includes(r.status)) return 0;
    const ps = paySummary(r);
    if (!ps.billTo) return ps.balance;
    if (billedElsewhere(r, c)) return ps.customerBalance;
    const contact = !!c?.email && String(r.email || '').toLowerCase().trim() === String(c.email).toLowerCase().trim();
    return ps.accountBalance + (contact ? ps.customerBalance : 0);
  };
  const paidBy = (tx: any[], c: any) => tx.filter((t: any) => !t.voided && !(t.payer === 'account' && billedElsewhere(t.row, c)))
    .reduce((sum: number, t: any) => sum + (Number(t.amount) || 0), 0);
  // Every money movement for a set of bookings, newest first.
  const transactionsFor = (rows: any[]) => rows.flatMap((r: any) => {
    const ps = paySummary(r);
    const tx: any[] = ps.ledger.map((x: any) => ({ ...x, row: r }));
    if (r.payment_status === 'confirmed' && (ps.online || (r.quote_items?.meta?.paidVia !== 'ledger' && !ps.ledger.some((x: any) => !x.voided)))) {
      tx.push({ id: `online-${r.id}`, amount: ps.online ? (parseFloat(r.total_price) || 0) : ps.total, method: 'torqued_online', kind: 'payment', note: ps.online ? 'Booked & paid online' : 'Paid online', at: r.completed_at || r.created_at, row: r, online: true });
    }
    return tx;
  }).sort((a: any, b: any) => new Date(b.at || 0).getTime() - new Date(a.at || 0).getTime());
  // Shared UI tokens for the quote workspace & payment dialogs (one font: Raleway)
  const UI_LABEL = 'block text-xs font-semibold uppercase tracking-wide text-muted mb-1.5';
  const UI_INPUT = 'w-full bg-background border border-border rounded-xl px-3 h-11 text-sm text-foreground focus:outline-none focus:border-torqued-red';
  const UI_CARD = 'rounded-2xl border border-border bg-card p-4 sm:p-5 space-y-3';
  const UI_HEAD = 'text-sm font-bold uppercase tracking-wide text-foreground';
  // A raw booking row → the job shape the quote editor / PDF builder use.
  const rowToJobShape = (j: any) => ({
    id: j.id, reg: j.vehicle_rego || '', rego: j.vehicle_rego || '', customerName: j.customer_name,
    email: j.email || j.customer_email || '', customerEmail: j.email || j.customer_email || '',
    phone: j.customer_phone || '',
    model: j.customer_name ? `${j.vehicle_rego} — ${j.customer_name}` : j.vehicle_rego || 'Vehicle',
    vehicleLabel: j.vehicle_label || j.vehicle_rego || '',
    mileage: j.vehicle_mileage || null, year: j.vehicle_year || null,
    make: j.vehicle_make || '', vehicleModel: j.vehicle_model || '',
    services: (j.service_ids || []).map((id: string) => SERVICES.find(s => s.id === id)?.name || id),
    suggestedQuote: parseFloat(j.total_price) || 0,
    quoteItems: j.quote_items || null,
  });
  type QuoteData = { parts: { name: string; qty: number; unitPrice: number }[]; labourHours: number; labourRate: number; other: { name: string; amount: number }[]; shopFee: number; discount: number; notes: string; total: number };
  const quoteDataFromItems = (qiIn: any, fallbackTotal = 0): QuoteData => {
    const qi = !hasLiveItems(qiIn) && qiIn?.draft?.items ? qiIn.draft.items : qiIn;
    const parts = Array.isArray(qi?.parts) ? qi.parts.filter((x: any) => x?.name) : [];
    const other = Array.isArray(qi?.other) ? qi.other.filter((x: any) => x?.name) : [];
    const num = (v: any) => Number(v) || 0;
    const d = { parts: parts.map((x: any) => ({ ...x, qty: num(x.qty), unitPrice: num(x.unitPrice) })), labourHours: num(qi?.labourHours), labourRate: num(qi?.labourRate),
      other: other.map((x: any) => ({ ...x, amount: num(x.amount) })), shopFee: num(qi?.shopFee), discount: num(qi?.discount), notes: String(qi?.notes || ''), total: 0 };
    const computed = d.parts.reduce((t: number, x: any) => t + x.qty * x.unitPrice, 0) + d.labourHours * d.labourRate
      + d.other.reduce((t: number, x: any) => t + x.amount, 0) + d.shopFee - d.discount;
    d.total = computed > 0 ? Math.max(0, computed) : fallbackTotal;
    return d;
  };
  // Browsers can silently block a download a script starts, so the file is also offered as a
  // link to press, which they allow.
  const downloadBase64Pdf = (b64: string, filename: string) => {
    const bytes = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
    const url = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
    const a = document.createElement('a'); a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setPdfReady(prev => { if (prev) URL.revokeObjectURL(prev.url); return { url, filename }; });
  };
  // Merge a fresh booking row from the server into every list that shows it.
  const upsertRow = (row: any) => {
    if (!row?.id) return;
    const merge = (list: any[]) => { const i = list.findIndex(x => x.id === row.id); if (i < 0) return [row, ...list]; const n = [...list]; n[i] = { ...list[i], ...row }; return n; };
    setAllJobRows(prev => merge(prev));
    setPastJobs(prev => (prev.some(x => x.id === row.id) || row.is_cold_quote || ['accepted', 'in_progress', 'completed'].includes(row.status)) ? merge(prev) : prev);
    setIncomingJobs(prev => prev.map(j => j.id === row.id ? { ...j, quoteItems: row.quote_items ?? j.quoteItems } : j));
  };
  const patchRow = (id: string, patch: Record<string, any>) => {
    const f = (r: any) => r.id === id ? { ...r, ...patch } : r;
    setAllJobRows(prev => prev.map(f));
    setPastJobs(prev => prev.map(f));
  };
  const mpost = async (url: string, body: Record<string, any>) => {
    const r = await mechanicFetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mechanicId: user?.id, ...body }) });
    const d = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(d.error || 'Something went wrong — please try again.');
    return d;
  };
  const openPayModal = (row: any, kind?: 'deposit' | 'payment' | 'credit', choices?: string[]) => {
    if (!row) return;
    const ps = paySummary(row);
    const k = kind || (ps.depositOutstanding > 0 ? 'deposit' : 'payment');
    const payer: 'customer' | 'account' = ps.billTo && !(ps.customerBalance > 0) && ps.accountBalance > 0 ? 'account' : 'customer';
    const due = ps.billTo ? (payer === 'account' ? ps.accountBalance : ps.customerBalance) : ps.balance;
    const amt = k === 'deposit' && ps.depositOutstanding > 0 ? ps.depositOutstanding : k === 'credit' ? 0 : due;
    setPayForm({ amount: amt > 0 ? amt.toFixed(2) : '', method: payer === 'account' ? 'bank_transfer' : 'eftpos', kind: k, note: '', payer });
    setPayModal({ rowId: row.id, choices });
  };
  const submitPayment = async () => {
    if (!payModal) return;
    const amount = parseFloat(payForm.amount);
    if (!(amount > 0)) { alert('Enter an amount greater than $0.'); return; }
    setPayBusy(true);
    try {
      const prow = allJobRows.find((r: any) => r.id === payModal.rowId);
      const pps = prow ? paySummary(prow) : null;
      const kind = !pps || !(pps.total > 0) ? 'credit' : pps.depositOutstanding > 0 && prow?.status !== 'completed' && payForm.payer !== 'account' ? 'deposit' : 'payment';
      const d = await mpost('/api/mechanic/record-payment', { bookingId: payModal.rowId, amount, method: payForm.method, kind, note: payForm.note.trim() || undefined, payer: payForm.payer });
      upsertRow(d.row);
      setPayModal(null);
    } catch (e: any) { alert(e?.message || 'Could not record the payment.'); }
    finally { setPayBusy(false); }
  };
  const voidPayment = async (row: any, pmt: any) => {
    if (!confirm(`Void this ${PAY_METHOD_LABEL[pmt.method] || ''} ${pmt.kind} of ${formatCurrency(Number(pmt.amount) || 0)}? It stays in the history, marked void.`)) return;
    try { const d = await mpost('/api/mechanic/void-payment', { bookingId: row.id, paymentId: pmt.id }); upsertRow(d.row); }
    catch (e: any) { alert(e?.message || 'Could not void the payment.'); }
  };
  // "Invoice with Torqued" — email a secure pay link for the balance (or copy it to text).
  const invoiceWithTorqued = async (row: any) => {
    const ps = paySummary(row);
    if (!confirm(`Send ${row.customer_name || 'the customer'} a Torqued invoice for ${formatCurrency(ps.balance)}? They can pay by card, Afterpay or Klarna.`)) return;
    try {
      const d = await mpost('/api/mechanic/invoice-torqued', { bookingId: row.id });
      if (d.row) upsertRow(d.row);
      let copied = false;
      try { await navigator.clipboard.writeText(d.payLink); copied = true; } catch {}
      alert(d.emailed
        ? `Invoice for ${formatCurrency(d.amountDue)} emailed to ${d.sentTo}.${copied ? '\n\nThe pay link is also copied if you want to text it.' : ''}`
        : `Not emailed: ${d.reason}\n\nPay link${copied ? ' (copied)' : ''}: ${d.payLink}`);
    } catch (e: any) { alert(e?.message || 'Could not create the invoice.'); }
  };
  const saveBillTo = async (row: any, body: Record<string, any>) => {
    setBtBusy(true);
    try {
      const d = await mpost('/api/mechanic/quote-bill-to', { bookingId: row.id, ...body });
      if (d.row) upsertRow(d.row);
      if (d.account || body.remove) reloadCustomers();
      setBtOpen(false);
    } catch (e: any) { alert(e?.message || 'Could not save the bill-to details.'); }
    finally { setBtBusy(false); }
  };
  const accountInvoice = async (row: any, email: boolean) => {
    try {
      const d = await mpost('/api/mechanic/send-invoice', { bookingId: row.id, email });
      if (d.row) upsertRow(d.row);
      if (!email || !d.emailed) downloadBase64Pdf(d.pdfBase64, `${d.invoiceNo}.pdf`);
      if (email) alert(d.emailed ? `Invoice ${d.invoiceNo} emailed to ${d.sentTo}.` : `Not emailed: ${d.reason}\n\nThe PDF has been downloaded instead.`);
    } catch (e: any) { alert(e?.message || 'Could not create the invoice.'); }
  };
  const renderLedgerItem = (row: any, pmt: any) => (
    <li key={pmt.id} className={cn('flex items-center justify-between gap-3 py-2 text-xs', pmt.voided && 'opacity-50')}>
      <span className={cn('min-w-0', pmt.voided && 'line-through')}>
        <span className="font-semibold text-foreground">{pmt.kind === 'deposit' ? 'Deposit' : pmt.kind === 'credit' ? 'Credit' : 'Payment'}</span>
        <span className="text-muted">{pmt.payer === 'account' ? ` · ${billToWho(row?.quote_items?.meta?.billTo)}` : ''} · {PAY_METHOD_LABEL[pmt.method] || pmt.method} · {pmt.at ? new Date(pmt.at).toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' }) : ''}{pmt.note ? ` · ${pmt.note}` : ''}</span>
      </span>
      <span className="flex items-center gap-2 shrink-0">
        <span className={cn('font-semibold tabular-nums text-foreground', pmt.voided && 'line-through')}>{formatCurrency(Number(pmt.amount) || 0)}</span>
        {pmt.voided ? <span className="text-muted">void</span>
          : (!pmt.online && pmt.method !== 'torqued_online' && row?.is_cold_quote) && <button onClick={() => voidPayment(row, pmt)} className="text-muted hover:text-torqued-red underline underline-offset-2">Void</button>}
      </span>
    </li>
  );

  // Reflect a saved/sent quote everywhere it's shown, without a reload.
  const applyQuoteResult = (bookingId: string, quoteItems: any, total: number) => {
    const patch = (r: any) => r.id === bookingId ? { ...r, quote_items: quoteItems, quoted_price: total } : r;
    setAllJobRows(prev => prev.map(patch));
    setPastJobs(prev => prev.map(patch));
    setIncomingJobs(prev => prev.map(j => j.id === bookingId ? { ...j, quoteItems } : j));
  };

  // Build a branded, itemised quote PDF (logo + QR) and return base64.
  // Defaults to what's in the quote editor; pass `data` to render a stored quote.
  // A logo the PDF can read: anything that isn't PNG or JPEG is redrawn as PNG.
  const logoDataUrl = async (src: string): Promise<string | null> => {
    const data = await fetchDataUrl(src);
    if (!data || /^data:image\/(png|jpe?g)/.test(data)) return data;
    return new Promise(resolve => {
      const img = new Image();
      img.onload = () => { const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; c.getContext('2d')!.drawImage(img, 0, 0); resolve(c.toDataURL('image/png')); };
      img.onerror = () => resolve(null);
      img.src = data;
    });
  };
  const buildQuotePdf = async (job: any, data?: QuoteData): Promise<string> => {
    const d: QuoteData = data ?? { parts: qParts, labourHours: qLabourHours, labourRate: qLabourRate, other: qOther, shopFee: qShopFee, discount: qDiscount, notes: qNotes, total: qTotal };
    const row: any = allJobRows.find((r: any) => r.id === job.id);
    const paid = row?.payment_status === 'confirmed';   // prepaid: the quote is now their invoice
    const logo = profileData.profilePhotoUrl ? await logoDataUrl(profileData.profilePhotoUrl) : null;
    const [torquedLogo, qr] = await Promise.all([
      fetchDataUrl('/torqued-logo.png'),
      fetchDataUrl(qrImageUrl(paid ? bookingLink(user!.id) : quoteLink(job.id))),
    ]);
    const custName = job.customerName || job.customer_name || '';
    const vehicleDesc = job.vehicleLabel || (job.year && job.make ? `${job.year} ${job.make} ${job.vehicleModel || ''}`.trim() : '');
    const rego = job.vehicleRego || job.rego || job.vehicleId || job.reg || '';
    const km = Number(row?.mileage_out || row?.mileage_in || job.mileage || job.odometer) || 0;
    const today = new Date().toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' });
    const services = d.parts.filter((p: any) => p.lines?.length).map((p: any) => ({ name: p.name, lines: p.lines }));
    const doc = renderDocument(new jsPDF({ unit: 'mm', format: 'a4', compress: true }), {
      title: paid ? 'TAX INVOICE' : 'SERVICE QUOTE',
      meta: [['Ref', String(job.id || '').toUpperCase()], ['Date', today]],
      logo, torquedLogo,
      workshop: [profileData.name || 'Workshop', profileData.address, profileData.phone, profileData.nzbn ? `NZBN ${profileData.nzbn}` : ''].filter(Boolean) as string[],
      customer: [custName, job.email || job.customer_email, job.phone || job.customer_phone].filter(Boolean),
      vehicle: [vehicleDesc === rego ? '' : vehicleDesc, rego, km ? `Odometer: ${km.toLocaleString('en-NZ')} km` : ''].filter(Boolean),
      itemsHeading: paid ? 'ITEMISED INVOICE' : 'ITEMISED QUOTE',
      items: quoteItemLines({ ...d, services }),
      totals: paid
        ? [['Subtotal excl. GST', money(d.total - d.total * 3 / 23)], ['GST (15%)', money(d.total * 3 / 23)], ['Total (GST incl.)', money(d.total), true]]
        : [['Total (GST incl.)', money(d.total), true]],
      stamp: paid ? 'PAID IN FULL' : null,
      notes: [{ title: 'Notes', text: d.notes || '' }, { title: 'Comments & recommendations', text: row?.quote_items?.meta?.recommendations || '' }],
      codes: [{ heading: BOOK_HEADING, image: qr, text: paid ? `Scan to book your next visit with ${profileData.name || 'us'}.` : 'Scan to pay and book this quote as it is.' }],
      footer: `${paid ? 'Tax invoice' : 'Quote'} issued via Torqued. Prices include 15% GST.`,
    });
    return doc.output('datauristring').split(',')[1];
  };
  const [mechResendCooldown, setMechResendCooldown] = useState(0);
  const [mechResendMsg, setMechResendMsg] = useState<string | null>(null);

  useEffect(() => {
    if (mechResendCooldown <= 0) return;
    const t = setInterval(() => setMechResendCooldown(c => Math.max(0, c - 1)), 1000);
    return () => clearInterval(t);
  }, [mechResendCooldown]);
  
  // Listen for returning Stripe subscription sessions
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const sessionId = params.get('session_id');
    if (!sessionId || !user) return;

    (async () => {
      try {
        // A session_id is present on a checkout return (cancel goes to ?canceled=true).
        // The server reads that checkout back from Stripe before unlocking anything.
        const res = await mechanicFetch('/api/mechanic/activate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mechanicId: user.id, sessionId }),
        });
        if (!res.ok) throw new Error((await res.json().catch(() => null))?.error || 'Activation failed');
        await mechanicFetch('/api/mechanic/save-onboarding', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ mechanicId: user.id, fields: {}, complete: true }),
        });
        setOnboardingComplete(true);
        setJustActivated(true); markSubscriptionActive(); // unlock now
      } catch (err) {
        console.error('Subscription activation failed:', err);
      } finally {
        window.history.replaceState({}, document.title, window.location.pathname);
      }
    })();
  }, [user]);

  // Reliable subscription status sync on load (service role — survives refresh)
  useEffect(() => {
    if (!user) return;
    mechanicFetch(`/api/mechanic/status?id=${user.id}`)
      .then(r => r.json())
      .then(d => { if (d.subscriptionActive) setJustActivated(true); })
      .catch(() => {});
  }, [user]);

  // Reset profile to empty defaults when the logged-in user changes (prevents stale data leaking between accounts)
  useEffect(() => {
    setProfileData({
      name: '', phone: '', address: '', nzbn: '',
      serviceAreas: [], diagnosticTools: [], certifications: [],
      labourRate: 145, shopFee: 25, offersPpi: false,
      bio: '', profilePhotoUrl: '',
      bannerImage: 'https://images.unsplash.com/photo-1486006920555-c77dcf18193c?auto=format&fit=crop&q=80&w=1920',
    });
  }, [user?.id]);

  // Load mechanic data from Supabase on mount
  const [jobsReload, setJobsReload] = useState(0);   // bumped when a job is made elsewhere in the portal
  useEffect(() => {
    if (!user) return;

    // Profile — use admin-backed endpoint to bypass any RLS restrictions
    mechanicFetch(`/api/mechanic/profile?mechanicId=${user.id}`)
      .then(r => r.json())
      .then(({ profile: data }) => {
        if (!data) return;
        setCap(prev => ({
          ...prev,
          technicians: data.technicians ?? prev.technicians,
          parts_lead_days: data.parts_lead_days ?? prev.parts_lead_days,
          labour_rate: data.labour_rate ?? prev.labour_rate,
          cancellation_notice_hours: data.cancellation_notice_hours ?? prev.cancellation_notice_hours,
          cancellation_partial_refund_pct: data.cancellation_partial_refund_pct ?? prev.cancellation_partial_refund_pct,
        }));
        if (data.labour_rate != null) setQLabourRate(data.labour_rate);
        if (data.billing_start_date) setBillingStartDate(data.billing_start_date);
        setProfileData({
          name: data.name || '',
          phone: data.phone || '',
          address: data.address || '',
          nzbn: data.nzbn || '',
          serviceAreas: data.service_areas || [],
          diagnosticTools: data.diagnostic_tools || [],
          certifications: data.certifications || [],
          labourRate: data.labour_rate ?? 145,
          shopFee: data.shop_fee ?? 25,
          offersPpi: !!data.offers_ppi,
          bio: data.bio || '',
          profilePhotoUrl: data.profile_photo_url || '',
          bannerImage: data.banner_image || 'https://images.unsplash.com/photo-1486006920555-c77dcf18193c?auto=format&fit=crop&q=80&w=1920',
        });
      })
      .catch(err => console.error('[mechanic profile load]', err));

    // Subscription status + payment history
    mechanicFetch(`/api/mechanic/billing?mechanicId=${user.id}`).then(r => r.json()).then(setBilling).catch(() => {});
    // Staff roster (team members + shifts)
    mechanicFetch(`/api/mechanic/roster?mechanicId=${user.id}`)
      .then(r => r.json())
      .then(d => { setRosterStaff(d.staff || []); setRosterShifts(d.shifts || []); setRosterLoaded(true); })
      .catch(() => setRosterLoaded(true));
    // Customers who've interacted with this workshop
    mechanicFetch(`/api/mechanic/customers?mechanicId=${user.id}`).then(r => r.json()).then(d => { setCustomers(d.customers || []); setAccountsReady(d.accountsReady !== false); }).catch(() => {});
    // Mechanic availability slots + closed periods
    mechanicFetch(`/api/mechanic/availability?mechanicId=${user.id}`)
      .then(r => r.json())
      .then(d => {
        const slots = d.slots || [];
        setMechAvailability(slots);
        setClosedPeriods(d.closedPeriods || []);
        if (slots.length) {
          setOperatingHours(prev => prev.map(oh => {
            const slot = slots.find((s: any) => s.day_of_week === oh.dayOfWeek);
            if (!slot) return { ...oh, enabled: false };
            return { ...oh, enabled: true, startTime: (slot.start_time as string).slice(0, 5), endTime: (slot.end_time as string).slice(0, 5) };
          }));
        }
      })
      .catch(() => {});

    // Incoming jobs from bookings assigned to this mechanic (service role — bypasses RLS)
    mechanicFetch(`/api/mechanic/jobs?mechanicId=${user.id}`)
      .then(r => r.json())
      .then(({ jobs: rows }) => {
        const all = rows || [];
        setAllJobRows(all);
        // Real revenue this week = paid jobs in the last 7 days (no commission — paid out in full)
        const weekAgo = Date.now() - 7 * 864e5;
        const paidThisWeek = all.filter((r: any) => r.payment_status === 'confirmed' && new Date(r.completed_at || r.created_at).getTime() >= weekAgo);
        setWeekRevenue(Math.round(paidThisWeek.reduce((s: number, r: any) => s + (parseFloat(r.total_price) || 0), 0)));
        // Job History = accepted/in-progress/completed jobs + all cold quotes (mechanic-created)
        setPastJobs(all.filter((r: any) => ['completed', 'in_progress', 'accepted'].includes(r.status) || r.is_cold_quote));
        // Incoming queue = real customer jobs still needing action + quoted jobs (show in SENT filter)
        const data = all.filter((r: any) => ['booked', 'pending_payment', 'pending', 'quoted'].includes(r.status) && !r.is_cold_quote);
        if (!data || data.length === 0) { setIncomingJobs([]); setPortalLoading(false); return; }
        const jobs = data.map((row: any) => ({
          id: row.id,
          reg: row.vehicle_rego || '',
          customerName: row.customer_name || '',
          customerEmail: row.email || '',
          vehicleLabel: row.vehicle_label || '',
          vehicleMake: row.vehicle_make || '',
          vehicleModel: row.vehicle_model || '',
          vehicleYear: row.vehicle_year || null,
          model: row.vehicle_rego || (row.customer_name || 'Unknown Vehicle'),
          details: [row.date, row.payment_method].filter(Boolean).join(' • '),
          suggestedQuote: parseFloat(row.total_price) || 0,
          services: (row.description || '').startsWith('[EV Quote Request]')
            ? ['Manual Quote']
            : (row.service_ids || []).map((id: string) => SERVICES.find(s => s.id === id)?.name || id),
          description: (row.description || row.fault_code || '').replace(/^\[EV Quote Request\]\s*/, ''),
          status: row.status === 'booked' ? 'Booked via Torqued' : row.status === 'quoted' ? 'Quote Sent'
            : (row.status === 'pending' && (parseFloat(row.total_price) || 0) === 0) ? 'Quote Requested'
            : 'Awaiting Payment',
          rawStatus: row.status,
          payment_status: row.payment_status,
          profit: Math.round((parseFloat(row.total_price) || 0) * 0.65),
          quoteItems: row.quote_items || null,
        }));
        setIncomingJobs(prev => {
          const dbIds = new Set(jobs.map((j: any) => j.id));
          const localOnly = prev.filter(j => !dbIds.has(j.id));
          return [...jobs, ...localOnly];
        });
        setPortalLoading(false);
      }).catch(() => { setPortalLoading(false); });

    // Parts inventory — routed through Express (service role) to bypass RLS issues
    mechanicFetch(`/api/mechanic/parts?mechanicId=${user.id}`)
      .then(r => r.json())
      .then(({ parts: rows }) => {
        if (!rows?.length) return;
        const dbParts = rows.map((row: any) => ({
          id: row.id,
          name: row.name,
          quantity: row.quantity,
          unitPrice: parseFloat(row.unit_price) || 0,
          description: row.description ?? undefined,
          minStockLevel: row.min_stock_level ?? undefined,
          categoryId: row.category_id ?? null,
          spec: row.spec ?? null,
          unit: row.unit || 'each',
          supplier: row.supplier ?? null,
          sellPriceInclGst: row.sell_price_incl_gst != null ? parseFloat(row.sell_price_incl_gst) : null,
        }));
        setParts(prev => {
          const dbIds = new Set(dbParts.map((p: any) => p.id));
          const localOnly = prev.filter((p: any) => !dbIds.has(p.id));
          return [...dbParts, ...localOnly];
        });
      })
      .catch(() => {});

    fetch('/api/part-categories').then(r => r.json()).then(d => setPartCategories(d.categories || [])).catch(() => {});
    mechanicFetch(`/api/mechanic/reorder-queue?mechanicId=${user.id}`).then(r => r.json()).then(d => setReorderQueue(d.items || [])).catch(() => {});
  }, [user, jobsReload]);

  const [searchQuery, setSearchQuery] = useState('');
  const [billingStartDate, setBillingStartDate] = useState<string | null>(null);
  const [activeTab, setActiveTab ] = useState(() => ({ '/onboarding/migrate': 'import', '/settings/data/import': 'import' }[window.location.pathname] || 'dashboard'));
  const [historyRego, setHistoryRego] = useState<string | null>(null);
  const [pdfReady, setPdfReady] = useState<{ url: string; filename: string } | null>(null);
  const [jobsSubtab, setJobsSubtab] = useState<'accept' | 'today' | 'upcoming' | 'history' | 'payments' | 'cold'>('accept');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [modalInsights, setModalInsights] = useState<{ title: string; detail: string; severity: string }[]>([]);
  const [calendarView, setCalendarView] = useState<'day' | 'week' | 'month'>('week');
  const [calendarMonth, setCalendarMonth] = useState(() => { const d = new Date(); return { year: d.getFullYear(), month: d.getMonth() }; });
  const [calendarDayDate, setCalendarDayDate] = useState<string>(() => localISO(new Date()));
  const [runsheetDate, setRunsheetDate] = useState<string>(() => localISO(new Date()));
  const [parts, setParts] = useState<InventoryPart[]>([]);
  const [partCategories, setPartCategories] = useState<{ id: number; slug: string; display: string; job_group: string }[]>([]);
  const [reorderQueue, setReorderQueue] = useState<any[]>([]);
  const [incomingJobs, setIncomingJobs] = useState<any[]>([]);
  const [weekRevenue, setWeekRevenue] = useState(0);
  const [pastJobs, setPastJobs] = useState<any[]>([]);
  // Every booking row for this workshop, all channels (online, phone, walk-in) —
  // the single source for the diary and the Quotes section.
  const [allJobRows, setAllJobRows] = useState<any[]>([]);
  const [jobHistory, setJobHistory] = useState<any[]>([]);
  const [billing, setBilling] = useState<any>(null);
  const [customers, setCustomers] = useState<any[]>([]);
  const [custSearch, setCustSearch] = useState('');
  const [healthSubtab, setHealthSubtab] = useState<'health' | 'ppi'>('health');
  const [ppiPreloadRego, setPpiPreloadRego] = useState('');
  const [ppiPreloadName, setPpiPreloadName] = useState('');
  const [ppiPreloadEmail, setPpiPreloadEmail] = useState('');
  const [ppiPreloadMileage, setPpiPreloadMileage] = useState('');
  const [ppiPreloadBooking, setPpiPreloadBooking] = useState('');
  // Editing a customer's contact details from the Customers tab
  const [editCustomer, setEditCustomer] = useState<any | null>(null);
  const CUST_BLANK = { name: '', email: '', phone: '', type: 'individual' as 'individual' | 'business', legalName: '', company: '', nzbn: '', address: '',
    hasAccount: false, terms: 'cash', dueDate: '', creditLimit: '', manualTerms: '', autoEmail: true, autoStatement: true };
  const [editCustForm, setEditCustForm] = useState(CUST_BLANK);
  const [accountsReady, setAccountsReady] = useState(true);
  const reloadCustomers = () => {
    if (!user) return;
    mechanicFetch(`/api/mechanic/customers?mechanicId=${user.id}`).then(r => r.json()).then(d => { setCustomers(d.customers || []); setAccountsReady(d.accountsReady !== false); }).catch(() => {});
  };
  const [editCustBusy, setEditCustBusy] = useState(false);

  const openEditCustomer = (c: any) => {
    const a = c.account || null;
    setEditCustomer(c);
    setEditCustForm({
      ...CUST_BLANK,
      name: a?.name || c.name || '', email: a?.email || c.email || '', phone: a?.phone || c.phone || '',
      type: a ? (a.customer_type === 'business' ? 'business' : 'individual') : c.business ? 'business' : 'individual',
      legalName: a?.legal_name || '', company: a?.company || c.company || '', nzbn: a?.nzbn || '', address: a?.bill_to_address || '',
      hasAccount: !!a || !!c.isNew, terms: a?.payment_terms || 'cash', dueDate: a?.due_date || '',
      creditLimit: a?.credit_limit != null ? String(a.credit_limit) : '', manualTerms: a?.manual_terms || '', autoEmail: a ? a.auto_email_invoice !== false : true,
      autoStatement: a ? a.auto_statement !== false : true,
    });
  };
  const saveEditCustomer = async () => {
    if (!editCustomer || !user) return;
    setEditCustBusy(true);
    try {
      const f = editCustForm;
      if (f.hasAccount) {
        await mpost('/api/mechanic/customer-account', { account: {
          id: editCustomer.account?.id, customerType: f.type, legalName: f.legalName, company: f.company, nzbn: f.nzbn,
          name: f.name, email: f.email, phone: f.phone, billToAddress: f.address,
          paymentTerms: f.terms, dueDate: f.dueDate || null, creditLimit: f.creditLimit, manualTerms: f.manualTerms, autoEmailInvoice: f.autoEmail,
          autoStatement: f.type === 'business' ? f.autoStatement : undefined,
          regos: editCustomer.regos || [],
        } });
      }
      if (editCustomer.isNew || !(editCustomer.regos?.length || editCustomer.email || editCustomer.phone || editCustomer.importedId)) {
        reloadCustomers(); setEditCustomer(null); return;
      }
      const r = await mechanicFetch('/api/mechanic/update-customer', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mechanicId: user.id,
          regos: editCustomer.regos || [],
          oldEmail: editCustomer.email || undefined,
          oldPhone: editCustomer.phone || undefined,
          oldName: editCustomer.name || undefined,
          importedId: editCustomer.importedId || undefined,
          name: editCustForm.name || editCustForm.company || editCustForm.legalName, email: editCustForm.email, phone: editCustForm.phone,
        }),
      });
      if (!r.ok) { const d = await r.json().catch(() => ({})); alert(d.error || 'Could not save customer.'); return; }
      reloadCustomers();
      setEditCustomer(null);
    } catch (e: any) { alert(e?.message || 'Could not save customer.'); }
    finally { setEditCustBusy(false); }
  };
  const [chatMessages, setChatMessages] = useState<{ role: 'user' | 'assistant'; content: string }[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const addPartToOrder = (name: string, qty = 1, forRego?: string) => {
    const clean = name.trim(); if (!clean) return;
    savePartsToOrder([...partsToOrder, { id: Math.random().toString(36).slice(2), name: clean, qty, forRego }]);
  };

  const sendChat = async (overrideText?: string) => {
    const text = (overrideText ?? chatInput).trim();
    const photo = chatPhoto;
    if (!text && !photo || chatBusy) return;
    // Command: "order: <part> [xN]" adds straight to the parts-to-order list (no AI call)
    const orderCmd = text.match(/^(?:order|add to order(?: list)?)\s*[:\-]?\s*(.+)/i);
    if (orderCmd && !photo) {
      const raw = orderCmd[1].trim();
      const qm = raw.match(/\s*x\s*(\d+)\s*$/i);
      const qty = qm ? parseInt(qm[1], 10) : 1;
      const partName = raw.replace(/\s*x\s*\d+\s*$/i, '').trim();
      addPartToOrder(partName, qty, quoteJob?.reg);
      setChatMessages(m => [...m, { role: 'user', content: text }, { role: 'assistant', content: `✓ Added "${partName}"${qty > 1 ? ` ×${qty}` : ''} to your Parts-to-order list (see the Parts page).` }]);
      setChatInput('');
      return;
    }
    const userMsg: any = { role: 'user' as const, content: text || 'What can you see in this image?' };
    if (photo) userMsg.image = photo;
    const next = [...chatMessages, userMsg];
    setChatMessages(next); setChatInput(''); setChatPhoto(null); setChatBusy(true);
    try {
      const r = await mechanicFetch('/api/ai/mechanic-assistant', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: next, vehicle: quoteJob?.model || undefined, rego: quoteJob?.reg || undefined, mechanicId: user?.id }),
      });
      const d = await r.json();
      setChatMessages(m => [...m, { role: 'assistant', content: r.ok ? d.reply : (d.error || 'Assistant unavailable.') }]);
    } catch {
      setChatMessages(m => [...m, { role: 'assistant', content: 'Could not reach the assistant.' }]);
    } finally { setChatBusy(false); }
  };

  // Job notes: { [bookingId]: { open: bool, notes: [], input: str, loading: bool } }
  const [jobNotes, setJobNotes] = useState<Record<string, { open: boolean; notes: { id: string; note: string; author: string; created_at: string }[]; input: string; loading: boolean }>>({});
  // Vehicle photos per rego
  const [vehiclePhotos, setVehiclePhotos] = useState<Record<string, { open: boolean; photos: { id: string; photo_url: string; comment: string; uploaded_by: string; created_at: string; booking_id?: string }[]; comment: string; loading: boolean }>>({});

  const openJobNotes = async (bookingId: string) => {
    setJobNotes(prev => ({ ...prev, [bookingId]: { ...prev[bookingId], open: true, loading: true, notes: prev[bookingId]?.notes || [], input: prev[bookingId]?.input || '' } }));
    try {
      const r = await mechanicFetch(`/api/booking/${bookingId}/notes`);
      const d = await r.json();
      setJobNotes(prev => ({ ...prev, [bookingId]: { ...prev[bookingId], notes: d.notes || [], loading: false } }));
    } catch { setJobNotes(prev => ({ ...prev, [bookingId]: { ...prev[bookingId], loading: false } })); }
  };

  const addJobNote = async (bookingId: string) => {
    const s = jobNotes[bookingId];
    if (!s?.input?.trim()) return;
    const note = s.input.trim();
    setJobNotes(prev => ({ ...prev, [bookingId]: { ...prev[bookingId], input: '', loading: true } }));
    try {
      const r = await mechanicFetch(`/api/booking/${bookingId}/notes`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note, author: profileData.name || 'mechanic' }),
      });
      const d = await r.json();
      if (d.note) setJobNotes(prev => ({ ...prev, [bookingId]: { ...prev[bookingId], notes: [d.note, ...(prev[bookingId]?.notes || [])], loading: false } }));
    } catch { setJobNotes(prev => ({ ...prev, [bookingId]: { ...prev[bookingId], loading: false } })); }
  };

  const deleteJobNote = async (bookingId: string, noteId: string) => {
    await mechanicFetch(`/api/booking/${bookingId}/notes/${noteId}`, { method: 'DELETE' });
    setJobNotes(prev => ({ ...prev, [bookingId]: { ...prev[bookingId], notes: (prev[bookingId]?.notes || []).filter(n => n.id !== noteId) } }));
  };

  const openVehiclePhotos = async (rego: string) => {
    setVehiclePhotos(prev => ({ ...prev, [rego]: { ...prev[rego], open: true, loading: true, photos: prev[rego]?.photos || [], comment: prev[rego]?.comment || '' } }));
    try {
      const r = await mechanicFetch(`/api/vehicle-photos/${rego}`);
      const d = await r.json();
      setVehiclePhotos(prev => ({ ...prev, [rego]: { ...prev[rego], photos: d.photos || [], loading: false } }));
    } catch { setVehiclePhotos(prev => ({ ...prev, [rego]: { ...prev[rego], loading: false } })); }
  };

  const uploadVehiclePhoto = async (rego: string, file: File, bookingId?: string) => {
    setVehiclePhotos(prev => ({ ...prev, [rego]: { ...prev[rego], loading: true } }));
    try {
      const base64 = await new Promise<string>((res, rej) => {
        const reader = new FileReader(); reader.onload = () => res(reader.result as string); reader.onerror = rej; reader.readAsDataURL(file);
      });
      const comment = vehiclePhotos[rego]?.comment || '';
      const r = await mechanicFetch('/api/vehicle-photos', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rego, bookingId: bookingId || null, imageBase64: base64, comment, uploadedBy: profileData.name || 'mechanic' }),
      });
      const d = await r.json();
      if (d.photo) {
        setVehiclePhotos(prev => ({ ...prev, [rego]: { ...prev[rego], photos: [d.photo, ...(prev[rego]?.photos || [])], comment: '', loading: false } }));
      } else {
        setVehiclePhotos(prev => ({ ...prev, [rego]: { ...prev[rego], loading: false } }));
      }
    } catch { setVehiclePhotos(prev => ({ ...prev, [rego]: { ...prev[rego], loading: false } })); }
  };

  const [showColdQuote, setShowColdQuote] = useState(false);
  const [coldBusy, setColdBusy] = useState(false);
  const [coldForm, setColdForm] = useState<{ customerName: string; email: string; phone: string; rego: string; make: string; model: string; description: string; date: string }>({ customerName: '', email: '', phone: '', rego: '', make: '', model: '', description: '', date: '' });

  // OTP / service history access states
  type HistoryAccessState = 'idle' | 'checking' | 'no_account' | 'prior_booking' | 'needs_otp' | 'otp_sent' | 'already_sent' | 'no_email' | 'entering_code' | 'verifying' | 'granted' | 'error';
  const [histAccessState, setHistAccessState] = useState<HistoryAccessState>('idle');
  const [histAccessMsg, setHistAccessMsg] = useState<string | null>(null);
  const [histOtpInput, setHistOtpInput] = useState('');
  const [histOtpExpiry, setHistOtpExpiry] = useState<string | null>(null);
  const [unlockedHistory, setUnlockedHistory] = useState<{ imported: any[]; torquedJobs: any[] } | null>(null);
  const [coldRegoLookedUp, setColdRegoLookedUp] = useState(false);
  useEffect(() => { setColdJobs([]); }, [coldForm.rego, coldForm.make, coldForm.model, showColdQuote]);
  useEffect(() => { setColdManual([]); setColdStep('details'); }, [showColdQuote]);

  // The owner reads the 6-digit code from their email → unlock straight away.
  const unlockHistoryWithCode = async () => {
    if (!user?.id || !coldForm.rego || histOtpInput.replace(/\D/g, '').length !== 6) return;
    setHistAccessState('verifying'); setHistAccessMsg(null);
    try {
      const r = await mechanicFetch('/api/mechanic/verify-history-code', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mechanicId: user.id, rego: coldForm.rego, code: histOtpInput }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.granted) {
        setHistAccessState(d.cancelled ? 'error' : 'otp_sent');
        setHistAccessMsg(d.error || 'That code didn\'t work.');
        return;
      }
      setUnlockedHistory({ imported: d.imported || [], torquedJobs: d.jobs || [] });
      setHistAccessState('granted'); setHistOtpInput(''); setHistAccessMsg(null);
    } catch { setHistAccessState('otp_sent'); setHistAccessMsg('Could not connect. Please try again.'); }
  };
  const resendHistoryRequest = async () => {
    if (!user?.id || !coldForm.rego) return;
    try {
      const r = await mechanicFetch('/api/mechanic/request-history-link', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mechanicId: user.id, rego: coldForm.rego, customerEmail: coldForm.email || undefined, resend: true }),
      });
      const d = await r.json().catch(() => ({}));
      setHistAccessMsg(d.resent ? 'Sent again — same code and link.' : d.alreadySent ? 'Already sent in the last couple of minutes — ask them to check their inbox (and spam).' : d.error || 'Could not resend.');
    } catch { setHistAccessMsg('Could not connect. Please try again.'); }
  };

  const checkHistoryAccess = async (plateRego: string) => {
    if (!user?.id || !plateRego) return;
    setHistAccessState('checking');
    setHistAccessMsg(null);
    setUnlockedHistory(null);
    try {
      // Now emails the owner a 12-hour ACCESS LINK (no code to relay).
      const r = await mechanicFetch('/api/mechanic/request-history-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mechanicId: user.id, rego: plateRego, customerEmail: coldForm.email || undefined }),
      });
      const d = await r.json();
      if (!d.hasAccount) { setHistAccessState('no_account'); return; }
      if (d.priorBooking) {
        const sr = await mechanicFetch(`/api/mechanic/history-access-status?mechanicId=${encodeURIComponent(user.id)}&rego=${encodeURIComponent(plateRego)}`);
        if (sr.ok) { const sd = await sr.json(); if (sd.granted) { setUnlockedHistory({ imported: sd.imported || [], torquedJobs: sd.jobs || [] }); setHistAccessState('granted'); return; } }
        setHistAccessState('prior_booking');
        return;
      }
      if (d.noEmail) { setHistAccessState('no_email'); return; }
      if (d.alreadySent) { setHistOtpExpiry(d.expiresAt); setHistAccessState('already_sent'); return; }
      if (d.linkSent) { setHistOtpExpiry(d.expiresAt); setHistAccessState('otp_sent'); return; }
      setHistAccessState('needs_otp');
    } catch {
      setHistAccessState('error');
      setHistAccessMsg('Could not connect. Please try again.');
    }
  };

  // Poll whether the customer has tapped their access link yet.
  const verifyHistOtp = async () => {
    if (!user?.id || !coldForm.rego) return;
    setHistAccessState('verifying');
    try {
      const r = await mechanicFetch(`/api/mechanic/history-access-status?mechanicId=${encodeURIComponent(user.id)}&rego=${encodeURIComponent(coldForm.rego)}`);
      const d = await r.json();
      if (!r.ok || !d.granted) { setHistAccessState('otp_sent'); setHistAccessMsg('Not granted yet — ask the customer to approve it in their Torqued portal (My Garage) or tap the link in their email, then check again.'); return; }
      setUnlockedHistory({ imported: d.imported || [], torquedJobs: d.jobs || [] });
      setHistAccessState('granted');
      setHistAccessMsg(null);
    } catch {
      setHistAccessState('otp_sent');
      setHistAccessMsg('Could not connect. Please try again.');
    }
  };
  const [diagnosticStep, setDiagnosticStep] = useState<'review' | 'inspect' | 'quote' | 'sent'>('review');
  const [diagnosticFindings, setDiagnosticFindings] = useState('');
  const [findingsBusy, setFindingsBusy] = useState(false);
  const [customQuotePrice, setCustomQuotePrice] = useState('580');
  const [isAddingPart, setIsAddingPart] = useState(false);
  const [newPart, setNewPart] = useState<Partial<InventoryPart>>({ name: '', quantity: 0, unitPrice: 0, unit: 'each' });
  const [editingPartId, setEditingPartId] = useState<string | null>(null);
  const closePartForm = () => { setIsAddingPart(false); setEditingPartId(null); setNewPart({ name: '', quantity: 0, unitPrice: 0, unit: 'each' }); };
  const openPartEditor = (part: InventoryPart) => {
    setEditingPartId(part.id); setNewPart({ ...part }); setIsAddingPart(true);
    setTimeout(() => document.getElementById('part-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
  };
  const savePartEdit = async () => {
    const before = parts.find(p => p.id === editingPartId);
    if (!before || !user || !newPart.name?.trim()) return;
    // Only what changed is sent, so a stock level used on a job meanwhile isn't overwritten.
    const changed: Record<string, any> = {};
    for (const key of ['name', 'quantity', 'unitPrice', 'categoryId', 'spec', 'unit', 'supplier', 'sellPriceInclGst'] as const) {
      if ((newPart[key] ?? null) !== (before[key] ?? null)) changed[key] = newPart[key] ?? null;
    }
    closePartForm();
    if (!Object.keys(changed).length) return;
    setParts(prev => prev.map(p => p.id === before.id ? { ...p, ...changed } : p));
    try {
      const r = await mechanicFetch(`/api/mechanic/parts/${before.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mechanicId: user.id, ...changed }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'please try again');
    } catch (err: any) {
      setParts(prev => prev.map(p => p.id === before.id ? before : p));
      alert(`Couldn’t save the part: ${err?.message || 'please try again'}`);
    }
  };
  const [bookingLinkCopied, setBookingLinkCopied] = useState(false);
  const [profileData, setProfileData] = useState({
    name: '',
    nzbn: '',
    phone: '',
    address: '',
    serviceAreas: [] as string[],
    diagnosticTools: [] as string[],
    certifications: [] as string[],
    labourRate: 145,
    shopFee: 25,
    offersPpi: false,
    bio: '',
    profilePhotoUrl: '',
    bannerImage: 'https://images.unsplash.com/photo-1486006920555-c77dcf18193c?auto=format&fit=crop&q=80&w=1920'
  });
  const [profilePhotoUploading, setProfilePhotoUploading] = useState(false);

  // Load the vehicle's portable service history (imported + Torqued jobs) when a job is opened
  useEffect(() => {
    const job = incomingJobs.find(j => j.id === selectedJobId);
    const reg = job?.reg;
    if (!reg) { setJobHistory([]); return; }
    mechanicFetch(`/api/history/${encodeURIComponent(reg)}`)
      .then(r => r.json())
      .then(({ imported, jobs }) => {
        const fromImports = (imported || []).map((h: any, i: number) => {
          // Pre-purchase inspections done through Torqued (by ANY platform workshop)
          // are Torqued records, not customer-supplied "external" ones.
          const isPpi = h.source === 'ppi' || /^Pre-purchase inspection/i.test(h.work_done || '');
          return {
            id: `imp${i}`, date: h.service_date || '', mileage: h.mileage || undefined,
            service: h.work_done || 'Service', provider: h.provider || 'Customer record',
            isExternal: !isPpi, isPpi, ppiNotes: isPpi ? String(h.notes || '').replace(/\n?\[PPI#[^\]]*\]/, '').trim() : undefined,
          };
        });
        const fromJobs = (jobs || []).filter((j: any) => j.status === 'completed').map((j: any) => ({
          id: `job${j.id}`, date: j.completed_at || j.date || j.created_at,
          service: (j.service_ids || []).map((id: string) => SERVICES.find(s => s.id === id)?.name || id).join(', ') || 'Torqued service',
          provider: 'Torqued', isExternal: false,
        }));
        setJobHistory([...fromImports, ...fromJobs]);
      })
      .catch(() => setJobHistory([]));
  }, [selectedJobId, incomingJobs]);

  // Check-out modal state
  const [checkoutModal, setCheckoutModal] = useState<{ job: any } | null>(null);
  const [rescheduleModal, setRescheduleModal] = useState<{ job: any } | null>(null);
  const [refundModal, setRefundModal] = useState<{ job: any } | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [refundBusy, setRefundBusy] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleComment, setRescheduleComment] = useState('');
  const [rescheduleSending, setRescheduleSending] = useState(false);
  const [checkoutKm, setCheckoutKm] = useState('');
  const [checkoutNotes, setCheckoutNotes] = useState('');
  const [checkoutBusy, setCheckoutBusy] = useState(false);
  const [checkoutSendInvoice, setCheckoutSendInvoice] = useState(false);
  const [checkoutNotify, setCheckoutNotify] = useState(true);
  const [payMenu, setPayMenu] = useState<string | null>(null);

  const openCheckout = (job: any) => {
    const row = allJobRows.find((r: any) => r.id === job.id);
    const ps = row ? paySummary(row) : null;
    setCheckoutModal({ job }); setCheckoutKm(''); setCheckoutNotes('');
    // Default: send the invoice when something is still owed on a phone / walk-in job.
    setCheckoutSendInvoice(!!(row?.is_cold_quote && ps && ps.balance > 0));
    setCheckoutNotify(true);
  };

  const confirmCheckout = async () => {
    if (!checkoutModal) return;
    const { job } = checkoutModal;
    const km = parseInt(checkoutKm.replace(/\D/g, ''), 10);
    if (!Number.isFinite(km) || km <= 0) { alert('Please enter a valid odometer reading.'); return; }
    setCheckoutBusy(true);
    try {
      const r = await mechanicFetch('/api/mechanic/car-ready', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: job.id, km, notes: checkoutNotes.trim() || undefined, mechanicName: profileData.name, sendInvoice: checkoutSendInvoice, notifyCustomer: checkoutNotify }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) { alert(d.error || 'Could not complete checkout. Please try again.'); return; }
      if (d.row) upsertRow(d.row); else patchRow(job.id, { status: 'completed', completed_at: new Date().toISOString() });
      setIncomingJobs(prev => prev.filter(j => j.id !== job.id));
      setCheckoutModal(null);
      const bits = [`Checked out at ${km.toLocaleString()} km.`];
      if (checkoutSendInvoice) bits.push(d.invoice?.emailed ? `Invoice ${d.invoice.invoiceNo || ''} emailed to ${d.invoice.sentTo}.` : `Invoice not emailed: ${d.invoice?.reason || 'unknown error'} You can send it from Payments.`);
      if (checkoutNotify) bits.push(d.notified ? 'Customer told their car is ready.' : 'No customer email on file — give them a call.');
      alert(bits.join('\n'));
    } catch { alert('Could not complete checkout.'); }
    finally { setCheckoutBusy(false); }
  };

  // Mechanic records the odometer at check-in
  const recordMileage = async (job: any, phase: 'in' | 'out') => {
    if (phase === 'out') { openCheckout(job); return; }
    const reg = job.reg;
    if (!reg) { alert('No registration on this job.'); return; }
    const entered = prompt(`Odometer reading (km) at check-IN (vehicle received) for ${reg}:`);
    if (entered == null) return;
    const km = parseInt(entered.replace(/\D/g, ''), 10);
    if (!Number.isFinite(km) || km <= 0) { alert('Please enter a valid number.'); return; }
    try {
      const r = await mechanicFetch(`/api/vehicles/${encodeURIComponent(reg)}/mileage`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mileage: km, phase, bookingId: job.id }),
      });
      if (!r.ok) { alert('Could not save mileage.'); return; }
      alert(`Checked in at ${km.toLocaleString()} km. Updated system-wide for ${reg}.`);
    } catch { alert('Could not save mileage.'); }
  };

  // Mechanic sends a real email to the customer (reply-to hello@torqued.site)
  const messageCustomer = async (job: any) => {
    const msg = prompt(`Message to the customer about ${job.reg || 'this job'}:`);
    if (msg == null || !msg.trim()) return;
    try {
      const r = await mechanicFetch('/api/mechanic/message-customer', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ bookingId: job.id, message: msg }),
      });
      const d = await r.json();
      alert(r.ok ? 'Message emailed to the customer.' : (d.error || 'Could not send message.'));
    } catch { alert('Could not send message.'); }
  };

  const handleAcceptJob = async (jobId: string) => {
    const job = incomingJobs.find(j => j.id === jobId);
    if (!job) return;

    // Remove from incoming + persist accepted status (service role — survives refresh)
    const customerName = (job as any).customerName || (job.model.includes(' — ') ? job.model.split(' — ').slice(1).join(' — ') : '');
    // Check billing_start_date before accepting
    const acceptResp = await mechanicFetch('/api/mechanic/update-job-status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingId: jobId, status: 'accepted' }) });
    if (acceptResp.status === 403) {
      const d = await acceptResp.json();
      alert(d.error || 'Your subscription has not yet started. You cannot accept jobs yet.');
      return;
    }
    setIncomingJobs(incomingJobs.filter(j => j.id !== jobId));
    patchRow(jobId, { status: 'accepted' });
    // Add to pastJobs so it appears immediately in Today / Upcoming tabs
    setPastJobs(prev => [{
      id: job.id, vehicle_rego: job.reg, customer_name: customerName || job.model,
      service_ids: [], total_price: String(job.suggestedQuote), quote_items: job.quoteItems,
      status: 'accepted', date: job.details?.split(' • ')?.[0] || null,
      payment_status: 'confirmed', description: job.description, is_cold_quote: false,
    }, ...prev]);

    setActiveTab('calendar');
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setProfileSaveStatus('idle'); setProfileSaveError(null);
    try {
      const r = await mechanicFetch('/api/mechanic/save-onboarding', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mechanicId: user.id, fields: {
          name: profileData.name, phone: profileData.phone, address: profileData.address,
          nzbn: profileData.nzbn, service_areas: profileData.serviceAreas,
          diagnostic_tools: profileData.diagnosticTools, certifications: profileData.certifications,
          labour_rate: profileData.labourRate, shop_fee: profileData.shopFee,
          offers_ppi: profileData.offersPpi, bio: profileData.bio,
        }}),
      });
      const d = await r.json();
      if (!r.ok) { setProfileSaveStatus('error'); setProfileSaveError(d.error || 'Could not save profile.'); return; }
      // Keep cap in sync with the saved labour rate
      setCap(prev => ({ ...prev, labour_rate: profileData.labourRate }));
      setProfileSaveStatus('saved');
      setTimeout(() => setProfileSaveStatus('idle'), 3000);
      // Trigger server-side geocode for updated address
      if (profileData.address) {
        setAddressUpdateStatus('updating');
        try {
          await mechanicFetch('/api/mechanic/update-address', {
            method: 'POST', headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ mechanicId: user.id, address: profileData.address }),
          });
          setAddressUpdateStatus('updated');
          setTimeout(() => setAddressUpdateStatus('idle'), 3000);
        } catch { setAddressUpdateStatus('error'); }
      }
    } catch { setProfileSaveStatus('error'); setProfileSaveError('Connection error. Please try again.'); }
  };

  const isDiagnosticJob = (j: any) => j.services?.includes('Diagnostic Inspection');
  const quotesNeedingAction = allJobRows.filter(isQuoteRow).filter((r: any) => ['needs_quote', 'not_sent'].includes(quoteStatusOf(r))).length;
  const pendingJobsCount = incomingJobs.filter(j => !isDiagnosticJob(j)).length;

  const sidebarItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'jobs', label: 'My Jobs', icon: Inbox, badge: pendingJobsCount > 0 ? pendingJobsCount : undefined },
    { id: 'quotes', label: 'Quotes', icon: PenSquare, badge: quotesNeedingAction > 0 ? quotesNeedingAction : undefined },
    { id: 'customers', label: 'Customers', icon: User },
    { id: 'vehicle-health', label: 'Vehicle Health', icon: HeartPulse },
    { id: 'assistant', label: 'Assistant', icon: MessageCircle },
    { id: 'calendar', label: 'Calendar', icon: CalendarIcon },
    { id: 'parts', label: 'Parts', icon: Package },
    { id: 'payments', label: 'Payments', icon: CreditCard },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const weeklyRevenueData = useMemo(() => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    const map: Record<string, number> = {}; days.forEach(d => map[d] = 0);
    pastJobs.filter(j => j.payment_status === 'confirmed').forEach(j => {
      const idx = (new Date(j.completed_at || j.created_at).getDay() + 6) % 7;
      map[days[idx]] += parseFloat(j.total_price) || 0;
    });
    return days.map(d => ({ day: d, amount: Math.round(map[d]) }));
  }, [pastJobs]);

  const renderDashboard = () => {
    const isConfirmedCalendarJob = (j: any) => !!j.date && (j.status === 'accepted' || j.status === 'in_progress' || j.status === 'completed' || j.payment_status === 'confirmed');
    const todaysJobs = pastJobs.filter((j: any) => isConfirmedCalendarJob(j) && localISO(new Date(j.date)) === localISO(new Date()))
      .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
    return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <Card className="p-3 sm:p-4 space-y-1 bg-card border-border">
          <p className="text-[10px] font-bold uppercase text-muted">Today's Jobs</p>
          <div className="flex items-end gap-2">
            <h3 className="text-xl sm:text-3xl text-foreground">{todaysJobs.length}</h3>
          </div>
        </Card>
        <Card className="p-3 sm:p-4 space-y-1 bg-card border-border">
          <p className="text-[10px] font-bold uppercase text-muted">Revenue (7d, net)</p>
          <div className="flex items-end gap-2">
            <h3 className="text-xl sm:text-3xl text-foreground">{formatCurrency(weekRevenue)}</h3>
          </div>
        </Card>
        <Card className="p-3 sm:p-4 space-y-1 bg-card border-border">
          <p className="text-[10px] font-bold uppercase text-muted">Pending</p>
          <div className="flex items-end gap-2">
            <h3 className="text-xl sm:text-3xl text-foreground">{incomingJobs.length}</h3>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <Card className="h-full p-6 flex flex-col gap-6">
            <div className="flex justify-between items-center">
              <h3 className="text-xl">Weekly Revenue</h3>
            <select className="bg-transparent text-xs font-bold uppercase outline-none">
              <option>This Week</option>
              <option>Last Week</option>
            </select>
          </div>
          <div className="relative flex-1 min-h-[300px] w-full">
            <div className="absolute inset-0">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyRevenueData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="currentColor" className="opacity-10" />
                <XAxis 
                  dataKey="day" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 700, fill: 'currentColor' }} 
                  className="text-muted"
                  dy={10} 
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 700, fill: 'currentColor' }} 
                  className="text-muted"
                />
                <Tooltip 
                  cursor={{ fill: 'currentColor', opacity: 0.05 }}
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    borderRadius: '16px', 
                    border: '1px solid hsl(var(--border))', 
                    boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                    color: 'hsl(var(--foreground))'
                  }}
                  itemStyle={{ color: 'hsl(var(--foreground))' }}
                />
                <Bar dataKey="amount" fill="#FF1800" radius={[6, 6, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
            </div>
          </div>
        </Card>
      </div>

      <div className="flex flex-col">
          <Card className="flex-1 p-6 flex flex-col gap-4 bg-card border-border">
            <h3 className="text-xl text-foreground">Today's Schedule</h3>
            <div className="space-y-4">
              {todaysJobs.length === 0 && <p className="text-xs text-muted italic">No jobs scheduled for today.</p>}
              {todaysJobs.slice(0, 4).map((job: any) => (
                <div
                  key={job.id}
                  className="flex gap-4 items-start pb-4 border-b border-border last:border-0 cursor-pointer hover:bg-background -mx-2 px-2 rounded-xl transition-all"
                  onClick={() => { setActiveTab('jobs'); setJobsSubtab(job.status === 'completed' ? 'history' : 'today'); }}
                >
                  <div className="w-16 shrink-0 text-xs font-bold text-muted pt-0.5">{new Date(job.date).toLocaleTimeString('en-NZ', { hour: '2-digit', minute: '2-digit' })}</div>
                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-foreground break-words">{job.vehicle_label || job.vehicle_rego || job.customer_name || 'Job'}</h4>
                    <p className="text-xs text-muted">{(job.service_ids || []).map((id: string) => SERVICES.find((s: any) => s.id === id)?.name || id).join(', ') || jobSummaryTitle(job)}</p>
                    <span className={cn(
                    "inline-block mt-1.5 text-[10px] font-bold uppercase px-2 py-0.5 rounded",
                    job.status === 'in_progress' ? "bg-torqued-red text-white" : "bg-background text-muted"
                  )}>
                    {job.status === 'in_progress' ? 'In Progress' : job.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="space-y-2 mt-auto">
              {runsheetPicker(runsheetDate, setRunsheetDate, true)}
              <Button variant="outline" fullWidth size="sm" className="border-border text-foreground hover:bg-background" onClick={() => setActiveTab('calendar')}>View Full Calendar</Button>
            </div>
          </Card>
        </div>
      </div>

    </div>
    );
  };

  const renderParts = () => (
    <div className="space-y-6">
      <div className="flex justify-end items-center">
        <Button onClick={() => { closePartForm(); setIsAddingPart(true); }} className="flex items-center gap-2">
          <Plus size={18} /> Add Part
        </Button>
      </div>

      {isAddingPart && (
        <Card className="p-6 border-torqued-red/20 bg-card space-y-4">
          <div id="part-form" className="flex justify-between items-center scroll-mt-24">
            <h3 className="text-xl font-bold text-foreground">{editingPartId ? 'Edit part' : 'Add New Part'}</h3>
            <button onClick={closePartForm} aria-label="Close"><X size={20} className="text-muted hover:text-foreground" /></button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Input
              label="Part Name"
              placeholder="E.g. VW Oil Filter"
              value={newPart.name}
              onChange={(e) => setNewPart({ ...newPart, name: e.target.value })}
            />
            <div>
              <label className="text-xs font-bold text-muted uppercase tracking-wide block mb-1.5">Category</label>
              <select
                value={newPart.categoryId ?? ''}
                onChange={(e) => setNewPart({ ...newPart, categoryId: e.target.value ? Number(e.target.value) : null })}
                className="w-full bg-background border border-border rounded-xl px-3 h-11 text-sm text-foreground focus:outline-none focus:border-torqued-red"
              >
                <option value="">— None —</option>
                {partCategories.map(c => <option key={c.id} value={c.id}>{c.display}</option>)}
              </select>
            </div>
            <Input
              label="Spec / Type"
              placeholder="e.g. Castrol EDGE 5W-30 VW 502.00/507.00"
              value={newPart.spec || ''}
              onChange={(e) => setNewPart({ ...newPart, spec: e.target.value })}
            />
            <Input
              label="Quantity in stock"
              type="number"
              placeholder="0"
              value={newPart.quantity || ''}
              onChange={(e) => setNewPart({ ...newPart, quantity: parseInt(e.target.value) || 0 })}
            />
            <div>
              <label className="text-xs font-bold text-muted uppercase tracking-wide block mb-1.5">Unit</label>
              <select
                value={newPart.unit || 'each'}
                onChange={(e) => setNewPart({ ...newPart, unit: e.target.value as InventoryPart['unit'] })}
                className="w-full bg-background border border-border rounded-xl px-3 h-11 text-sm text-foreground focus:outline-none focus:border-torqued-red"
              >
                <option value="each">Each</option>
                <option value="litre">Litre</option>
                <option value="set">Set</option>
                <option value="pair">Pair</option>
              </select>
            </div>
            <Input
              label="Supplier"
              placeholder="e.g. Repco Dunedin"
              value={newPart.supplier || ''}
              onChange={(e) => setNewPart({ ...newPart, supplier: e.target.value })}
            />
            <Input
              label="Your cost ($, excl. GST)"
              type="number"
              placeholder="0.00"
              value={newPart.unitPrice || ''}
              onChange={(e) => setNewPart({ ...newPart, unitPrice: parseFloat(e.target.value) || 0 })}
            />
            <Input
              label={`Charge to customer (incl. GST, per ${newPart.unit || 'each'})`}
              type="number"
              placeholder="0.00"
              value={newPart.sellPriceInclGst ?? ''}
              onChange={(e) => setNewPart({ ...newPart, sellPriceInclGst: e.target.value ? parseFloat(e.target.value) : null })}
            />
          </div>
          <div className="flex gap-3">
            <Button className="flex-1" onClick={() => {
              if (editingPartId) { savePartEdit(); return; }
              if (newPart.name && user) {
                // Optimistic UI update
                const tempId = crypto.randomUUID();
                const optimistic: InventoryPart = { ...newPart as InventoryPart, id: tempId };
                setParts(prev => [...prev, optimistic]);
                setIsAddingPart(false);
                setNewPart({ name: '', quantity: 0, unitPrice: 0, unit: 'each' });
                // Persist via Express API (service role — bypasses RLS)
                mechanicFetch('/api/mechanic/parts', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    mechanicId: user.id, name: newPart.name,
                    quantity: newPart.quantity, unitPrice: newPart.unitPrice,
                    description: (newPart as any).description ?? null,
                    minStockLevel: (newPart as any).minStockLevel ?? null,
                    categoryId: newPart.categoryId ?? null, spec: newPart.spec || null,
                    unit: newPart.unit || 'each', supplier: newPart.supplier || null,
                    sellPriceInclGst: newPart.sellPriceInclGst ?? null,
                  }),
                })
                  .then(async r => {
                    const data = await r.json();
                    if (!r.ok) throw new Error(data?.error || `Server error ${r.status}`);
                    return data;
                  })
                  .then(({ part }) => {
                    if (part?.id) {
                      setParts(prev => prev.map(p => p.id === tempId ? { ...optimistic, id: part.id } : p));
                    }
                  })
                  .catch((err) => {
                    setParts(prev => prev.filter(p => p.id !== tempId));
                    alert(`Failed to save part: ${err?.message || 'please try again'}`);
                  });
              }
            }}>{editingPartId ? 'Save changes' : 'Save to Inventory'}</Button>
            <Button variant="outline" onClick={closePartForm}>Cancel</Button>
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-4 flex items-center gap-4 border-none bg-background text-foreground shadow-sm">
          <div className="w-10 h-10 bg-card rounded-lg flex items-center justify-center border border-border">
            <Package size={20} className="text-torqued-red" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-muted">Total Stock Value</p>
            <p className="text-2xl font-bold">{formatCurrency(parts.reduce((sum, p) => sum + (p.quantity * p.unitPrice), 0))} <span className="text-[10px] font-normal text-muted">excl. GST</span></p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-4 border-none bg-background text-foreground shadow-sm">
          <div className="w-10 h-10 bg-card rounded-lg flex items-center justify-center border border-border">
            <AlertCircle size={20} className="text-yellow-500" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-muted">Low Stock Items</p>
            <p className="text-2xl font-bold">{parts.filter(p => p.quantity <= (p.minStockLevel ?? 2)).length}</p>
          </div>
        </Card>
        <Card className="p-4 flex items-center gap-4 border-none bg-background text-foreground shadow-sm">
          <div className="w-10 h-10 bg-card rounded-lg flex items-center justify-center border border-border">
            <TrendingUp size={20} className="text-green-500" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase text-muted">Distinct Parts</p>
            <p className="text-2xl font-bold">{parts.length}</p>
          </div>
        </Card>
      </div>

      {partsToOrder.length > 0 && (
        <Card className="p-5 bg-card border-torqued-red/20 space-y-3">
          <div className="flex items-center gap-2">
            <AlertCircle size={18} className="text-torqued-red" />
            <h3 className="text-base font-black text-foreground">Parts to order ({partsToOrder.length})</h3>
          </div>
          <p className="text-xs text-muted">Parts flagged from quotes that you don't have in stock (e.g. cambelt kits). Order these before the job.</p>
          <div className="space-y-2">
            {partsToOrder.map(po => (
              <div key={po.id} className="flex items-center justify-between bg-background border border-border rounded-xl p-3 text-sm">
                <div>
                  <p className="font-bold text-foreground">{po.name} <span className="text-muted font-normal">× {po.qty}</span></p>
                  {po.forRego && <p className="text-[10px] text-muted uppercase tracking-widest">For {po.forRego}</p>}
                </div>
                <div className="flex gap-2">
                  <button onClick={() => { setEditingPartId(null); setIsAddingPart(true); setNewPart({ name: po.name, quantity: po.qty, unitPrice: 0 }); savePartsToOrder(partsToOrder.filter(x => x.id !== po.id)); }} className="text-[10px] font-bold text-torqued-red underline">Received → add to stock</button>
                  <button onClick={() => savePartsToOrder(partsToOrder.filter(x => x.id !== po.id))} className="text-muted hover:text-torqued-red"><X size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {reorderQueue.length > 0 && (
        <Card className="p-5 bg-card border-amber-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertCircle size={18} className="text-amber-500" />
              <h3 className="text-base font-black text-foreground">Need to Order ({reorderQueue.length})</h3>
            </div>
            <button
              className="text-[10px] font-bold text-torqued-red underline"
              onClick={() => {
                const lines = reorderQueue.map(r => `${r.label}\tQty ${r.quantity_needed}\t${r.mechanic_parts?.name ? `Possible duplicate of: ${r.mechanic_parts.name}` : ''}`);
                const csv = ['Part needed\tQuantity\tNotes', ...lines].join('\n');
                const blob = new Blob([csv], { type: 'text/tab-separated-values' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url; a.download = `need-to-order-${new Date().toISOString().slice(0, 10)}.tsv`; a.click();
                URL.revokeObjectURL(url);
              }}
            >Export list</button>
          </div>
          <p className="text-xs text-muted">Automatically raised when you accept a job needing a part you're not carrying enough of.</p>
          <div className="space-y-2">
            {reorderQueue.map(r => (
              <div key={r.id} className="flex items-center justify-between bg-background border border-border rounded-xl p-3 text-sm">
                <div>
                  <p className="font-bold text-foreground">{r.label} <span className="text-muted font-normal">× {r.quantity_needed}</span></p>
                  {r.mechanic_parts?.name && (
                    <p className="text-[10px] text-amber-600 dark:text-amber-400 font-bold uppercase tracking-widest">
                      You may already have this in your inventory — check "{r.mechanic_parts.name}" before ordering
                    </p>
                  )}
                </div>
                <div className="flex gap-2 shrink-0">
                  <button
                    onClick={async () => {
                      setReorderQueue(prev => prev.filter(x => x.id !== r.id));
                      try { await mechanicFetch(`/api/mechanic/reorder-queue/${r.id}/mark-ordered`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mechanicId: user?.id }) }); } catch {}
                    }}
                    className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 underline"
                  >Mark ordered</button>
                  <button
                    onClick={async () => {
                      setReorderQueue(prev => prev.filter(x => x.id !== r.id));
                      try { await mechanicFetch(`/api/mechanic/reorder-queue/${r.id}/dismiss`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mechanicId: user?.id }) }); } catch {}
                    }}
                    className="text-muted hover:text-torqued-red"
                  ><X size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <Card className="overflow-hidden bg-card border-border">
        {parts.length === 0 && <p className="p-8 text-center text-muted italic text-sm">No parts in your inventory yet. Add one above.</p>}
        {parts.length > 0 && (
        <table className="w-full text-left">
          <thead className="bg-background text-[10px] font-bold uppercase text-muted">
            <tr>
              <th className="px-6 py-4">Part Details</th>
              <th className="px-6 py-4">Category / Supplier</th>
              <th className="px-6 py-4">Stock Level</th>
              <th className="px-6 py-4">Cost / Sell (incl. GST)</th>
              <th className="px-6 py-4">Total Value</th>
              <th className="px-6 py-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {parts.map(part => (
              <tr key={part.id} className="hover:bg-background transition-colors group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 bg-background rounded flex items-center justify-center border border-border">
                      <Package size={14} className="text-muted" />
                    </div>
                    <div>
                      <p className="font-bold text-foreground">{part.name}</p>
                      {part.spec && <p className="text-xs text-muted">{part.spec}</p>}
                      {part.description && <p className="text-xs text-muted">{part.description}</p>}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-xs text-muted">
                  <p>{partCategories.find(c => c.id === part.categoryId)?.display || '—'}</p>
                  {part.supplier && <p className="text-[10px]">{part.supplier}</p>}
                </td>
                <td className="px-6 py-4">
                  <div className="flex items-center gap-2">
                    <span className={cn(
                      "font-bold",
                      part.quantity < 5 ? "text-torqued-red" : "text-foreground"
                    )}>{part.quantity} {part.unit === 'litre' ? 'L' : (part.unit || 'units')}</span>
                    {part.quantity < 5 && (
                      <span className="text-[8px] bg-torqued-red/20 text-torqued-red px-1.5 py-0.5 rounded font-bold uppercase tracking-widest border border-torqued-red/20">Order Now</span>
                    )}
                  </div>
                  <div className="w-24 h-1.5 bg-background rounded-full mt-1.5 overflow-hidden">
                    <div
                      className={cn("h-full", part.quantity < 5 ? "bg-torqued-red" : "bg-emerald-500")}
                      style={{ width: `${Math.min((part.quantity / 50) * 100, 100)}%` }}
                    />
                  </div>
                </td>
                <td className="px-6 py-4 font-medium text-muted">
                  <p>{formatCurrency(part.unitPrice)}</p>
                  {part.sellPriceInclGst != null && <p className="text-emerald-600 dark:text-emerald-400 font-bold">{formatCurrency(part.sellPriceInclGst)}</p>}
                </td>
                <td className="px-6 py-4 font-bold text-foreground">{formatCurrency(part.quantity * part.unitPrice)}</td>
                <td className="px-6 py-4 text-right">
                  <div className="flex justify-end gap-1">
                    <button type="button" aria-label={`Edit ${part.name}`} title="Edit" onClick={() => openPartEditor(part)}
                      className="p-2 hover:bg-background rounded-lg text-muted hover:text-foreground">
                      <PenSquare size={16} />
                    </button>
                    <button type="button" aria-label={`Delete ${part.name}`} title="Delete"
                      onClick={() => {
                        if (!window.confirm(`Delete ${part.name} from your inventory?`)) return;
                        if (editingPartId === part.id) closePartForm();
                        setParts(prev => prev.filter(p => p.id !== part.id));
                        mechanicFetch(`/api/mechanic/parts/${part.id}?mechanicId=${user?.id}`, { method: 'DELETE' })
                          .catch(() => {});
                      }}
                      className="p-2 hover:bg-torqued-red/20 rounded-lg text-muted hover:text-torqued-red"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        )}
      </Card>
    </div>
  );

  const renderIncomingJobs = (showOnlyDiagnostics = false) => {
    const allDiagnosticJobs = incomingJobs.filter(isDiagnosticJob);
    const queueJobs = allDiagnosticJobs.filter(j => !j.quoteItems);
    // sentJobs = jobs with status 'Quote Sent' (with or without structured quoteItems),
    // plus cold-quotes that have quoteItems built in the builder.
    // Once a quote is PAID it's a real job — drop it out of "Quoted" into My Jobs.
    const sentDiagJobs  = incomingJobs.filter(j => (j.status === 'Quote Sent' || !!j.quoteItems) && j.payment_status !== 'confirmed');
    const sentColdJobs  = pastJobs.filter((j: any) => j.is_cold_quote && !!j.quoteItems && j.payment_status !== 'confirmed');
    const sentJobs = [...sentDiagJobs, ...sentColdJobs];

    const displayJobs = showOnlyDiagnostics
      ? (manualQuoteFilter === 'queue' ? queueJobs : sentJobs)
      : incomingJobs.filter(j => !isDiagnosticJob(j));

    const title = showOnlyDiagnostics ? 'Manual Quotes' : 'Incoming Job Requests';
    const subtitle = showOnlyDiagnostics ? 'Diagnostic jobs needing quotes, and sent quotes waiting for booking' : 'Standard service and repair requests';

    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <p className="text-muted text-sm">{subtitle}</p>
          </div>
          {showOnlyDiagnostics && (
            <div className="flex gap-2 shrink-0">
              <Button size="sm" variant="outline" className="text-foreground border-border" onClick={() => { setActiveTab('quotes'); }}>View all quotes</Button>
              <Button size="sm" className="bg-torqued-red text-white" onClick={() => { setColdForm({ customerName: '', email: '', phone: '', rego: '', make: '', model: '', description: '', date: '' }); setShowColdQuote(true); }}>+ New quote</Button>
            </div>
          )}
        </div>

        {showOnlyDiagnostics && (
          <div className="flex gap-1 p-1 bg-card border border-border rounded-xl w-fit">
            <button
              onClick={() => setManualQuoteFilter('queue')}
              className={cn(
                'px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all',
                manualQuoteFilter === 'queue'
                  ? 'bg-torqued-red text-white shadow'
                  : 'text-muted hover:text-foreground'
              )}
            >
              To Be Quoted {queueJobs.length > 0 && <span className="ml-1.5 bg-white/20 text-inherit px-1.5 py-0.5 rounded-full">{queueJobs.length}</span>}
            </button>
            <button
              onClick={() => setManualQuoteFilter('sent')}
              className={cn(
                'px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-all',
                manualQuoteFilter === 'sent'
                  ? 'bg-torqued-red text-white shadow'
                  : 'text-muted hover:text-foreground'
              )}
            >
              Quoted {sentJobs.length > 0 && <span className="ml-1.5 bg-white/20 text-inherit px-1.5 py-0.5 rounded-full">{sentJobs.length}</span>}
            </button>
          </div>
        )}

        <div className="space-y-4">
          {displayJobs.length === 0 ? (
            <div className="text-center py-10 bg-card rounded-2xl border border-border">
              <p className="text-muted">
                {showOnlyDiagnostics
                  ? (manualQuoteFilter === 'queue' ? 'No jobs awaiting a quote' : 'No sent quotes pending booking')
                  : 'No jobs in this queue'}
              </p>
            </div>
          ) : displayJobs.map(job => (
          <Card key={job.id} className={cn('p-4 sm:p-5 bg-card space-y-3', job.quoteItems ? 'border-emerald-500/40' : 'border-border')}>
            {(() => {
              const jx = job as any;
              const custName = jx.customerName && jx.customerName !== job.reg ? jx.customerName : null;
              const vd = jx.vehicleLabel || (jx.vehicleMake ? `${jx.vehicleYear ? jx.vehicleYear + ' ' : ''}${jx.vehicleMake}${jx.vehicleModel ? ' ' + jx.vehicleModel : ''}`.trim() : null);
              const qi = job.quoteItems;
              const price = qi ? ((qi.parts || []).reduce((s: number, p: any) => s + (p.qty || 0) * (p.unitPrice || 0), 0) + (qi.labourHours || 0) * (qi.labourRate || 0) + (qi.other || []).reduce((s: number, o: any) => s + (o.amount || 0), 0) - (qi.discount || 0)) : job.suggestedQuote;
              return (<>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {job.reg && <span className="torqued-badge text-[10px]">{job.reg}</span>}
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted"><span className={cn('w-2 h-2 rounded-full', CHANNEL_META.online.dot)} />Online</span>
                      <span className={cn(PILL, qi ? 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30' : 'bg-amber-500/10 text-amber-600 border-amber-500/30')}>{qi ? 'Quote sent' : 'New request'}</span>
                    </div>
                    <p className="font-bold text-foreground truncate">{custName || job.reg || 'Customer'}</p>
                    {(vd || jx.customerEmail) && <p className="text-sm text-muted truncate">{[vd, jx.customerEmail].filter(Boolean).join(' · ')}</p>}
                    {job.services?.length > 0 && <p className="text-sm text-foreground/80">{job.services.join(', ')}</p>}
                    <p className="text-xs text-muted">{job.details}</p>
                    {job.description && <p className="text-xs text-muted italic line-clamp-2">&ldquo;{job.description}&rdquo;</p>}
                  </div>
                  <div className="text-right shrink-0 space-y-0.5">
                    <p className="font-bold text-lg text-torqued-red tabular-nums">{formatCurrency(price || 0)}</p>
                    <p className="text-[11px] text-muted">{qi ? 'Quoted · GST incl.' : 'Suggested · GST incl.'}</p>
                    {custName && (
                      <button onClick={() => { setActiveTab('customers'); setCustSearch(custName); }}
                        className="text-xs font-semibold text-muted hover:text-torqued-red underline underline-offset-2">View customer</button>
                    )}
                  </div>
                </div>
                {qi && (
                  <div className="rounded-xl border border-border bg-background p-3 space-y-1.5">
                    <p className="text-xs font-semibold text-muted">What you quoted</p>
                    {(qi.parts || []).filter((p: any) => p.name).map((p: any, i: number) => (
                      <div key={`p${i}`} className="flex justify-between text-xs"><span className="text-foreground">{p.name}{p.qty && p.qty !== 1 ? ` ×${p.qty}` : ''}</span><span className="text-muted tabular-nums">{formatCurrency((p.qty || 0) * (p.unitPrice || 0))}</span></div>
                    ))}
                    {qi.labourHours > 0 && (
                      <div className="flex justify-between text-xs"><span className="text-foreground">Labour ({qi.labourHours}h @ {formatCurrency(qi.labourRate || 0)})</span><span className="text-muted tabular-nums">{formatCurrency((qi.labourHours || 0) * (qi.labourRate || 0))}</span></div>
                    )}
                    {qi.shopFee > 0 && <div className="flex justify-between text-xs"><span className="text-foreground">Workshop fee</span><span className="text-muted tabular-nums">{formatCurrency(qi.shopFee)}</span></div>}
                    {(qi.other || []).filter((o: any) => o.label || o.amount).map((o: any, i: number) => (
                      <div key={`o${i}`} className="flex justify-between text-xs"><span className="text-foreground">{o.label || 'Other'}</span><span className="text-muted tabular-nums">{formatCurrency(o.amount || 0)}</span></div>
                    ))}
                    {qi.discount > 0 && <div className="flex justify-between text-xs"><span className="text-emerald-600">Discount</span><span className="text-emerald-600 tabular-nums">−{formatCurrency(qi.discount)}</span></div>}
                    {qi.notes && <p className="text-[11px] italic text-muted pt-1 border-t border-border">{qi.notes}</p>}
                  </div>
                )}
              </>);
            })()}
            <div className="flex flex-wrap gap-2">
              {showOnlyDiagnostics ? (
                <>
                  {job.quoteItems ? (
                    <>
                      <button type="button" className={actCls('green')} onClick={() => {
                        mechanicFetch('/api/mechanic/update-job-status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingId: job.id, status: 'in_progress' }) }).catch(() => {});
                        setIncomingJobs(prev => prev.map(j => j.id === job.id ? { ...j, services: j.services.filter(s => s !== 'Diagnostic Inspection').concat(['Quoted Job']) } : j));
                        setActiveTab('jobs');
                      }}>Move to My Jobs</button>
                      <button type="button" className={actCls('primary')} onClick={() => openQuoteEditor(job)}>Revise quote</button>
                    </>
                  ) : (
                    <button type="button" className={actCls('primary')} onClick={() => openQuoteEditor(job)}>Write quote</button>
                  )}
                  <button type="button" className={actCls('plain')} onClick={() => setSelectedJobId(job.id)}>Diagnostic report</button>
                  <button type="button" className={actCls('plain')} onClick={() => recordMileage(job, 'in')}>Check-in km</button>
                  <button type="button" className={actCls('plain')} onClick={() => messageCustomer(job)}>Message</button>
                </>
              ) : (
                <>
                  <button type="button" className={actCls('green')} onClick={() => handleAcceptJob(job.id)}>Accept job</button>
                  <button type="button" className={actCls('plain')} onClick={() => setSelectedJobId(job.id)}>Health report</button>
                  {(() => { const row = allJobRows.find((r: any) => r.id === job.id); return row && isPpiJob(row)
                    ? <button type="button" className={actCls('plain')} onClick={() => printChecklist(row)}>Print checklist</button> : null; })()}
                  <button type="button" className={actCls('plain')} onClick={() => recordMileage(job, 'in')}>Check-in km</button>
                  {/* Check-out records the odometer, marks the job complete, emails the customer their car is ready + a review link, and files it to history. One step. */}
                  <button type="button" className={actCls('plain')} onClick={() => recordMileage(job, 'out')}>Check out &amp; complete</button>
                  <button type="button" className={actCls('plain')} onClick={() => openQuoteEditor(job)}>Build quote</button>
                  <button type="button" className={actCls('amber')} onClick={async () => {
                    const amt = prompt('Refund amount (NZD). Leave blank for FULL refund:');
                    if (amt == null) return;
                    const r = await mechanicFetch('/api/stripe/refund', {
                      method: 'POST', headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ bookingId: job.id, amount: amt.trim() ? parseFloat(amt) : undefined }),
                    });
                    const d = await r.json();
                    if (d.success) {
                      await mechanicFetch('/api/mechanic/update-job-status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingId: job.id, status: 'cancelled' }) });
                      setIncomingJobs(incomingJobs.filter(j => j.id !== job.id));
                    }
                    alert(d.success ? `Refunded $${d.refunded}. Booking cancelled.` : (d.error || 'Refund failed.'));
                  }}>Refund</button>
                  <button type="button" className={actCls('blue')} onClick={() => { setRescheduleModal({ job }); setRescheduleDate(''); setRescheduleComment(''); }}>Request reschedule</button>
                  <button type="button" className={actCls('muted')} onClick={async () => {
                    if (!confirm('Decline this job? It will be removed from your queue.')) return;
                    await mechanicFetch('/api/mechanic/update-job-status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingId: job.id, status: 'declined' }) });
                    setIncomingJobs(incomingJobs.filter(j => j.id !== job.id));
                  }}>Decline</button>
                </>
              )}
            </div>
          </Card>
          ))}
        </div>
      </div>
    );
  };

  const generateStockReport = async () => {
    if (!user) return;
    setStockReportBusy(true); setStockReportError(null);
    try {
      const r = await mechanicFetch(`/api/mechanic/inventory-report?mechanicId=${user.id}&from=${stockReportFrom}&to=${stockReportTo}`);
      const d = await r.json();
      if (!r.ok) { setStockReportError(d.error || 'Could not generate report.'); return; }
      const doc = new jsPDF({ unit: 'mm', format: 'a4' });
      const FONT = 'helvetica';
      let y = 20;
      doc.setFont(FONT, 'bold'); doc.setFontSize(16); doc.setTextColor(21, 4, 2);
      doc.text('Stock Report', 15, y); y += 8;
      doc.setFont(FONT, 'normal'); doc.setFontSize(10); doc.setTextColor(80, 80, 80);
      doc.text(`${profileData.name || 'Workshop'} — ${new Date(stockReportFrom).toLocaleDateString('en-NZ')} to ${new Date(stockReportTo).toLocaleDateString('en-NZ')}`, 15, y); y += 12;

      const summary = d.summary || [];
      if (summary.length === 0) {
        doc.setFont(FONT, 'normal'); doc.setFontSize(10); doc.setTextColor(120, 120, 120);
        doc.text('No stock movements in this period.', 15, y);
      } else {
        doc.setFont(FONT, 'bold'); doc.setFontSize(9); doc.setTextColor(21, 4, 2);
        doc.text('Part', 15, y); doc.text('In', 110, y); doc.text('Out', 135, y); doc.text('Net Change', 160, y); y += 6;
        doc.setDrawColor(200, 200, 200); doc.line(15, y - 4, 195, y - 4);
        doc.setFont(FONT, 'normal');
        summary.forEach((s: any) => {
          if (y > 280) { doc.addPage(); y = 20; }
          const label = s.spec ? `${s.name} — ${s.spec}` : s.name;
          doc.text(String(label), 15, y, { maxWidth: 90 });
          doc.text(`${s.qtyIn} ${s.unit}`, 110, y);
          doc.text(`${s.qtyOut} ${s.unit}`, 135, y);
          doc.text(`${s.net >= 0 ? '+' : ''}${s.net} ${s.unit}`, 160, y);
          y += 6;
        });
      }
      doc.save(`Torqued-Stock-Report-${stockReportFrom}-to-${stockReportTo}.pdf`);
    } catch (e: any) {
      setStockReportError(e?.message || 'Could not generate report.');
    } finally {
      setStockReportBusy(false);
    }
  };

  const renderProfile = () => (
    <div className="max-w-4xl space-y-8 pb-12">
      <div className="space-y-2">
        <p className="text-muted">Complete your profile to start receiving bookings.</p>
      </div>

      <div className="space-y-6">
        <Card className="p-0 overflow-hidden border-border bg-card shadow-sm">
          <div className="h-48 bg-gradient-to-br from-torqued-red/10 to-background relative">
            <div className="absolute -bottom-12 left-8 w-24 h-24 bg-background p-1 rounded-2xl shadow-2xl border border-border group">
              <div className="w-full h-full bg-card rounded-xl flex items-center justify-center overflow-hidden">
                {profileData.profilePhotoUrl ? (
                  <img src={profileData.profilePhotoUrl} alt="Workshop profile" className="w-full h-full object-cover" />
                ) : (
                  <span className="text-2xl font-black italic text-torqued-red/40">
                    {(profileData.name || user?.email || 'W').split(' ').map((w: string) => w[0]).slice(0, 2).join('').toUpperCase()}
                  </span>
                )}
              </div>
              <label className="absolute inset-1 rounded-xl bg-black/0 group-hover:bg-black/50 transition-all flex items-center justify-center cursor-pointer">
                {profilePhotoUploading ? (
                  <span className="text-[9px] font-bold text-white uppercase">Uploading…</span>
                ) : (
                  <Camera size={18} className="text-white opacity-0 group-hover:opacity-100 transition-opacity" />
                )}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  disabled={profilePhotoUploading}
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file || !user?.id) return;
                    setProfilePhotoUploading(true);
                    try {
                      const imageBase64 = await asLogo(file);
                      const r = await mechanicFetch('/api/mechanic/profile-photo', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ mechanicId: user.id, imageBase64 }),
                      });
                      const d = await r.json();
                      if (r.ok && d.url) setProfileData(p => ({ ...p, profilePhotoUrl: d.url }));
                      else alert(d.error || 'Could not upload photo.');
                    } catch { alert('Could not upload photo.'); }
                    finally { setProfilePhotoUploading(false); }
                  }}
                />
              </label>
            </div>
          </div>
          <div className="pt-16 pb-6 px-8 flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
            <div className="space-y-2">
              <h3 className="text-2xl font-bold text-foreground">{profileData.name || user?.email || 'My Workshop'}</h3>
              {profileData.address && (
                <p className="text-sm text-muted font-medium">{profileData.address}</p>
              )}
              <p className="text-[10px] text-muted">Click the square to add your logo (512×512px suggested). It shows on your booking link, quotes and invoices.</p>
            </div>
            <div className="flex gap-2 w-full sm:w-auto">
              <div className="text-left sm:text-right mr-4">
                <p className="text-[10px] font-bold uppercase text-muted">Status</p>
                <div className="flex items-center gap-1.5 text-emerald-500 font-bold text-xs uppercase tracking-tight">
                  <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_8px_rgba(16,185,129,0.5)]" /> Live & Accepting Jobs
                </div>
              </div>
            </div>
          </div>
        </Card>

        <Card className="p-6 flex items-center justify-between gap-4 flex-wrap bg-card border-border">
          <div className="space-y-1">
            <h3 className="text-xl text-foreground">Import data</h3>
            <p className="text-sm text-muted">Bring your customers, cars and job history over from MechanicDesk.</p>
          </div>
          <Button size="sm" className="bg-torqued-red text-white" onClick={() => setActiveTab('import')}>Import data</Button>
        </Card>

        <Card className="p-6 space-y-4 bg-card border-border">
          <div className="flex items-center gap-2 border-b border-border pb-4">
            <Link2 size={20} className="text-torqued-red" />
            <h3 className="text-xl text-foreground">Public Booking Link</h3>
          </div>
          <p className="text-sm text-muted leading-relaxed">
            Share this link on social media, your website, or directly with a customer. It opens straight to your profile with a <span className="text-foreground font-semibold">Book with {profileData.name || 'Your Workshop'}</span> button — they go through the normal booking flow, but pricing and the job always come to you. No workshop-browsing, no other mechanics shown.
          </p>
          {user?.id ? (
            <div className="flex flex-col sm:flex-row gap-2">
              <div className="flex-1 min-w-0 bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground font-mono truncate">
                {`https://torqued.site/customer?book=${user.id}`}
              </div>
              <div className="flex gap-2 shrink-0">
                <Button
                  size="sm"
                  className="bg-torqued-red text-white h-auto px-5"
                  onClick={() => {
                    navigator.clipboard.writeText(`https://torqued.site/customer?book=${user.id}`);
                    setBookingLinkCopied(true);
                    setTimeout(() => setBookingLinkCopied(false), 2000);
                  }}
                >
                  <Copy size={14} className="mr-1.5" /> {bookingLinkCopied ? 'Copied!' : 'Copy Link'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="border-border text-foreground hover:bg-background h-auto px-5"
                  onClick={() => window.open(`https://torqued.site/customer?book=${user.id}`, '_blank')}
                >
                  Preview
                </Button>
              </div>
            </div>
          ) : (
            <p className="text-xs text-muted italic">Save your profile to activate your booking link.</p>
          )}
        </Card>

        <Card className="p-6 space-y-4 bg-card border-border">
          <div className="flex items-center gap-2 border-b border-border pb-4">
            <Award size={20} className="text-torqued-red" />
            <h3 className="text-xl text-foreground">Workshop Details</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Trading / Workshop Name" value={profileData.name} placeholder="e.g. North Mechanical" onChange={(e) => setProfileData({ ...profileData, name: e.target.value })} />
            <Input label="Contact Phone" value={profileData.phone} placeholder="e.g. 021 234 5678" onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase text-muted">Workshop description <span className="normal-case font-medium">· shown on your booking link</span></label>
            <textarea
              value={profileData.bio}
              placeholder="Tell customers a bit about your workshop — experience, specialities, what makes you different…"
              rows={4}
              onChange={(e) => {
                const words = e.target.value.split(/\s+/).filter(Boolean);
                if (words.length <= 200) setProfileData({ ...profileData, bio: e.target.value });
              }}
              className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted outline-none focus:border-torqued-red transition-colors resize-none"
            />
            <p className="text-[10px] text-muted">{profileData.bio.split(/\s+/).filter(Boolean).length} / 200 words</p>
          </div>
          {/* Pre-Purchase Inspection opt-in */}
          <div className="border-t border-border pt-4 flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm font-bold text-foreground">Offer Pre-Purchase Inspections</p>
              <p className="text-xs text-muted mt-0.5">Customers can book a $199 flat-fee PPI with your workshop. Excludes high-voltage (hybrid/EV) battery testing. You can also start one any time under Vehicle Health.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={profileData.offersPpi}
              onClick={() => setProfileData({ ...profileData, offersPpi: !profileData.offersPpi })}
              className={cn('shrink-0 w-12 h-7 rounded-full transition-all relative', profileData.offersPpi ? 'bg-torqued-red' : 'bg-border')}
            >
              <span className={cn('absolute top-1 w-5 h-5 bg-white rounded-full transition-all', profileData.offersPpi ? 'left-6' : 'left-1')} />
            </button>
          </div>
        </Card>

        <PayoutAccount variant="profile" />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <Card className="p-6 space-y-6">
             <div className="flex items-center gap-2 border-b border-black/5 pb-4 mb-4">
              <CreditCard size={20} className="text-torqued-red" />
              <h3 className="text-xl">Rates & Revenue</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input label="Labour Rate ($/hr)" value={profileData.labourRate.toString()} onChange={(e) => setProfileData({...profileData, labourRate: parseInt(e.target.value) || 0})} />
              <Input label="Standard Shop Fee ($)" value={profileData.shopFee.toString()} onChange={(e) => setProfileData({...profileData, shopFee: parseInt(e.target.value) || 0})} />
            </div>
            <div className="p-4 bg-background border border-border rounded-2xl space-y-2">
              <h4 className="text-sm font-bold text-foreground">Billing card</h4>
              <p className="text-xs text-muted">Manage your payment method securely via Stripe.</p>
              <div className="pt-1">
                <Button variant="outline" size="sm" className="text-foreground border-border h-8 text-[10px]" onClick={async () => {
                  try {
                    const r = await mechanicFetch('/api/mechanic/billing-portal', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mechanicId: user!.id }) });
                    const d = await r.json();
                    if (d.url) window.location.href = d.url; else alert(d.error || 'No active subscription to manage.');
                  } catch { alert('Could not open billing.'); }
                }}>Update billing card →</Button>
              </div>
            </div>
          </Card>

          {passkeysSupported() && (
            <Card className="p-6 space-y-4 bg-card border-border">
              <div className="flex items-center gap-2 border-b border-border pb-4">
                <CreditCard size={20} className="text-torqued-red" />
                <h3 className="text-xl text-foreground">Security · Passkeys</h3>
              </div>
              <p className="text-sm text-muted">Sign in with Face ID, Touch ID, Windows Hello or your phone instead of your password. Passkeys saved to iCloud Keychain, Google Password Manager or 1Password sync to your other devices; on a computer without one, choose “Use a phone or tablet” and scan the QR code. Your password still works.</p>
              {mechPasskeys === null ? (
                <button type="button" className="text-sm font-semibold text-muted underline underline-offset-2" onClick={() => listPasskeys('mechanic').then(setMechPasskeys).catch(e => alert(e.message))}>Show my passkeys</button>
              ) : mechPasskeys.length === 0 ? <p className="text-sm text-muted">No passkeys yet.</p> : (
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {mechPasskeys.map(pk => (
                    <li key={pk.id} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
                      <span className="min-w-0 truncate">{describePasskey(pk)}</span>
                      <button type="button" className="text-xs font-semibold text-muted hover:text-torqued-red shrink-0" onClick={async () => {
                        if (!confirm('Remove this passkey? You can still sign in with your password.')) return;
                        try { await deletePasskey('mechanic', pk.id); setMechPasskeys(prev => (prev || []).filter(x => x.id !== pk.id)); } catch (e: any) { alert(e?.message || 'Could not remove it.'); }
                      }}>Remove</button>
                    </li>
                  ))}
                </ul>
              )}
              <Button variant="outline" className="text-foreground border-border" disabled={mechPasskeyBusy} onClick={() => addMechanicPasskey(user!.email!)}>{mechPasskeyBusy ? 'Adding…' : mechPasskeys?.length ? 'Add a passkey on this device' : 'Add a passkey'}</Button>
            </Card>
          )}

          <Card className="p-6 space-y-4 md:col-span-2 bg-card border-border">
            <div className="flex items-center gap-2 border-b border-border pb-4">
              <Map size={20} className="text-torqued-red" />
              <h3 className="text-xl text-foreground">Workshop Location</h3>
            </div>
            <p className="text-xs text-muted">Your address is used to match you with nearby customers. Geocoded automatically on save — updates your pin on the customer map.</p>
            <div className="flex items-start gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={profileData.address}
                  onChange={e => {
                    const val = e.target.value;
                    setProfileData({ ...profileData, address: val });
                    if (profileAddrTimer.current) clearTimeout(profileAddrTimer.current);
                    if (val.length < 3) { setProfileAddrSuggestions([]); return; }
                    profileAddrTimer.current = setTimeout(async () => {
                      try {
                        const res = await fetch(
                          `https://nominatim.openstreetmap.org/search?format=json&countrycodes=nz&limit=5&q=${encodeURIComponent(val)}`,
                          { headers: { 'User-Agent': 'TorquedNZ/1.0 (torquedapp.nz@gmail.com)' } }
                        );
                        setProfileAddrSuggestions(await res.json() || []);
                      } catch { setProfileAddrSuggestions([]); }
                    }, 380);
                  }}
                  placeholder="Start typing your workshop address…"
                  className="w-full bg-background border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted outline-none focus:border-torqued-red transition-colors"
                />
                {profileAddrSuggestions.length > 0 && (
                  <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-card border border-border rounded-xl overflow-hidden shadow-2xl">
                    {profileAddrSuggestions.map((s, i) => (
                      <button key={i} type="button"
                        className="w-full text-left px-4 py-2.5 text-sm text-foreground hover:bg-torqued-red/10 border-b border-border last:border-0"
                        onClick={() => { setProfileData(p => ({ ...p, address: s.display_name })); setProfileAddrSuggestions([]); }}>
                        {s.display_name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <button
                type="button"
                disabled={addressUpdateStatus === 'updating' || !profileData.address}
                className="shrink-0 mt-1 px-4 py-3 rounded-xl bg-torqued-red text-white text-xs font-bold disabled:opacity-40 hover:bg-torqued-red/90 transition-colors"
                onClick={async () => {
                  if (!user || !profileData.address) return;
                  setAddressUpdateStatus('updating');
                  setProfileAddrSuggestions([]);
                  try {
                    const r = await mechanicFetch('/api/mechanic/update-address', {
                      method: 'POST', headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ mechanicId: user.id, address: profileData.address }),
                    });
                    if (r.ok) { setAddressUpdateStatus('updated'); setTimeout(() => setAddressUpdateStatus('idle'), 3000); }
                    else { setAddressUpdateStatus('error'); }
                  } catch { setAddressUpdateStatus('error'); }
                }}
              >
                {addressUpdateStatus === 'updating' ? 'Saving…' : 'Save'}
              </button>
            </div>
            <button
              type="button"
              disabled={mechLocating}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-torqued-red hover:opacity-70 disabled:opacity-40 transition-opacity"
              onClick={() => {
                if (!navigator.geolocation) { alert('Geolocation is not supported on this device.'); return; }
                setMechLocating(true);
                navigator.geolocation.getCurrentPosition(async (pos) => {
                  try {
                    const { latitude, longitude } = pos.coords;
                    const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${latitude}&lon=${longitude}`, { headers: { 'User-Agent': 'TorquedNZ/1.0 (torquedapp.nz@gmail.com)' } });
                    const d = await r.json();
                    if (d.display_name) setProfileData(p => ({ ...p, address: d.display_name }));
                  } catch { alert('Could not resolve your location.'); }
                  finally { setMechLocating(false); }
                }, () => { setMechLocating(false); alert('Location permission denied.'); }, { enableHighAccuracy: true, timeout: 10000 });
              }}
            >
              <Map size={14} /> {mechLocating ? 'Locating…' : 'Use my current GPS location'}
            </button>
            {addressUpdateStatus === 'updated' && <p className="text-xs text-emerald-500 font-bold">Location updated — pin moved on customer map ✓</p>}
            {addressUpdateStatus === 'error' && <p className="text-xs text-torqued-red font-bold">Geocode failed — check the address and try again.</p>}
          </Card>
        </div>

        <Card className="p-6 space-y-4 bg-card border-border">
          <div className="flex items-center gap-2 border-b border-border pb-4">
            <Package size={20} className="text-torqued-red" />
            <h3 className="text-xl text-foreground">Stock Report</h3>
          </div>
          <p className="text-xs text-muted">Track parts entered and used over a date range — for stocktakes, supplier reconciliation, or tax time.</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">From</label>
              <input type="date" value={stockReportFrom} onChange={e => setStockReportFrom(e.target.value)} className="w-full bg-background border border-border rounded-xl px-3 h-11 text-sm text-foreground focus:outline-none focus:border-torqued-red" />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">To</label>
              <input type="date" value={stockReportTo} onChange={e => setStockReportTo(e.target.value)} className="w-full bg-background border border-border rounded-xl px-3 h-11 text-sm text-foreground focus:outline-none focus:border-torqued-red" />
            </div>
          </div>
          {stockReportError && <p className="text-xs text-torqued-red font-bold">{stockReportError}</p>}
          <Button disabled={stockReportBusy} className="bg-torqued-red text-white" onClick={generateStockReport}>
            {stockReportBusy ? 'Generating…' : 'Generate Report'}
          </Button>
        </Card>

        {/* Capacity & Cancellation Policy (moved here from Calendar) */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-black/5 pb-4">
            <CalendarIcon size={20} className="text-torqued-red" />
            <h3 className="text-xl text-foreground">Capacity & Cancellation Policy</h3>
            <span className="text-[10px] text-muted ml-auto">Sets realistic drop-off / ready times for customers</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">Parts lead (days)</label><Input type="number" value={String(cap.parts_lead_days)} onChange={e => setCap({ ...cap, parts_lead_days: parseInt(e.target.value) || 0 })} className="bg-background text-foreground" /></div>
          </div>
          <div className="pt-3 mt-1 border-t border-border">
            <p className="text-[11px] font-black uppercase tracking-widest text-torqued-red mb-2">Cancellation Policy</p>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">Free-cancel notice (hrs)</label><Input type="number" value={String(cap.cancellation_notice_hours)} onChange={e => setCap({ ...cap, cancellation_notice_hours: parseInt(e.target.value) || 0 })} className="bg-background text-foreground" /></div>
              <div><label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">Late-cancel refund (%)</label><Input type="number" value={String(cap.cancellation_partial_refund_pct)} onChange={e => setCap({ ...cap, cancellation_partial_refund_pct: Math.max(0, Math.min(100, parseInt(e.target.value) || 0)) })} className="bg-background text-foreground" /></div>
            </div>
            <p className="text-xs text-muted mt-2">Cancel with at least this many hours of <strong>open</strong> notice (weekends &amp; public holidays don't count) → full refund. Less notice → the customer is refunded this percentage.</p>
          </div>
          <p className="text-xs text-muted">Quick jobs (oil, WOF) → next business day. Jobs needing parts (cambelt, rotors) → drop-off after your parts lead time. Daily capacity is driven by your <strong>Staff Roster</strong> in the Calendar.</p>
          <div className="flex items-center gap-3">
            <Button className="bg-torqued-red text-white" disabled={capSaving} onClick={async () => {
              if (!user) return;
              setCapSaving(true); setCapSaveStatus('idle'); setCapSaveError(null);
              try {
                const r = await mechanicFetch('/api/mechanic/save-onboarding', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mechanicId: user.id, fields: cap }) });
                const d = await r.json();
                if (!r.ok) { setCapSaveStatus('error'); setCapSaveError(d.error || 'Could not save. Please try again.'); return; }
                setCapSaveStatus('saved');
                setTimeout(() => setCapSaveStatus('idle'), 3000);
              } catch { setCapSaveStatus('error'); setCapSaveError('Connection error. Please try again.'); }
              finally { setCapSaving(false); }
            }}>{capSaving ? 'Saving…' : 'Save Capacity'}</Button>
            {capSaveStatus === 'saved' && <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">✓ Saved</span>}
            {capSaveStatus === 'error' && <span className="text-xs text-torqued-red font-bold">{capSaveError}</span>}
          </div>
        </Card>

        <div className="space-y-2">
          <Button fullWidth size="lg" className="h-16 text-lg bg-torqued-red text-white" onClick={handleSaveProfile}>Save Profile Updates</Button>
          {profileSaveStatus === 'saved' && <p className="text-xs text-emerald-600 font-bold text-center">✓ Profile saved</p>}
          {profileSaveStatus === 'error' && <p className="text-xs text-torqued-red font-bold text-center">{profileSaveError}</p>}
        </div>
      </div>
    </div>
  );

  const renderCalendar = () => {
    // ONE diary for every channel: online (Torqued marketplace) bookings, phone
    // bookings and walk-ins. Online requests show once booked/paid; phone and
    // walk-in jobs show as soon as they have a date (they usually pay in store).
    const confirmedJobs = allJobRows.filter(isDiaryJob);
    const jobsOnDate = (iso: string) => confirmedJobs.filter((j: any) => localISO(new Date(j.date)) === iso);
    const jobLabel = (j: any) => j.vehicle_label || j.vehicle_rego || j.customer_name || 'Job';
    const jobServiceLabel = (j: any) => (j.service_ids || []).map((id: string) => SERVICES.find((s: any) => s.id === id)?.name || id).join(', ') || jobSummaryTitle(j);
    const openJobFromCalendar = (j: any) => {
      setActiveTab('jobs');
      if (!j.is_cold_quote && j.status === 'booked' && j.payment_status !== 'confirmed') { setJobsSubtab('accept'); return; }
      setJobsSubtab(j.status === 'completed' ? 'history' : (localISO(new Date(j.date)) === localISO(new Date()) ? 'today' : 'upcoming'));
    };
    const newDiaryBooking = (iso?: string) => {
      setColdForm({ customerName: '', email: '', phone: '', rego: '', make: '', model: '', description: '', date: iso ? `${iso}T09:00` : '' });
      setShowColdQuote(true);
    };
    const blockClass = (j: any) => cn(CHANNEL_META[channelOf(j)].block, j.status === 'completed' && 'opacity-60');
    return (
    <div className="space-y-6">
      {/* Staff Roster */}
      {(() => {
        const weekDates = [...Array(7)].map((_, i) => {
          const d = new Date(rosterWeekStart + 'T00:00:00'); d.setDate(d.getDate() + i);
          return localISO(d);
        });
        const dayLabel = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-NZ', { weekday: 'short', day: 'numeric', month: 'short' });
        const shiftsFor = (staffId: string, date: string) => rosterShifts.filter(s => s.staff_id === staffId && s.shift_date === date);
        const onCountFor = (date: string) => new Set(rosterShifts.filter(s => s.shift_date === date).map(s => s.staff_id)).size;
        const shiftWeek = (s: RosterShift) => weekDates.includes(s.shift_date);

        const printRoster = () => {
          const rows = rosterStaff.map(st => {
            const cells = weekDates.map(d => {
              const sh = shiftsFor(st.id, d);
              return `<td style="border:1px solid #ccc;padding:6px;font-size:11px;vertical-align:top">${sh.map(x => `${x.start_time.slice(0,5)}–${x.end_time.slice(0,5)}${x.break_start ? `<br><span style="color:#999">break ${x.break_start.slice(0,5)}–${(x.break_end||'').slice(0,5)}</span>` : ''}`).join('<br>') || '—'}</td>`;
            }).join('');
            return `<tr><td style="border:1px solid #ccc;padding:6px;font-weight:bold;font-size:11px">${st.name}${st.role ? `<br><span style="color:#999;font-weight:normal">${st.role}</span>` : ''}</td>${cells}</tr>`;
          }).join('');
          const head = weekDates.map(d => `<th style="border:1px solid #ccc;padding:6px;font-size:11px;background:#f5f5f5">${dayLabel(d)}<br><span style="color:#777;font-weight:normal">${onCountFor(d)} on</span></th>`).join('');
          const w = window.open('', '_blank');
          if (!w) return;
          w.document.write(`<html><head><title>Roster — week of ${dayLabel(weekDates[0])}</title></head><body style="font-family:Arial,sans-serif"><h2>${profileData.name || 'Workshop'} — Staff Roster</h2><p>Week of ${dayLabel(weekDates[0])}</p><table style="border-collapse:collapse;width:100%"><thead><tr><th style="border:1px solid #ccc;padding:6px;font-size:11px;background:#f5f5f5">Staff</th>${head}</tr></thead><tbody>${rows}</tbody></table></body></html>`);
          w.document.close(); w.print();
        };

        return (
          <Card className="p-6 space-y-4">
            <div className="flex items-center gap-2 border-b border-black/5 pb-4">
              <CalendarIcon size={20} className="text-torqued-red" />
              <h3 className="text-xl">Staff Roster</h3>
              <span className="text-[10px] text-muted ml-auto">Schedule who's working each day — drives daily capacity</span>
            </div>

            {/* Team members */}
            <div className="space-y-2">
              <p className="text-[11px] font-black uppercase tracking-widest text-muted">Team Members</p>
              <div className="flex flex-wrap gap-2">
                {rosterStaff.map(st => (
                  <span key={st.id} className="inline-flex items-center gap-1.5 bg-background border border-border rounded-full pl-3 pr-1.5 py-1 text-xs font-bold">
                    {st.name}{st.role ? <span className="text-muted font-normal">· {st.role}</span> : null}
                    <button onClick={async () => {
                      if (!confirm(`Remove ${st.name} and their shifts?`)) return;
                      await mechanicFetch(`/api/mechanic/staff/${st.id}`, { method: 'DELETE' });
                      setRosterStaff(prev => prev.filter(s => s.id !== st.id));
                      setRosterShifts(prev => prev.filter(s => s.staff_id !== st.id));
                    }} className="text-muted hover:text-torqued-red"><X size={12} /></button>
                  </span>
                ))}
                {rosterStaff.length === 0 && <span className="text-xs text-muted">No team members yet — add your technicians below.</span>}
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Input value={newStaffName} onChange={e => setNewStaffName(e.target.value)} placeholder="Name (e.g. Jordan)" className="bg-background text-foreground flex-1 min-w-[140px]" />
                <Input value={newStaffRole} onChange={e => setNewStaffRole(e.target.value)} placeholder="Role (optional)" className="bg-background text-foreground flex-1 min-w-[140px]" />
                <Button className="bg-torqued-red text-white" disabled={!user || !newStaffName.trim()} onClick={async () => {
                  if (!user || !newStaffName.trim()) return;
                  const r = await mechanicFetch('/api/mechanic/staff', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mechanicId: user.id, name: newStaffName, role: newStaffRole }) });
                  const d = await r.json();
                  if (d.staff) { setRosterStaff(prev => [...prev, d.staff]); setNewStaffName(''); setNewStaffRole(''); }
                  else alert(d.error || 'Could not add team member. Have you run roster-schema.sql in Supabase?');
                }}>Add</Button>
              </div>
            </div>

            {/* Week navigation */}
            <div className="flex items-center justify-between pt-2 border-t border-border">
              <div className="flex items-center gap-2">
                <button onClick={() => setRosterWeekStart(prev => { const d = new Date(prev + 'T00:00:00'); d.setDate(d.getDate() - 7); return localISO(d); })} className="p-2 hover:bg-background rounded-full"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg></button>
                <span className="text-sm font-bold">Week of {dayLabel(weekDates[0])}</span>
                <button onClick={() => setRosterWeekStart(prev => { const d = new Date(prev + 'T00:00:00'); d.setDate(d.getDate() + 7); return localISO(d); })} className="p-2 hover:bg-background rounded-full"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg></button>
              </div>
              <Button variant="outline" size="sm" className="border-border text-foreground" disabled={rosterStaff.length === 0} onClick={printRoster}>🖨 Print Roster</Button>
            </div>

            {/* Roster grid */}
            {rosterStaff.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse min-w-[640px]">
                  <thead>
                    <tr>
                      <th className="border border-border p-2 text-[10px] font-black uppercase tracking-widest text-muted text-left">Staff</th>
                      {weekDates.map(d => (
                        <th key={d} className="border border-border p-2 text-center">
                          <p className="text-[10px] font-bold text-foreground">{dayLabel(d)}</p>
                          <p className="text-[9px] text-torqued-red font-black">{onCountFor(d)} on</p>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rosterStaff.map(st => (
                      <tr key={st.id}>
                        <td className="border border-border p-2 text-xs font-bold align-top">{st.name}{st.role ? <span className="block text-[10px] text-muted font-normal">{st.role}</span> : null}</td>
                        {weekDates.map(d => {
                          const sh = shiftsFor(st.id, d);
                          return (
                            <td key={d} className="border border-border p-1 align-top cursor-pointer hover:bg-background transition-colors"
                              onClick={() => setShiftModal({ date: d, staffId: st.id, startTime: '08:00', endTime: '17:00', breakStart: '', breakEnd: '' })}>
                              {sh.map(x => (
                                <div key={x.id} className="group/sh bg-emerald-400/15 border-l-2 border-emerald-500 rounded px-1.5 py-1 mb-1 text-[10px]">
                                  <div className="flex items-center justify-between">
                                    <span className="font-bold text-emerald-700 dark:text-emerald-400">{x.start_time.slice(0,5)}–{x.end_time.slice(0,5)}</span>
                                    <button onClick={async (e) => { e.stopPropagation(); await mechanicFetch(`/api/mechanic/roster/shift/${x.id}`, { method: 'DELETE' }); setRosterShifts(prev => prev.filter(s => s.id !== x.id)); }} className="opacity-0 group-hover/sh:opacity-100 text-red-400 hover:text-red-600"><X size={10} /></button>
                                  </div>
                                  {x.break_start && <span className="text-muted">break {x.break_start.slice(0,5)}–{(x.break_end||'').slice(0,5)}</span>}
                                </div>
                              ))}
                              {sh.length === 0 && <span className="text-[10px] text-muted/40 block text-center py-1">+</span>}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        );
      })()}

      <div className="flex justify-between items-center flex-wrap gap-3">
        <div className="space-y-1">
          <h2 className="text-3xl">Workshop Diary</h2>
          <div className="flex items-center gap-3 flex-wrap text-[10px] font-black uppercase tracking-widest text-muted" aria-label="Booking channels">
            {(['online', 'walk_in'] as const).map(c => (
              <span key={c} className="inline-flex items-center gap-1"><span className={cn('w-2.5 h-2.5 rounded-sm', CHANNEL_META[c].dot)} />{CHANNEL_META[c].label}</span>
            ))}
            <span className="normal-case tracking-normal font-bold">· faded = completed</span>
          </div>
        </div>
        <div className="ml-auto">{runsheetPicker(calendarView === 'day' ? calendarDayDate : runsheetDate, v => { setRunsheetDate(v); if (calendarView === 'day') setCalendarDayDate(v); })}</div>
        <Button size="sm" className="bg-torqued-red text-white mr-2" onClick={() => newDiaryBooking(calendarView === 'day' ? calendarDayDate : localISO(new Date()))}>+ New booking</Button>
        <div className="flex bg-card p-1 rounded-xl border border-border">
          {(['day', 'week', 'month'] as const).map(v => (
            <button
              key={v}
              onClick={() => setCalendarView(v)}
              className={cn(
                "px-6 py-2 rounded-lg text-xs font-bold uppercase transition-all",
                calendarView === v ? "bg-torqued-red text-white" : "text-muted hover:bg-background"
              )}
            >
              {v}
            </button>
          ))}
        </div>
      </div>
      
      {calendarView === 'week' ? (
        <Card className="p-0 overflow-hidden border-none shadow-sm">
          <div className="grid grid-cols-8 border-b border-border bg-foreground/5">
            <div className="p-4 border-r border-border" />
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => {
              const d = new Date(rosterWeekStart + 'T00:00:00'); d.setDate(d.getDate() + i);
              const iso = localISO(d);
              const rosteredCount = new Set(rosterShifts.filter(s => s.shift_date === iso).map(s => s.staff_id)).size;
              return (
                <div key={day} className="px-4 py-3 text-center border-r border-border last:border-0">
                  <p className="text-[10px] font-bold uppercase text-muted">{day}</p>
                  <p className="text-lg font-bold text-foreground">{String(d.getDate()).padStart(2, '0')}</p>
                  <p className="text-[9px] font-black text-torqued-red mt-0.5">{rosteredCount} on</p>
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-8 relative h-[600px] overflow-y-auto">
            {/* Time labels column */}
            <div className="border-r border-border bg-foreground/5">
              {[8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18].map(h => (
                <div key={h} className="h-24 px-2 py-1 text-[10px] font-bold text-muted/50 text-right">
                  {h}:00
                </div>
              ))}
            </div>
            {/* Grid for days */}
            {[...Array(7)].map((_, dayIdx) => {
              const colDate = new Date(rosterWeekStart + 'T00:00:00'); colDate.setDate(colDate.getDate() + dayIdx);
              const colIso = localISO(colDate);
              return (
                <div
                  key={dayIdx}
                  className="border-r border-border relative min-h-[1000px] cursor-crosshair"
                  onClick={(e) => {
                    if ((e.target as HTMLElement).closest('[data-appt]') || (e.target as HTMLElement).closest('[data-avail]')) return;
                    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                    const scrollContainer = (e.currentTarget as HTMLElement).closest('.overflow-y-auto');
                    const scrollTop = scrollContainer?.scrollTop || 0;
                    const clickedY = Math.max(0, e.clientY - rect.top + scrollTop);
                    const rawHour = Math.floor(clickedY / 96) + 8;
                    const rawMinFrac = (clickedY % 96) / 96;
                    const rawMin = Math.round(rawMinFrac * 4) * 15;
                    const startH = Math.max(6, Math.min(rawHour, 20));
                    const startM = rawMin >= 60 ? 45 : rawMin;
                    const endH = Math.min(startH + 1, 21);
                    const pad = (n: number) => String(n).padStart(2, '0');
                    setAddAvailModal({ dayIdx, startTime: `${pad(startH)}:${pad(startM)}`, endTime: `${pad(endH)}:${pad(startM)}` });
                  }}
                >
                  {/* Availability blocks */}
                  {mechAvailability.filter(s => s.day_of_week === dayIdx).map(slot => {
                    const [sh, sm] = (slot.start_time as string).split(':').map(Number);
                    const [eh, em] = (slot.end_time as string).split(':').map(Number);
                    const top = (sh - 8) * 96 + (sm / 60) * 96;
                    const height = Math.max(16, (eh - sh) * 96 + ((em - sm) / 60) * 96);
                    return (
                      <div
                        key={slot.id}
                        data-avail="1"
                        className="absolute left-0 right-0 bg-emerald-400/20 border-l-2 border-emerald-500 z-10 group/avail pointer-events-auto"
                        style={{ top: `${top}px`, height: `${height}px` }}
                      >
                        <div className="flex items-start justify-between px-1 pt-0.5">
                          <span className="text-[8px] font-bold text-emerald-600">{(slot.start_time as string).slice(0,5)}–{(slot.end_time as string).slice(0,5)}</span>
                          <button
                            onClick={async (e) => {
                              e.stopPropagation();
                              await mechanicFetch(`/api/mechanic/availability/${slot.id}`, { method: 'DELETE' });
                              setMechAvailability(prev => prev.filter(s => s.id !== slot.id));
                            }}
                            className="opacity-0 group-hover/avail:opacity-100 text-red-400 hover:text-red-600 transition-opacity leading-none"
                          ><X size={8} /></button>
                        </div>
                      </div>
                    );
                  })}

                  {/* Grid lines */}
                  {[...Array(11)].map((_, i) => (
                    <div key={i} className="absolute w-full h-px bg-border" style={{ top: `${i * 96}px` }} />
                  ))}

                  {/* Confirmed jobs scheduled for this day */}
                  {jobsOnDate(colIso).map((job: any) => {
                    const d = new Date(job.date);
                    const startHour = d.getHours();
                    const startMin = d.getMinutes();
                    const top = (startHour - 8) * 96 + (startMin / 60) * 96;
                    const height = 96; // default 1hr block — no duration data on bookings yet

                    return (
                      <motion.div
                        data-appt="1"
                        key={job.id}
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className={cn(
                          "absolute left-1 right-1 rounded-lg p-2 text-white shadow-sm cursor-pointer hover:brightness-110 transition-all z-20",
                          blockClass(job)
                        )}
                        title={`${CHANNEL_META[channelOf(job)].label} · ${job.status}`}
                        style={{ top: `${top}px`, height: `${height}px` }}
                        onClick={() => openJobFromCalendar(job)}
                      >
                         <p className="text-[8px] font-bold uppercase opacity-80">{d.toLocaleTimeString('en-NZ', { hour: '2-digit', minute: '2-digit' })} · {CHANNEL_META[channelOf(job)].label}{job.status === 'completed' ? ' ✓' : ''}</p>
                         <h4 className="text-[10px] font-bold leading-tight truncate">{jobLabel(job)}</h4>
                         <p className="text-[8px] truncate">{jobServiceLabel(job)}</p>
                      </motion.div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </Card>
      ) : calendarView === 'month' ? (
        <Card className="p-0 overflow-hidden border-none shadow-sm">
          {/* Month navigation header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-border bg-foreground/5">
            <button onClick={() => setCalendarMonth(m => { const d = new Date(m.year, m.month - 1); return { year: d.getFullYear(), month: d.getMonth() }; })} className="p-2 hover:bg-card rounded-full transition-colors">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
            </button>
            <h3 className="text-base font-black uppercase tracking-tight">
              {new Date(calendarMonth.year, calendarMonth.month).toLocaleDateString('en-NZ', { month: 'long', year: 'numeric' })}
            </h3>
            <button onClick={() => setCalendarMonth(m => { const d = new Date(m.year, m.month + 1); return { year: d.getFullYear(), month: d.getMonth() }; })} className="p-2 hover:bg-card rounded-full transition-colors">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>
          <div className="grid grid-cols-7 border-b border-border">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(day => (
              <div key={day} className="px-2 py-3 text-center text-[10px] font-bold uppercase text-muted border-r border-border last:border-0">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {(() => {
              const firstDay = new Date(calendarMonth.year, calendarMonth.month, 1);
              const lastDay = new Date(calendarMonth.year, calendarMonth.month + 1, 0);
              const startOffset = (firstDay.getDay() + 6) % 7; // Mon=0
              const totalDays = lastDay.getDate();
              const cells = startOffset + totalDays;
              const rows = Math.ceil(cells / 7);
              const today = new Date();
              return [...Array(rows * 7)].map((_, i) => {
                const dayNum = i - startOffset + 1;
                const isValid = dayNum >= 1 && dayNum <= totalDays;
                const cellDate = isValid ? new Date(calendarMonth.year, calendarMonth.month, dayNum) : null;
                const isToday = cellDate && cellDate.toDateString() === today.toDateString();
                const iso = cellDate ? localISO(cellDate) : '';
                const dayJobs = iso ? jobsOnDate(iso) : [];
                return (
                  <div
                    key={i}
                    className={cn("border-r border-b border-border p-2 min-h-[80px] relative", isValid ? 'hover:bg-foreground/[0.03] transition-colors cursor-pointer' : 'bg-foreground/[0.02]')}
                    onClick={() => { if (isValid && iso) { setCalendarDayDate(iso); setCalendarView('day'); } }}
                  >
                    {isValid && (
                      <>
                        <div className="flex items-center justify-between">
                          <span className={cn("text-xs font-bold", isToday ? 'w-6 h-6 rounded-full bg-torqued-red text-white flex items-center justify-center text-[10px]' : 'text-muted')}>{dayNum}</span>
                          {(() => {
                            const n = new Set(rosterShifts.filter(s => s.shift_date === iso).map(s => s.staff_id)).size;
                            return n > 0 ? <span className="text-[8px] font-black text-torqued-red">{n} on</span> : null;
                          })()}
                        </div>
                        {dayJobs.slice(0, 3).map((job: any) => (
                          <div
                            key={job.id}
                            onClick={(e) => { e.stopPropagation(); openJobFromCalendar(job); }}
                            title={`${CHANNEL_META[channelOf(job)].label} · ${job.status}`}
                            className={cn("mt-1 p-1 text-white text-[8px] font-bold rounded uppercase leading-tight truncate", blockClass(job))}>
                            {jobLabel(job).split('(')[0].trim()}
                          </div>
                        ))}
                        {dayJobs.length > 3 && <p className="text-[8px] text-muted font-bold mt-0.5">+{dayJobs.length - 3} more</p>}
                      </>
                    )}
                  </div>
                );
              });
            })()}
          </div>
        </Card>
      ) : (() => {
        const dayJobs = jobsOnDate(calendarDayDate).sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime());
        const shiftDate = (delta: number) => { const d = new Date(calendarDayDate + 'T00:00:00'); d.setDate(d.getDate() + delta); setCalendarDayDate(localISO(d)); };
        const dayRevenue = dayJobs.reduce((s: number, j: any) => s + (parseFloat(j.quoted_price ?? j.total_price) || 0), 0);
        return (
        <Card className="p-6 space-y-6">
          <div className="flex gap-4 items-center justify-between border-b border-border pb-4 flex-wrap">
             <div className="flex items-center gap-4">
                <button onClick={() => shiftDate(-1)} className="p-2 hover:bg-card rounded-full text-foreground"><ChevronLeft size={20} /></button>
                <h3 className="text-xl font-bold uppercase tracking-tight text-foreground">{new Date(calendarDayDate + 'T00:00:00').toLocaleDateString('en-NZ', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h3>
                <button onClick={() => shiftDate(1)} className="p-2 hover:bg-card rounded-full text-foreground"><ChevronRight size={20} /></button>
             </div>
             <div className="flex items-center gap-2">
               <Button variant="outline" size="sm" className="border-border text-foreground" onClick={() => setCalendarDayDate(localISO(new Date()))}>Today</Button>
             </div>
          </div>
          {/* Summary strip */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-background border border-border rounded-xl p-3 text-center">
              <p className="text-2xl font-black text-foreground">{dayJobs.length}</p>
              <p className="text-[10px] font-bold uppercase text-muted">Jobs scheduled</p>
            </div>
            <div className="bg-background border border-border rounded-xl p-3 text-center">
              <p className="text-2xl font-black text-foreground">{dayJobs.filter((j: any) => j.status === 'completed').length}</p>
              <p className="text-[10px] font-bold uppercase text-muted">Completed</p>
            </div>
            <div className="bg-background border border-border rounded-xl p-3 text-center">
              <p className="text-2xl font-black text-foreground">{formatCurrency(dayRevenue)}</p>
              <p className="text-[10px] font-bold uppercase text-muted">Scheduled revenue</p>
            </div>
          </div>
          <div className="space-y-3">
            {dayJobs.length === 0 && (
              <div className="text-center py-8 space-y-3">
                <p className="text-sm text-muted italic">Nothing booked for this day.</p>
                <Button size="sm" variant="outline" className="border-border text-foreground" onClick={() => newDiaryBooking(calendarDayDate)}>+ Add a booking</Button>
              </div>
            )}
            {dayJobs.map((job: any) => (
              <div key={job.id} className="flex gap-6 items-start p-4 hover:bg-foreground/[0.03] rounded-2xl transition-all group cursor-pointer" onClick={() => openJobFromCalendar(job)}>
                <div className="w-16 text-sm font-bold text-muted pt-1">{new Date(job.date).toLocaleTimeString('en-NZ', { hour: '2-digit', minute: '2-digit' })}</div>
                <div className={cn("w-1 h-12 rounded-full shrink-0", blockClass(job))} />
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                      <h4 className="text-lg font-bold text-foreground truncate">{jobLabel(job)}</h4>
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted">{CHANNEL_META[channelOf(job)].label}{job.customer_name && job.customer_name !== job.vehicle_rego ? ` · ${job.customer_name}` : ''}{job.customer_phone ? ` · ${job.customer_phone}` : ''}</p>
                      <p className="text-sm text-muted truncate">{jobServiceLabel(job)}</p>
                      {job.vehicle_rego && <button type="button" className="text-xs font-bold text-torqued-red" onClick={(e) => { e.stopPropagation(); setHistoryRego(job.vehicle_rego); }}>Past history · {job.vehicle_rego}</button>}
                    </div>
                    <span className={cn(
                      "text-[10px] font-bold uppercase px-2 py-0.5 rounded shrink-0",
                      job.status === 'in_progress' ? "bg-torqued-red text-white" : "bg-foreground/5 text-muted"
                    )}>
                      {job.status === 'in_progress' ? 'In Progress' : job.status}
                    </span>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                  onClick={(e) => { e.stopPropagation(); openJobFromCalendar(job); }}
                >
                  View Details
                </Button>
              </div>
            ))}
          </div>
        </Card>
        );
      })()}

      {/* Operating Hours Table */}
      {calendarView === 'week' && (
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-black/5 pb-4">
            <Clock size={18} className="text-torqued-red" />
            <div>
              <h3 className="text-lg font-bold">Regular Operating Hours</h3>
              <p className="text-[10px] text-muted">Click any day column in the calendar above to add a block, or set recurring hours here</p>
            </div>
          </div>
          <div className="space-y-2.5">
            {operatingHours.map((oh, i) => (
              <div key={oh.dayOfWeek} className="flex items-center gap-3">
                <button
                  onClick={() => setOperatingHours(prev => prev.map((o, idx) => idx === i ? { ...o, enabled: !o.enabled } : o))}
                  className={cn('w-9 h-5 rounded-full transition-colors relative flex-shrink-0', oh.enabled ? 'bg-emerald-500' : 'bg-black/10')}
                >
                  <span className={cn('absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform', oh.enabled ? 'translate-x-4' : 'translate-x-0.5')} />
                </button>
                <span className="text-xs font-bold w-8 text-foreground">{oh.label}</span>
                <input
                  type="time"
                  value={oh.startTime}
                  disabled={!oh.enabled}
                  onChange={e => setOperatingHours(prev => prev.map((o, idx) => idx === i ? { ...o, startTime: e.target.value } : o))}
                  className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs text-foreground disabled:opacity-30 focus:outline-none focus:border-torqued-red"
                />
                <span className="text-xs text-muted">to</span>
                <input
                  type="time"
                  value={oh.endTime}
                  disabled={!oh.enabled}
                  onChange={e => setOperatingHours(prev => prev.map((o, idx) => idx === i ? { ...o, endTime: e.target.value } : o))}
                  className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs text-foreground disabled:opacity-30 focus:outline-none focus:border-torqued-red"
                />
                {!oh.enabled && <span className="text-[10px] text-muted italic">Closed</span>}
              </div>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Button
              disabled={ohSaving || !user}
              className="bg-torqued-red text-white"
              onClick={async () => {
                if (!user) return;
                setOhSaving(true); setOhStatus('idle'); setOhError(null);
                try {
                  const r = await mechanicFetch('/api/mechanic/availability/replace', {
                    method: 'POST', headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ mechanicId: user.id, slots: operatingHours.filter(o => o.enabled).map(o => ({ day_of_week: o.dayOfWeek, start_time: o.startTime, end_time: o.endTime })) }),
                  });
                  const d = await r.json();
                  if (!r.ok) { setOhStatus('error'); setOhError(d.error || 'Could not save hours. Please try again.'); return; }
                  if (d.slots) setMechAvailability(d.slots);
                  setOhStatus('saved');
                  setTimeout(() => setOhStatus('idle'), 3000);
                } catch { setOhStatus('error'); setOhError('Connection error. Please try again.'); }
                finally { setOhSaving(false); }
              }}
            >{ohSaving ? 'Saving…' : 'Save Operating Hours'}</Button>
            {ohStatus === 'saved' && <span className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">✓ Saved</span>}
            {ohStatus === 'error' && <span className="text-xs text-torqued-red font-bold">{ohError}</span>}
          </div>
        </Card>
      )}

      {/* Closed Periods / Holidays */}
      {calendarView === 'week' && (
        <Card className="p-6 space-y-4">
          <div className="flex items-center gap-2 border-b border-black/5 pb-4">
            <AlertCircle size={18} className="text-amber-500" />
            <div>
              <h3 className="text-lg font-bold">Closed Periods & Public Holidays</h3>
              <p className="text-[10px] text-muted">Block booking availability for holidays, closures, or leave</p>
            </div>
          </div>
          {closedPeriods.length > 0 && (
            <div className="space-y-2">
              {closedPeriods.map(cp => (
                <div key={cp.id} className="flex items-center gap-3 p-3 bg-amber-500/5 border border-amber-500/20 rounded-xl">
                  <div className="flex-1">
                    <p className="text-xs font-bold text-foreground">{cp.start_date === cp.end_date ? cp.start_date : `${cp.start_date} → ${cp.end_date}`}</p>
                    {cp.reason && <p className="text-[10px] text-muted">{cp.reason}</p>}
                  </div>
                  <button
                    onClick={async () => {
                      await mechanicFetch(`/api/mechanic/closed-periods/${cp.id}`, { method: 'DELETE' });
                      setClosedPeriods(prev => prev.filter(p => p.id !== cp.id));
                    }}
                    className="text-muted hover:text-torqued-red transition-colors"
                  ><X size={14} /></button>
                </div>
              ))}
            </div>
          )}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 items-end">
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">From</label>
              <input type="date" value={newClosedPeriod.startDate} onChange={e => setNewClosedPeriod(p => ({ ...p, startDate: e.target.value }))} className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none focus:border-torqued-red" />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">To (optional)</label>
              <input type="date" value={newClosedPeriod.endDate} onChange={e => setNewClosedPeriod(p => ({ ...p, endDate: e.target.value }))} className="w-full bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none focus:border-torqued-red" />
            </div>
            <div className="sm:col-span-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">Reason (optional)</label>
              <div className="flex gap-2">
                <input
                  placeholder="e.g. Christmas closure, Otago Anniversary…"
                  value={newClosedPeriod.reason}
                  onChange={e => setNewClosedPeriod(p => ({ ...p, reason: e.target.value }))}
                  className="flex-1 bg-background border border-border rounded-xl px-3 py-2 text-xs text-foreground focus:outline-none focus:border-torqued-red"
                />
                <Button
                  disabled={closedSaving || !newClosedPeriod.startDate || !user}
                  className="bg-amber-500 text-white shrink-0 flex items-center gap-1"
                  onClick={async () => {
                    if (!user || !newClosedPeriod.startDate) return;
                    setClosedSaving(true); setClosedError(null); setClosedSuccess(false);
                    try {
                      const r = await mechanicFetch('/api/mechanic/closed-periods', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ mechanicId: user.id, startDate: newClosedPeriod.startDate, endDate: newClosedPeriod.endDate || newClosedPeriod.startDate, reason: newClosedPeriod.reason }),
                      });
                      const d = await r.json();
                      if (!r.ok) { setClosedError(d.error || 'Could not save. Please try again.'); return; }
                      if (d.period) {
                        setClosedPeriods(prev => [...prev, d.period]);
                        setNewClosedPeriod({ startDate: '', endDate: '', reason: '' });
                        setClosedSuccess(true);
                        setTimeout(() => setClosedSuccess(false), 3000);
                      } else {
                        setClosedError('Unexpected response from server.');
                      }
                    } catch { setClosedError('Connection error. Please try again.'); }
                    finally { setClosedSaving(false); }
                  }}
                >{closedSaving ? '…' : <><Plus size={12} className="mr-1 inline" />Block</>}</Button>
              </div>
            </div>
          </div>
          {closedError && <p className="text-xs text-torqued-red font-bold">{closedError}</p>}
          {closedSuccess && <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold">✓ Period blocked — customers won't be able to book these dates.</p>}
          <p className="text-xs text-muted">Customers won't be able to book drop-offs during blocked periods. NZ public holidays are automatically excluded from the cancellation notice window.</p>
        </Card>
      )}

      {/* Roster Shift Modal */}
      {shiftModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setShiftModal(null)}>
          <div className="bg-background border border-border rounded-2xl p-6 shadow-2xl w-full max-w-sm space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-foreground">Roster Shift</h3>
              <button onClick={() => setShiftModal(null)} className="text-muted hover:text-foreground"><X size={16} /></button>
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">Staff Member</label>
              <select value={shiftModal.staffId} onChange={e => setShiftModal(m => m ? { ...m, staffId: e.target.value } : m)} className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-torqued-red">
                {rosterStaff.map(st => <option key={st.id} value={st.id}>{st.name}{st.role ? ` · ${st.role}` : ''}</option>)}
              </select>
            </div>
            <p className="text-xs text-muted">{new Date(shiftModal.date + 'T00:00:00').toLocaleDateString('en-NZ', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">Start</label>
                <input type="time" value={shiftModal.startTime} onChange={e => setShiftModal(m => m ? { ...m, startTime: e.target.value } : m)} className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-torqued-red" />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">End</label>
                <input type="time" value={shiftModal.endTime} onChange={e => setShiftModal(m => m ? { ...m, endTime: e.target.value } : m)} className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-torqued-red" />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">Break from <span className="text-muted/50 normal-case">(opt)</span></label>
                <input type="time" value={shiftModal.breakStart} onChange={e => setShiftModal(m => m ? { ...m, breakStart: e.target.value } : m)} className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-torqued-red" />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">Break to <span className="text-muted/50 normal-case">(opt)</span></label>
                <input type="time" value={shiftModal.breakEnd} onChange={e => setShiftModal(m => m ? { ...m, breakEnd: e.target.value } : m)} className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-torqued-red" />
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" onClick={() => setShiftModal(null)}>Cancel</Button>
              <Button className="bg-emerald-500 text-white" disabled={!user || !shiftModal.staffId} onClick={async () => {
                if (!user || !shiftModal) return;
                const r = await mechanicFetch('/api/mechanic/roster/shift', {
                  method: 'POST', headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ mechanicId: user.id, staffId: shiftModal.staffId, shiftDate: shiftModal.date, startTime: shiftModal.startTime, endTime: shiftModal.endTime, breakStart: shiftModal.breakStart || null, breakEnd: shiftModal.breakEnd || null }),
                });
                const d = await r.json();
                if (d.shift) { setRosterShifts(prev => [...prev, d.shift]); setShiftModal(null); }
                else alert(d.error || 'Could not save shift.');
              }}>Roster On</Button>
            </div>
          </div>
        </div>
      )}

      {/* Add Availability Block Modal (week view click) */}
      {addAvailModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={() => setAddAvailModal(null)}>
          <div className="bg-background border border-border rounded-2xl p-6 shadow-2xl w-full max-w-sm space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-base font-black text-foreground">Add Availability Block</h3>
              <button onClick={() => setAddAvailModal(null)} className="text-muted hover:text-foreground"><X size={16} /></button>
            </div>
            <p className="text-xs text-muted">Adding for <strong className="text-foreground">{['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][addAvailModal.dayIdx]}</strong> — repeats weekly</p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">From</label>
                <input type="time" value={addAvailModal.startTime} onChange={e => setAddAvailModal(m => m ? { ...m, startTime: e.target.value } : m)} className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-torqued-red" />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">To</label>
                <input type="time" value={addAvailModal.endTime} onChange={e => setAddAvailModal(m => m ? { ...m, endTime: e.target.value } : m)} className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-torqued-red" />
              </div>
            </div>
            <div className="flex gap-2 justify-end">
              <Button variant="ghost" onClick={() => setAddAvailModal(null)}>Cancel</Button>
              <Button
                className="bg-emerald-500 text-white"
                disabled={!user}
                onClick={async () => {
                  if (!user || !addAvailModal) return;
                  try {
                    const r = await mechanicFetch('/api/mechanic/availability/slot', {
                      method: 'POST', headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ mechanicId: user.id, dayOfWeek: addAvailModal.dayIdx, startTime: addAvailModal.startTime, endTime: addAvailModal.endTime }),
                    });
                    const d = await r.json();
                    if (d.slot) { setMechAvailability(prev => [...prev, d.slot]); setAddAvailModal(null); }
                    else alert(d.error || 'Could not save block.');
                  } catch { alert('Could not save availability block.'); }
                }}
              >Add Block</Button>
            </div>
          </div>
        </div>
      )}
    </div>
    );
  };

  const renderHealthReport = () => {
    const job = incomingJobs.find(j => j.id === selectedJobId);
    if (!job) return null;

    const isDiagnostic = job.services.includes('Diagnostic Inspection');
    // Real portable history for this vehicle (customer imports + past Torqued jobs)
    const history = jobHistory;

    return (
      <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
        <motion.div 
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          className="bg-background w-full max-w-5xl max-h-[90vh] rounded-3xl overflow-hidden flex flex-col shadow-2xl border border-border"
        >
          {/* Modal Header */}
          <div className="p-6 border-b border-border flex justify-between items-start bg-card text-foreground">
            <div>
              <div className="torqued-badge text-[10px] mb-2 font-mono">VEHICLE HEALTH REPORT</div>
              <h2 className="text-3xl text-foreground font-black">{job.reg}: {job.model}</h2>
              <p className="text-muted text-sm font-mono uppercase tracking-widest mt-1">Status: {job.status} • Sync: Live</p>
            </div>
            <button
              onClick={() => {
                setSelectedJobId(null);
                setDiagnosticStep('review');
                setModalInsights([]);
              }}
              className="p-2 hover:bg-background rounded-full transition-colors text-muted hover:text-foreground border border-transparent hover:border-border"
            >
              <X size={24} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-8 space-y-8 bg-background">
            {/* AI Health Insights + Vehicle Timeline */}
            <VehicleTimelineAnalysis rego={job.reg} onInsightsLoaded={setModalInsights} />

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 text-foreground">
              {/* Left Column: Service History */}
              <div className="space-y-8 lg:col-span-1">
                <div className="flex items-center gap-2">
                  <Clock size={20} className="text-torqued-red" />
                  <h3 className="text-xl mt-0">Service History</h3>
                </div>
                <div className="relative space-y-6">
                  <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-border" />
                  {history.slice().reverse().map((item: any) => (
                    <div key={item.id} className="relative pl-8 group text-foreground">
                      <div className={cn(
                        "absolute left-0 top-1.5 w-6 h-6 rounded-full border-4 border-background shadow-sm flex items-center justify-center z-10",
                        item.isExternal ? "bg-card border-border" : "bg-torqued-red border-background"
                      )}>
                        <div className="w-1.5 h-1.5 bg-white rounded-full" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between items-baseline">
                          <p className="text-[10px] font-bold text-muted uppercase tracking-wider">{item.date}</p>
                          {item.mileage && <span className="text-[10px] font-mono bg-card px-1.5 rounded text-muted">{item.mileage.toLocaleString()} KM</span>}
                        </div>
                        {item.isPpi ? (() => {
                          // work_done = "Pre-purchase inspection — N checks: a pass, b attention, c fail. FAIL: …; Attention: …"
                          const m = String(item.service).match(/^Pre-purchase inspection — ([^.]*)(?:\. ([\s\S]*))?$/);
                          return (
                            <>
                              <h4 className="text-sm font-bold">Pre-purchase inspection</h4>
                              {m?.[1] && <p className="text-[11px] text-muted font-semibold">{m[1]}</p>}
                              {m?.[2] && <p className="text-xs text-foreground/80 leading-snug">{m[2]}</p>}
                              {item.ppiNotes && (
                                <details className="text-xs text-muted">
                                  <summary className="cursor-pointer font-bold text-[10px] uppercase tracking-wider hover:text-foreground">Full inspection notes</summary>
                                  <p className="whitespace-pre-line mt-1 leading-snug">{item.ppiNotes}</p>
                                </details>
                              )}
                            </>
                          );
                        })() : <h4 className="text-sm font-bold">{item.service}</h4>}
                        <p className="text-xs text-muted flex items-center gap-1 mt-0.5">
                          {item.provider}
                          {item.isPpi && <span className="text-[8px] bg-torqued-red/10 text-torqued-red px-1 rounded uppercase border border-torqued-red/30 font-black">Torqued PPI</span>}
                          {item.isExternal && <span className="text-[8px] bg-card px-1 rounded uppercase border border-border">External Record</span>}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Middle/Right: Diagnostic Workflow or Recommendations */}
              <div className="lg:col-span-2 space-y-8">
                {isDiagnostic ? (
                  <div className="space-y-6">
                    <div className="flex items-center gap-3">
                       <div className="w-10 h-10 bg-torqued-red/10 rounded-xl flex items-center justify-center text-torqued-red">
                          <Wrench size={20} />
                       </div>
                       <div>
                          <h3 className="text-xl text-foreground mt-0">Diagnostic Workflow</h3>
                          <p className="text-xs font-bold uppercase text-muted tracking-widest">Torqued AI Assisted quoting</p>
                       </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      {['review', 'inspect', 'quote', 'sent'].map((s, i) => (
                        <div key={s} className="space-y-2">
                          <div className={cn(
                            "h-1.5 rounded-full transition-all",
                            diagnosticStep === s || (i < ['review', 'inspect', 'quote', 'sent'].indexOf(diagnosticStep))
                              ? "bg-torqued-red" 
                              : "bg-border"
                          )} />
                          <span className={cn(
                            "text-[9px] font-bold uppercase transition-all block text-center",
                            diagnosticStep === s ? "text-torqued-red" : "text-muted/30"
                          )}>{s}</span>
                        </div>
                      ))}
                    </div>

                    <Card className="p-6 space-y-6">
                      {diagnosticStep === 'review' && (
                        <div className="space-y-4">
                          <h4 className="font-bold text-foreground">Initial Customer Complaint</h4>
                          <p className="text-sm bg-background p-4 rounded-xl italic leading-relaxed border border-border text-foreground">
                            {String(job.description || '').replace(/^\[MBI claim MBC-\d+\]\s*/, '')}
                          </p>
                          {/\[MBI claim (MBC-\d+)\]/.test(String(job.description || '')) && (
                            <div className="rounded-xl bg-violet-500/10 border border-violet-500/30 p-3 text-xs text-violet-700 dark:text-violet-300 leading-relaxed">
                              <b>Insurance claim {/\[MBI claim (MBC-\d+)\]/.exec(String(job.description))?.[1]}.</b> Every claim starts with this diagnostic inspection. Record what you find, and only then can you write the quote (from priced jobs or by hand).
                            </div>
                          )}
                          <div className="pt-4">
                            <Button fullWidth onClick={() => { setDiagnosticFindings(job.quoteItems?.meta?.inspection?.findings || ''); setDiagnosticStep('inspect'); }}>Begin Inspection →</Button>
                          </div>
                        </div>
                      )}

                      {diagnosticStep === 'inspect' && (
                        <div className="space-y-4">
                          <h4 className="font-bold text-foreground">Inspection Findings</h4>
                          <textarea 
                            className="w-full bg-background border border-border rounded-xl px-4 py-3 outline-none focus:border-torqued-red/30 transition-all min-h-[120px] text-sm text-foreground focus:ring-1 focus:ring-torqued-red"
                            placeholder="What did you find? E.g. Found heavily grooved front brake rotors..."
                            value={diagnosticFindings}
                            onChange={(e) => setDiagnosticFindings(e.target.value)}
                          />
                          <div className="pt-4">
                            <Button fullWidth disabled={!diagnosticFindings.trim() || findingsBusy} onClick={async () => {
                              setFindingsBusy(true);
                              try {
                                const r = await mechanicFetch('/api/mechanic/inspection-report', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ mechanicId: user.id, bookingId: job.id, findings: diagnosticFindings }) });
                                const d = await r.json().catch(() => ({}));
                                if (!r.ok) throw new Error(d.error || 'Could not save the findings');
                                setIncomingJobs(prev => prev.map(j => j.id === job.id ? { ...j, quoteItems: { ...(j.quoteItems || {}), meta: { ...(j.quoteItems?.meta || {}), inspection: d.inspection } } } : j));
                                setAllJobRows(prev => prev.map((row: any) => row.id === job.id ? { ...row, quote_items: { ...(row.quote_items || {}), meta: { ...(row.quote_items?.meta || {}), inspection: d.inspection } } } : row));
                                setDiagnosticStep('quote');
                              } catch (e: any) { window.alert(e?.message || 'Could not save the findings'); }
                              finally { setFindingsBusy(false); }
                            }}>{findingsBusy ? 'Saving…' : 'Save Findings & Quote →'}</Button>
                          </div>
                        </div>
                      )}

                      {diagnosticStep === 'quote' && (
                        <div className="space-y-6">
                          <div className="space-y-2">
                            <h4 className="font-bold text-foreground">Build the repair quote</h4>
                            <p className="text-xs text-muted">Write the quote from scratch — add parts (with stock matching &amp; AI lookup), labour, other costs and notes, then email it. Same builder used for cold quotes.</p>
                          </div>
                          <div className="pt-2 space-y-3">
                            <Button fullWidth className="bg-torqued-red shadow-lg shadow-torqued-red/20" onClick={() => { setSelectedJobId(null); setDiagnosticStep('review'); openQuoteEditor(job); }}>
                              Open quote builder →
                            </Button>
                            <Button variant="ghost" className="w-full text-[10px] uppercase font-black tracking-widest text-muted hover:text-foreground border border-transparent" onClick={() => setDiagnosticStep('inspect')}>Back to Findings</Button>
                          </div>
                        </div>
                      )}

                      {diagnosticStep === 'sent' && (
                        <div className="space-y-6 text-center py-8">
                          <div className="w-20 h-20 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-xl shadow-emerald-500/20">
                            <CheckCircle2 size={40} />
                          </div>
                          <div className="space-y-2">
                            <h4 className="text-2xl font-black tracking-tighter">Quote Sent!</h4>
                            <p className="text-sm text-muted max-w-sm mx-auto">The customer has been notified by email and app notification. They can book the repair in one click.</p>
                          </div>
                          <div className="pt-6">
                            <Button variant="outline" className="border-border px-8" onClick={() => setSelectedJobId(null)}>Back to Dashboard</Button>
                          </div>
                        </div>
                      )}
                    </Card>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-sm text-muted italic">AI health insights are shown above. No diagnostic workflow for this job type.</p>
                  </div>
                )}
              </div>
            </div>

          </div>

          {/* Modal Footer */}
          <div className="p-6 bg-card border-t border-border flex justify-end gap-3">
            <Button variant="outline" onClick={() => {
              setSelectedJobId(null);
              setDiagnosticStep('review');
              setModalInsights([]);
            }} className="border-border text-foreground hover:bg-background">Close Report</Button>
            <Button className="bg-torqued-red text-white" onClick={async () => {
              const { jsPDF } = await import('jspdf');
              const doc = new jsPDF({ unit: 'mm', format: 'a4' });
              const red: [number, number, number] = [220, 38, 38];
              const dark: [number, number, number] = [17, 17, 17];
              const muted: [number, number, number] = [120, 120, 120];
              let y = 18;

              // Header
              doc.setFont('helvetica', 'bold');
              doc.setFontSize(8);
              doc.setTextColor(...red);
              doc.text('VEHICLE HEALTH REPORT — TORQUED NZ', 14, y);
              y += 8;
              doc.setFontSize(20);
              doc.setTextColor(...dark);
              doc.text(`${job.reg}: ${job.model}`, 14, y);
              y += 7;
              doc.setFont('helvetica', 'normal');
              doc.setFontSize(8);
              doc.setTextColor(...muted);
              doc.text(`STATUS: ${(job.status || '').toUpperCase()}  •  PRINTED: ${new Date().toLocaleDateString('en-NZ', { day: '2-digit', month: 'short', year: 'numeric' })}`, 14, y);
              y += 10;

              // Divider
              doc.setDrawColor(...red);
              doc.setLineWidth(0.4);
              doc.line(14, y, 196, y);
              y += 8;

              // AI Health Insights
              if (modalInsights.length > 0) {
                doc.setFont('helvetica', 'bold');
                doc.setFontSize(10);
                doc.setTextColor(...dark);
                doc.text('AI HEALTH INSIGHTS', 14, y);
                y += 6;

                const cols = [14, 107];
                let col = 0;
                let rowY = y;
                let maxRowY = y;

                for (const ins of modalInsights) {
                  const x = cols[col];
                  const boxW = 90;
                  const lines = doc.splitTextToSize(ins.detail, boxW - 6);
                  const boxH = 6 + lines.length * 4.5 + 3;

                  const c: [number, number, number] =
                    ins.severity === 'good' ? [16, 185, 129] :
                    ins.severity === 'due' ? [245, 158, 11] :
                    ins.severity === 'overdue' ? [220, 38, 38] : [100, 100, 100];

                  doc.setDrawColor(...c);
                  doc.setFillColor(255, 255, 255);
                  doc.roundedRect(x, rowY, boxW, boxH, 3, 3, 'FD');

                  doc.setFont('helvetica', 'bold');
                  doc.setFontSize(8);
                  doc.setTextColor(...c);
                  doc.text(ins.title.toUpperCase(), x + 3, rowY + 5);

                  doc.setFont('helvetica', 'normal');
                  doc.setFontSize(7.5);
                  doc.setTextColor(...dark);
                  doc.text(lines, x + 3, rowY + 10);

                  maxRowY = Math.max(maxRowY, rowY + boxH);
                  col++;
                  if (col === 2) { col = 0; rowY = maxRowY + 3; maxRowY = rowY; }
                }
                y = maxRowY + 8;
              }

              // Service History
              if (jobHistory.length > 0) {
                if (y > 220) { doc.addPage(); y = 18; }
                doc.setDrawColor(220, 220, 220);
                doc.setLineWidth(0.2);
                doc.line(14, y, 196, y);
                y += 7;

                doc.setFont('helvetica', 'bold');
                doc.setFontSize(10);
                doc.setTextColor(...dark);
                doc.text('SERVICE HISTORY', 14, y);
                y += 6;

                for (const h of jobHistory) {
                  if (y > 265) { doc.addPage(); y = 18; }
                  doc.setFont('helvetica', 'bold');
                  doc.setFontSize(8);
                  doc.setTextColor(...dark);
                  const dateStr = h.service_date || h.date || '';
                  const kmStr = h.mileage ? ` · ${Number(h.mileage).toLocaleString()} km` : '';
                  doc.text(`${dateStr}${kmStr}`, 14, y);
                  y += 4.5;
                  doc.setFont('helvetica', 'normal');
                  doc.setFontSize(7.5);
                  doc.setTextColor(...muted);
                  const desc = h.work_done || h.service || '';
                  const lines = doc.splitTextToSize(desc, 180);
                  doc.text(lines, 14, y);
                  y += lines.length * 4 + 3;
                }
              }

              // Footer
              const pageCount = (doc as any).internal.getNumberOfPages();
              for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.setFont('helvetica', 'normal');
                doc.setFontSize(7);
                doc.setTextColor(...muted);
                doc.text('Generated by Torqued NZ — torqued.site', 14, 290);
                doc.text(`Page ${i} of ${pageCount}`, 190, 290, { align: 'right' });
              }

              doc.save(`${job.reg}-health-report-${new Date().toISOString().slice(0, 10)}.pdf`);
            }}>Print Summary</Button>
          </div>
        </motion.div>
      </div>
    );
  };

  const renderJobList = (list: any[], emptyMsg = 'No jobs here yet.') => (
    <div className="space-y-4">
      {list.length === 0 && (
        <Card className="p-10 text-center text-muted bg-card border-border">{emptyMsg}</Card>
      )}
      {list.map((j: any) => {
        const jobShape = {
          id: j.id, reg: j.vehicle_rego || '', customerName: j.customer_name,
          email: j.email || j.customer_email || '',
          phone: j.customer_phone || '',
          model: j.customer_name ? `${j.vehicle_rego} — ${j.customer_name}` : j.vehicle_rego || 'Vehicle',
          vehicleLabel: j.vehicle_label || j.vehicle_rego || '',
          mileage: j.vehicle_mileage || null,
          year: j.vehicle_year || null,
          make: j.vehicle_make || '',
          vehicleModel: j.vehicle_model || '',
          services: (j.service_ids || []).map((id: string) => SERVICES.find(s => s.id === id)?.name || id),
          suggestedQuote: parseFloat(j.total_price) || 0,
          quoteItems: j.quote_items || null,
        };
        const flag = paymentFlag(j);
        const ps = paySummary(j);
        return (
          <Card key={j.id} className={cn('p-4 sm:p-5 bg-card space-y-3 overflow-visible', payMenu === j.id && 'relative z-30', flag?.tone === 'red' ? 'border-torqued-red/50' : flag ? 'border-amber-500/50' : 'border-border')}>
            {(() => {
              const custName = j.customer_name && j.customer_name !== j.vehicle_rego ? j.customer_name : null;
              const carDesc = j.vehicle_label || (j.vehicle_make ? `${j.vehicle_year ? j.vehicle_year + ' ' : ''}${j.vehicle_make}${j.vehicle_model ? ' ' + j.vehicle_model : ''}`.trim() : null);
              const email = j.email || j.customer_email || '';
              const jst = JOB_STATUS_META[j.status] || { label: String(j.status || '').replace(/_/g, ' '), cls: 'bg-background text-muted border-border' };
              const paid = j.payment_status === 'confirmed' && !flag;
              const ch = channelOf(j);
              const summary = j.quote_items ? jobSummaryTitle(j) : (jobShape.services.join(', ') || jobSummaryTitle(j));
              return (
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      {j.vehicle_rego && <span className="torqued-badge text-[10px]">{j.vehicle_rego}</span>}
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted"><span className={cn('w-2 h-2 rounded-full', CHANNEL_META[ch].dot)} />{CHANNEL_META[ch].label}</span>
                      <span className={cn(PILL, jst.cls)}>{jst.label}</span>
                      {paid && <span className={cn(PILL, 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30')}>Paid</span>}
                      {j.transaction_id && <span className={cn(PILL, 'bg-amber-500/10 text-amber-600 border-amber-500/30')}>Linked job</span>}
                    </div>
                    <p className="font-bold text-foreground truncate">{custName || j.vehicle_rego || 'Customer'}</p>
                    {(carDesc || j.customer_phone || email) && <p className="text-sm text-muted truncate">{[carDesc, j.customer_phone, email].filter(Boolean).join(' · ')}</p>}
                    {summary && <p className="text-sm text-foreground/80">{summary}</p>}
                    <p className="text-xs text-muted">
                      {j.date ? `Drop-off ${fmtJobWhen(j.date)}` : 'No drop-off date'} · Ref {String(j.id).toUpperCase()}
                      {j.mileage_in ? ` · in ${Number(j.mileage_in).toLocaleString()} km` : ''}{j.mileage_out ? ` · out ${Number(j.mileage_out).toLocaleString()} km` : ''}
                    </p>
                    {j.description && j.description !== j.customer_name && <p className="text-xs text-muted italic line-clamp-2">&ldquo;{j.description}&rdquo;</p>}
                  </div>
                  <div className="text-right shrink-0 space-y-0.5">
                    <p className="font-bold text-lg text-torqued-red tabular-nums">{formatCurrency(parseFloat(j.quoted_price ?? j.total_price) || 0)}</p>
                    <p className="text-[11px] text-muted">GST incl.</p>
                    {(j.customer_name || email) && (
                      <button onClick={() => { setActiveTab('customers'); setCustSearch(j.customer_name || email); }}
                        className="text-xs font-semibold text-muted hover:text-torqued-red underline underline-offset-2">View customer</button>
                    )}
                  </div>
                </div>
              );
            })()}
            {(flag || (!ps.online && ps.total > 0)) && (() => {
              const who = billToWho(ps.billTo);
              const label = flag ? flag.text
                : ps.balance <= 0 ? 'Paid in full'
                : ps.billTo && ps.accountBalance > 0 && !(ps.customerBalance > 0) ? `${who} is invoiced at check-out`
                : `${formatCurrency(ps.balance)} to pay`;
              return (
                <div className={cn('rounded-xl border px-3 py-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs', flag?.tone === 'red' ? 'border-torqued-red/40 bg-torqued-red/5' : flag ? 'border-amber-500/40 bg-amber-500/5' : 'border-border bg-background')}>
                  <span className={cn('font-bold', flag?.tone === 'red' ? 'text-torqued-red' : flag ? 'text-amber-600' : ps.balance > 0 ? 'text-foreground' : 'text-emerald-600')}>{label}</span>
                  {!ps.online && <span className="text-muted">Total {formatCurrency(ps.total)} · Paid {formatCurrency(ps.paid)}{ps.balance > 0 ? ` · Balance ${formatCurrency(ps.balance)}` : ''}</span>}
                  {!ps.online && ps.billTo && <span className="text-muted">{who} pays {formatCurrency(ps.accountShare)}{ps.billTo.reference ? ` (claim/PO ${ps.billTo.reference})` : ''} · customer {formatCurrency(ps.customerShare)}</span>}
                  {!ps.online && ps.terms.require !== 'none' && !(ps.billTo && !(ps.customerShare > 0)) && <span className="text-muted">{PAY_REQ_LABEL[ps.terms.require] || ''}{ps.terms.require === 'deposit' && ps.depositRequired ? ` (${formatCurrency(ps.depositRequired)})` : ''}</span>}
                </div>
              );
            })()}
            <div className="flex flex-wrap gap-2 items-center">
              {isPpiJob(j) && (<>
                <button type="button" className={actCls(j.status === 'completed' ? 'plain' : 'primary')} onClick={() => openInspection(j)}>
                  {!j.quote_items?.meta?.ppiId ? 'Start inspection' : j.status === 'completed' ? 'Open inspection' : 'Resume inspection'}
                </button>
                <button type="button" className={actCls('plain')} onClick={() => printChecklist(j)}>Print checklist</button>
                {j.status === 'completed' && <button type="button" className={actCls('plain')} onClick={() => downloadPpiReport(j)}>PPI report</button>}
              </>)}
              <button type="button" className={actCls('plain')} onClick={() => openQuoteEditor(jobShape)}>Edit quote</button>
              <button type="button" className={actCls('plain')} onClick={() => messageCustomer(jobShape)}>Message customer</button>
              {j.status !== 'completed' && <button type="button" className={actCls('primary')} onClick={() => recordMileage(jobShape, 'out')}>Check out</button>}
              <button type="button" className={actCls('plain')} onClick={() => ps.billTo ? accountInvoice(j, false) : exportInvoice(j)}>{j.status === 'completed' ? 'Tax invoice' : 'PDF'}</button>
              <button type="button" className={actCls('plain')} onClick={() => jobNotes[j.id]?.open ? setJobNotes(p => ({...p, [j.id]: {...p[j.id], open: false}})) : openJobNotes(j.id)}>
                Notes{(jobNotes[j.id]?.notes?.length ?? 0) > 0 ? ` (${jobNotes[j.id]!.notes.length})` : ''}
              </button>
              <button type="button" className={actCls('plain')} onClick={() => vehiclePhotos[j.vehicle_rego]?.open ? setVehiclePhotos(p => ({...p, [j.vehicle_rego]: {...p[j.vehicle_rego], open: false}})) : openVehiclePhotos(j.vehicle_rego)}>
                Photos{(vehiclePhotos[j.vehicle_rego]?.photos?.length ?? 0) > 0 ? ` (${vehiclePhotos[j.vehicle_rego]!.photos.length})` : ''}
              </button>
              <div className="relative">
                <button type="button" aria-haspopup="menu" aria-expanded={payMenu === j.id} className={actCls(flag?.tone === 'red' ? 'amber' : 'plain')} onClick={() => setPayMenu(payMenu === j.id ? null : j.id)}>
                  Payments{!ps.online && ps.balance > 0 ? <span className="text-xs text-muted font-normal">· {formatCurrency(ps.balance)}</span> : null} <ChevronDown size={14} />
                </button>
                {payMenu === j.id && (<>
                  <div className="fixed inset-0 z-40" onClick={() => setPayMenu(null)} />
                  <div role="menu" className="absolute right-0 sm:left-0 sm:right-auto top-full mt-2 z-50 w-72 rounded-2xl border border-border bg-card shadow-2xl p-1.5 font-raleway">
                    {(() => {
                      const item = (label: string, sub: string | null, onClick: () => void, tone?: string) => (
                        <button key={label} type="button" role="menuitem" onClick={() => { setPayMenu(null); onClick(); }}
                          className={cn('w-full text-left rounded-xl px-3 py-2.5 hover:bg-background transition-colors', tone)}>
                          <span className="block text-sm font-semibold">{label}</span>{sub && <span className="block text-xs text-muted">{sub}</span>}
                        </button>
                      );
                      const out: React.ReactNode[] = [];
                      if (!ps.online && ps.balance > 0) out.push(item('Record payment', 'Cash, EFTPOS, bank transfer or internal', () => openPayModal(j)));
                      if (!ps.online && ps.balance > 0 && ps.total > 0) out.push(item('Invoice with Torqued', 'Email a pay link — card, Afterpay, Klarna', () => invoiceWithTorqued(j)));
                      if (ps.billTo && ps.accountShare > 0) out.push(item(`${j.quote_items?.meta?.invoiceSentAt ? 'Re-send' : 'Email'} invoice to ${billToWho(ps.billTo)}`, ps.billTo.email || 'Tax invoice PDF', () => accountInvoice(j, true)));
                      if (j.is_cold_quote) out.push(item('Customer & transactions', 'Ledger, deposits and credit', () => setCustPanel(customerForRow(j))));
                      if (j.status === 'completed' && j.payment_status === 'confirmed' && j.quote_items?.meta?.paidVia !== 'ledger') out.push(item('Refund', 'Refund an online payment', () => { setRefundModal({ job: j }); setRefundAmount(''); setRefundReason(''); }, 'text-amber-600'));
                      if (j.status === 'in_progress') out.push(item('Request a reschedule', 'Ask the customer to move the booking', () => { setRescheduleModal({ job: jobShape }); setRescheduleDate(''); setRescheduleComment(''); }));
                      return out.length ? out : <p className="px-3 py-2.5 text-sm text-muted">Paid online — nothing to collect.</p>;
                    })()}
                  </div>
                </>)}
              </div>
            </div>

            {/* Job Notes Panel */}
            {jobNotes[j.id]?.open && (
              <div className="border-t border-border pt-3 space-y-3">
                <p className="text-xs font-semibold text-muted">Job notes</p>
                {jobNotes[j.id]?.loading && <p className="text-xs text-muted">Loading…</p>}
                {(jobNotes[j.id]?.notes || []).map((n) => (
                  <div key={n.id} className="flex items-start gap-2 bg-background rounded-xl p-3">
                    <div className="flex-1">
                      <p className="text-xs text-foreground">{n.note}</p>
                      <p className="text-[10px] text-muted mt-1">{n.author} · {new Date(n.created_at).toLocaleString('en-NZ')}</p>
                    </div>
                    <button onClick={() => deleteJobNote(j.id, n.id)} className="text-muted hover:text-torqued-red text-xs">✕</button>
                  </div>
                ))}
                <div className="flex gap-2">
                  <input
                    className="flex-1 text-xs bg-background border border-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-torqued-red/50"
                    placeholder="Add a note… (auto-timestamped)"
                    value={jobNotes[j.id]?.input || ''}
                    onChange={e => setJobNotes(p => ({...p, [j.id]: {...p[j.id], input: e.target.value}}))}
                    onKeyDown={e => { if (e.key === 'Enter') addJobNote(j.id); }}
                  />
                  <button type="button" className={actCls('primary')} onClick={() => addJobNote(j.id)}>Add</button>
                </div>
              </div>
            )}

            {/* Vehicle Photos Panel */}
            {vehiclePhotos[j.vehicle_rego]?.open && (
              <div className="border-t border-border pt-3 space-y-3">
                <p className="text-xs font-semibold text-muted">Photos — {j.vehicle_rego}</p>
                {vehiclePhotos[j.vehicle_rego]?.loading && <p className="text-xs text-muted">Loading…</p>}
                <div className="flex flex-wrap gap-2">
                  {(vehiclePhotos[j.vehicle_rego]?.photos || []).map((photo) => (
                    <div key={photo.id} className="relative group">
                      <img src={photo.photo_url} alt={photo.comment || 'photo'} className="w-20 h-20 object-cover rounded-lg border border-border" />
                      {photo.comment && <p className="text-[9px] text-muted mt-0.5 max-w-[80px] truncate">{photo.comment}</p>}
                    </div>
                  ))}
                </div>
                <div className="space-y-2">
                  <input
                    className="w-full text-xs bg-background border border-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-torqued-red/50"
                    placeholder="Photo comment (optional)"
                    value={vehiclePhotos[j.vehicle_rego]?.comment || ''}
                    onChange={e => setVehiclePhotos(p => ({...p, [j.vehicle_rego]: {...p[j.vehicle_rego], comment: e.target.value}}))}
                  />
                  <label className="flex items-center gap-2 cursor-pointer">
                    <span className="text-sm font-semibold text-torqued-red border border-torqued-red/30 rounded-xl px-3.5 h-9 inline-flex items-center hover:bg-torqued-red/5">Upload photo</span>
                    <input type="file" accept="image/*" className="hidden" onChange={e => { const f = e.target.files?.[0]; if (f) uploadVehiclePhoto(j.vehicle_rego, f, j.id); e.target.value = ''; }} />
                  </label>
                </div>
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );

  // Quotes — every phone/walk-in quote and every online request that needs or has a
  // quote. Autosaved drafts, saved and emailed quotes all live here; once a quote is
  // paid or booked into the calendar it moves to My Jobs. Filter by how it came in.
  const [quotesFilter, setQuotesFilter] = useState<'open' | 'needs' | 'draft' | 'not_sent' | 'sent' | 'booked' | 'all'>('open');
  const [quotesChannel, setQuotesChannel] = useState<'all' | 'online' | 'walk_in'>('all');
  const [quoteRowBusy, setQuoteRowBusy] = useState<string | null>(null);
  const [jobsChannel, setJobsChannel] = useState<'all' | 'online' | 'walk_in'>('all');
  const quoteFilterMatch = (f: typeof quotesFilter, st: QuoteStatus, r?: any) =>
    f === 'all' ? true
    : st === 'cancelled' ? f === 'open' && !!r?.quote_items?.meta?.refundOwed   // cancelled with money to refund stays in Open
    : f === 'open' ? st !== 'booked' && st !== 'paid'
    : f === 'needs' ? st === 'needs_quote'
    : f === 'draft' ? st === 'draft' || st === 'saved'
    : f === 'not_sent' ? st === 'not_sent'
    : f === 'sent' ? st === 'sent'
    : st === 'booked' || st === 'paid';
  const channelMatch = (c: typeof quotesChannel, r: any) => c === 'all' ? true : c === 'walk_in' ? ['walk_in', 'phone', 'manual'].includes(channelOf(r)) : channelOf(r) === c;
  const newQuote = () => { setColdForm({ customerName: '', email: '', phone: '', rego: '', make: '', model: '', description: '', date: '' }); setShowColdQuote(true); };
  const renderQuotes = () => {
    const rows = allJobRows.filter(isQuoteRow).sort((a: any, b: any) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
    const inChannel = rows.filter((r: any) => channelMatch(quotesChannel, r));
    const filtered = inChannel.filter((r: any) => quoteFilterMatch(quotesFilter, quoteStatusOf(r), r));
    const count = (f: typeof quotesFilter) => inChannel.filter((r: any) => quoteFilterMatch(f, quoteStatusOf(r), r)).length;
    const chCount = (c: typeof quotesChannel) => rows.filter((r: any) => channelMatch(c, r) && quoteFilterMatch(quotesFilter, quoteStatusOf(r), r)).length;
    const itemsOf = (r: any) => {
      const { meta: _m, draft: _d, ...live } = r.quote_items || {};
      return hasLiveItems(live) ? live : (r.quote_items?.draft?.items || live);
    };
    const downloadRow = async (r: any) => {
      setQuoteRowBusy(r.id);
      try { downloadBase64Pdf(await buildQuotePdf(rowToJobShape(r), quoteDataFromItems(r.quote_items, quoteTotalOf(r))), `Torqued-Quote-${String(r.id).toUpperCase()}.pdf`); }
      catch (e: any) { console.error('[quote pdf]', e); alert(`Could not build the PDF: ${e?.message || 'unknown error'}`); }
      finally { setQuoteRowBusy(null); }
    };
    const emailRow = async (r: any) => {
      setQuoteRowBusy(r.id);
      try {
        const data = quoteDataFromItems(r.quote_items, quoteTotalOf(r));
        const pdfBase64 = await buildQuotePdf(rowToJobShape(r), data);
        const resp = await mechanicFetch('/api/mechanic/send-quote-pdf', { method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bookingId: r.id, total: data.total, note: r.quote_note || null, pdfBase64, items: itemsOf(r) }) });
        const d = await resp.json().catch(() => ({}));
        if (!resp.ok) { alert(d.error || 'Could not send.'); return; }
        applyQuoteResult(r.id, d.quoteItems, data.total);
        alert(d.emailed ? `Quote emailed to ${d.sentTo}.` : `Not emailed: ${d.reason}\n\nThe quote is still saved — download the PDF to hand it over.`);
      } catch { alert('Could not send the quote.'); }
      finally { setQuoteRowBusy(null); }
    };
    const statusChips: [typeof quotesFilter, string][] = [['open', 'Open'], ['needs', 'Needs a quote'], ['draft', 'Drafts'], ['not_sent', 'Not emailed'], ['sent', 'Emailed'], ['booked', 'Booked → My Jobs'], ['all', 'All']];
    const channelChips: [typeof quotesChannel, string, string | null][] = [['all', 'All channels', null], ['online', 'Online', CHANNEL_META.online.dot], ['walk_in', 'Workshop', CHANNEL_META.walk_in.dot]];
    const when = (d: any) => new Date(d).toLocaleString('en-NZ', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
    return (
      <div className="space-y-4 pb-12 font-raleway">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <p className="text-sm text-muted max-w-2xl">Every quote, online or made here. Drafts save automatically as you type. Once a quote is paid or added to the calendar it moves to My Jobs.</p>
          <button type="button" className={cn(actCls('primary'), 'shrink-0')} onClick={newQuote}>+ New quote</button>
        </div>
        <div className="flex gap-2 flex-wrap" role="group" aria-label="How the quote came in">
          {channelChips.map(([id, label, dot]) => (
            <button key={id} aria-pressed={quotesChannel === id} onClick={() => setQuotesChannel(id)}
              className={cn('px-3.5 h-10 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-all', quotesChannel === id ? 'bg-foreground text-background' : 'bg-card border border-border text-muted hover:text-foreground')}>
              {dot && <span className={cn('w-2.5 h-2.5 rounded-full', dot)} />}{label}<span className="opacity-60 tabular-nums">{chCount(id)}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-1.5 flex-wrap" role="group" aria-label="Quote status">
          {statusChips.map(([id, label]) => (
            <button key={id} aria-pressed={quotesFilter === id} onClick={() => setQuotesFilter(id)}
              className={cn('px-3 h-8 rounded-lg text-xs font-semibold transition-all', quotesFilter === id ? 'bg-torqued-red text-white' : 'border border-border text-muted hover:text-foreground')}>
              {label} <span className="opacity-70 tabular-nums">{count(id)}</span>
            </button>
          ))}
        </div>
        {filtered.length === 0 && <Card className="p-10 text-center text-muted bg-card border-border">No quotes here.</Card>}
        {filtered.map((r: any) => {
          const st = quoteStatusOf(r);
          const ch = channelOf(r);
          const meta = r.quote_items?.meta || {};
          const email = r.email || r.customer_email || '';
          const total = quoteTotalOf(r) || quoteDataFromItems(r.quote_items, 0).total;
          const ps = paySummary(r);
          const custName = r.customer_name && r.customer_name !== r.vehicle_rego ? r.customer_name : null;
          const busy = quoteRowBusy === r.id;
          const booked = st === 'booked' || st === 'paid';
          return (
            <Card key={r.id} className={cn('p-4 sm:p-5 bg-card space-y-3', st === 'not_sent' || st === 'needs_quote' ? 'border-amber-500/50' : 'border-border')}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {r.vehicle_rego && <span className="torqued-badge text-[10px]">{r.vehicle_rego}</span>}
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted"><span className={cn('w-2 h-2 rounded-full', CHANNEL_META[ch].dot)} />{CHANNEL_META[ch].label}</span>
                    <span className={cn('text-[11px] font-semibold px-2 py-0.5 rounded-md border', QUOTE_STATUS_META[st].cls)}>{QUOTE_STATUS_META[st].label}</span>
                    {r.quote_items?.draft && !booked && <span className="text-[11px] text-muted">Draft autosaved {meta.draftSavedAt ? new Date(meta.draftSavedAt).toLocaleString('en-NZ', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : ''}</span>}
                  </div>
                  <p className="font-bold text-foreground truncate">{custName || r.vehicle_rego || 'Customer'}</p>
                  <p className="text-sm text-muted truncate">{[r.vehicle_label, r.customer_phone, email].filter(Boolean).join(' · ')}</p>
                  <p className="text-xs text-muted">
                    Ref {String(r.id).toUpperCase()} · created {new Date(r.created_at).toLocaleDateString('en-NZ')}
                    {r.date && booked ? ` · booked ${when(r.date)}` : ''}
                    {st === 'sent' && meta.sentAt ? ` · emailed ${new Date(meta.sentAt).toLocaleDateString('en-NZ')}${meta.sentTo ? ` to ${meta.sentTo}` : ''}` : ''}
                  </p>
                  {r.description && <p className="text-xs text-muted italic line-clamp-2">&ldquo;{String(r.description).replace(/^\[EV Quote Request\]\s*/, '')}&rdquo;</p>}
                  {st === 'not_sent' && meta.sendError && <p className="text-xs font-semibold text-amber-600">{meta.sendError}</p>}
                  {st === 'cancelled' && <p className="text-xs font-semibold text-torqued-red">Cancelled by the customer {meta.cancelledAt ? new Date(meta.cancelledAt).toLocaleDateString('en-NZ') : ''}{meta.cancelledDate ? ` (was booked ${when(meta.cancelledDate)})` : ''}{meta.refundOwed ? ` — ${formatCurrency(meta.refundOwed)} paid; arrange a refund` : ''}.</p>}
                  {meta.rescheduledBy === 'customer' && st !== 'cancelled' && <p className="text-xs font-semibold text-blue-600">Customer moved their drop-off{meta.previousDate ? ` (was ${when(meta.previousDate)})` : ''}.</p>}
                  {r.is_cold_quote && (ps.paid > 0 || ps.terms.require === 'deposit') && (
                    <p className="text-xs"><span className="font-semibold text-emerald-600">{ps.paid > 0 ? `${formatCurrency(ps.paid)} paid` : 'No deposit yet'}</span>
                      <span className="text-muted">{ps.depositOutstanding > 0 ? ` · deposit ${formatCurrency(ps.depositOutstanding)} to collect` : ''}{ps.paid > 0 && ps.balance > 0 ? ` · balance ${formatCurrency(ps.balance)}` : ''}</span></p>
                  )}
                </div>
                <div className="text-right shrink-0">
                  <p className="font-bold text-lg text-torqued-red tabular-nums">{total > 0 ? formatCurrency(total) : '—'}</p>
                  <p className="text-[11px] text-muted">GST incl.</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={busy} className={actCls('primary')} onClick={() => openQuoteEditor(rowToJobShape(r), r)}>{st === 'needs_quote' ? 'Write quote' : st === 'draft' ? 'Continue draft' : 'Open quote'}</button>
                <button type="button" disabled={busy || !(total > 0)} className={actCls('plain')} onClick={() => downloadRow(r)}>{busy ? 'Working…' : 'Download PDF'}</button>
                {!booked && st !== 'cancelled' && <button type="button" disabled={busy || !email || !(total > 0)} title={!email ? 'No email address on file' : undefined} className={actCls('plain')} onClick={() => emailRow(r)}>{st === 'sent' ? 'Re-send email' : 'Email quote'}</button>}
                {r.is_cold_quote && st !== 'paid' && st !== 'cancelled' && <button type="button" disabled={busy} className={actCls('plain')} onClick={() => openPayModal(r, ps.depositOutstanding > 0 ? 'deposit' : 'credit')}>+ Deposit / credit</button>}
                {!r.is_cold_quote && isDiagRow(r) && incomingJobs.some(j => j.id === r.id) && <button type="button" className={actCls('plain')} onClick={() => setSelectedJobId(r.id)}>Diagnostic report</button>}
                {booked && <button type="button" className={actCls('plain')} onClick={() => { setActiveTab('jobs'); setJobsSubtab(r.status === 'completed' ? 'history' : paymentFlag(r) ? 'payments' : 'upcoming'); }}>View in My Jobs</button>}
              </div>
            </Card>
          );
        })}
      </div>
    );
  };

  const renderMyJobs = () => {
    const endToday = new Date(); endToday.setHours(23, 59, 59, 999);
    const when = (j: any) => j.date ? new Date(j.date).getTime() : Number.POSITIVE_INFINITY;
    // One list of jobs for every channel: online bookings once accepted, and phone /
    // walk-in quotes once paid or added to the calendar.
    const everyJob = allJobRows.filter(isJobRow);
    const jobs = everyJob.filter((j: any) => channelMatch(jobsChannel, j));
    const active = jobs.filter((j: any) => j.status !== 'completed').sort((a: any, b: any) => when(a) - when(b));
    const todayJobs = active.filter((j: any) => when(j) <= endToday.getTime());
    const upcoming = active.filter((j: any) => when(j) > endToday.getTime());
    const payDue = jobs.filter((j: any) => !!paymentFlag(j)).sort((a: any, b: any) => when(a) - when(b));
    const history = jobs.filter((j: any) => j.status === 'completed')
      .sort((a: any, b: any) => new Date(b.completed_at || b.date || b.created_at || 0).getTime() - new Date(a.completed_at || a.date || a.created_at || 0).getTime());
    const sub = jobsSubtab === 'cold' ? 'accept' : jobsSubtab;
    const subtabs = [
      { id: 'accept' as const, label: 'To accept', n: jobsChannel === 'all' || jobsChannel === 'online' ? incomingJobs.filter(j => !isDiagnosticJob(j)).length : 0, alert: false },
      { id: 'today' as const, label: 'Today', n: todayJobs.length, alert: false },
      { id: 'upcoming' as const, label: 'Upcoming', n: upcoming.length, alert: false },
      { id: 'payments' as const, label: 'Payment due', n: payDue.length, alert: payDue.length > 0 },
      { id: 'history' as const, label: 'History', n: history.length, alert: false },
    ];
    // Channel counts follow the selected tab, like Quotes.
    const inTab = (list: any[]) => (c: typeof jobsChannel) => list.filter((j: any) => channelMatch(c, j)).length;
    const tabSource: Record<string, any[]> = {
      today: everyJob.filter((j: any) => j.status !== 'completed' && when(j) <= endToday.getTime()),
      upcoming: everyJob.filter((j: any) => j.status !== 'completed' && when(j) > endToday.getTime()),
      payments: everyJob.filter((j: any) => !!paymentFlag(j)),
      history: everyJob.filter((j: any) => j.status === 'completed'),
    };
    const acceptN = incomingJobs.filter(j => !isDiagnosticJob(j)).length;
    const chCount = (c: typeof jobsChannel) => sub === 'accept' ? (c === 'all' || c === 'online' ? acceptN : 0) : inTab(tabSource[sub] || [])(c);
    const channelChips: [typeof jobsChannel, string, string | null][] = [['all', 'All channels', null], ['online', 'Online', CHANNEL_META.online.dot], ['walk_in', 'Workshop', CHANNEL_META.walk_in.dot]];
    const intro: Record<string, string> = {
      accept: 'New online bookings waiting for you to accept.',
      today: "Everything booked in for today, plus anything overdue.",
      upcoming: 'Booked jobs from tomorrow on.',
      payments: 'Jobs with money still to collect. Record cash, EFTPOS, bank transfer or internal payments, or send a Torqued invoice the customer pays online.',
      history: 'Completed jobs.',
    };
    return (
      <div className="space-y-4 pb-12 font-raleway">
        <p className="text-sm text-muted max-w-2xl">{intro[sub]}</p>
        <div className="flex gap-2 flex-wrap" role="group" aria-label="How the job came in">
          {channelChips.map(([id, label, dot]) => (
            <button key={id} aria-pressed={jobsChannel === id} onClick={() => setJobsChannel(id)}
              className={cn('px-3.5 h-10 rounded-xl text-sm font-semibold inline-flex items-center gap-2 transition-all', jobsChannel === id ? 'bg-foreground text-background' : 'bg-card border border-border text-muted hover:text-foreground')}>
              {dot && <span className={cn('w-2.5 h-2.5 rounded-full', dot)} />}{label}<span className="opacity-60 tabular-nums">{chCount(id)}</span>
            </button>
          ))}
        </div>
        <div className="flex gap-1.5 flex-wrap" role="group" aria-label="Job status">
          {subtabs.map(sb => (
            <button key={sb.id} aria-pressed={sub === sb.id} onClick={() => setJobsSubtab(sb.id)}
              className={cn('px-3 h-8 rounded-lg text-xs font-semibold transition-all', sub === sb.id ? 'bg-torqued-red text-white' : sb.alert ? 'border border-torqued-red/40 bg-torqued-red/5 text-torqued-red' : 'border border-border text-muted hover:text-foreground')}>
              {sb.label} <span className="opacity-70 tabular-nums">{sb.n}</span>
            </button>
          ))}
        </div>
        {sub === 'accept' && (jobsChannel === 'all' || jobsChannel === 'online' ? renderIncomingJobs() : <Card className="p-10 text-center text-muted bg-card border-border">Only online bookings need accepting.</Card>)}
        {sub === 'today' && renderJobList(todayJobs, 'Nothing booked in for today.')}
        {sub === 'upcoming' && renderJobList(upcoming, 'No upcoming jobs.')}
        {sub === 'payments' && renderJobList(payDue, 'Nothing owing — every job is paid up.')}
        {sub === 'history' && renderJobList(history, 'No completed jobs yet.')}
      </div>
    );
  };

  // What an account is owed across its jobs (its share only).
  const accountOwing = (accountId: string, exceptRowId?: string) => allJobRows
    .filter((r: any) => r.id !== exceptRowId && r.quote_items?.meta?.billTo?.accountId === accountId && isJobRow(r))
    .reduce((t: number, r: any) => t + paySummary(r).accountBalance, 0);
  const custDisplayName = (c: any) => c.account?.customer_type === 'business' ? (c.account.company || c.account.legal_name || c.name) : !c.account && c.business && c.company ? c.company : (c.name || c.account?.name || '—');
  const custMatches = () => {
    const q = custSearch.toLowerCase().trim(); if (!q) return customers;
    return customers.filter(c => [c.name, c.company, c.email, c.phone, c.account?.company, c.account?.legal_name, ...(c.regos || [])].join(' ').toLowerCase().includes(q));
  };
  const renderCustomers = () => (
    <div className="space-y-4 pb-12 max-w-3xl font-raleway">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <p className="text-sm text-muted max-w-xl">Everyone who's booked, been quoted, been added by your workshop or brought across by an import — including business, fleet and insurance accounts.</p>
        <button type="button" className={cn(actCls('primary'), 'shrink-0')} onClick={() => openEditCustomer({ isNew: true, regos: [] })}>+ Add customer</button>
      </div>
      {!accountsReady && <Card className="p-4 bg-amber-500/5 border-amber-500/40 text-sm text-amber-700 dark:text-amber-400">Customer accounts (bill-to, payment terms, credit limits) need a one-off database update: run <code>072_customer_accounts.sql</code> in Supabase.</Card>}
      <input value={custSearch} onChange={e => setCustSearch(e.target.value)} placeholder="Search name, business, email, phone or rego…"
        className="w-full bg-card border border-border rounded-xl px-4 h-11 text-sm text-foreground focus:outline-none focus:border-torqued-red" />
      {customers.length === 0 && <Card className="p-10 text-center text-muted bg-card border-border">No customers yet.</Card>}
      {custMatches().slice(0, 100).map((c, i) => {
        const a = c.account;
        const owing = a ? (a.balance ?? accountOwing(a.id)) : 0;
        const lim = a?.credit_limit != null ? Number(a.credit_limit) : null;
        return (
          <Card key={a?.id || i} className="p-4 bg-card border-border flex items-start sm:items-center justify-between gap-3 flex-col sm:flex-row">
            <div className="min-w-0 space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <p className="font-bold text-foreground">{custDisplayName(c)}</p>
                {(a ? a.customer_type === 'business' : c.business) && <span className={cn(PILL, 'bg-blue-500/10 text-blue-600 border-blue-500/30')}>Business</span>}
                {a && a.payment_terms !== 'cash' && <span className={cn(PILL, 'bg-violet-500/10 text-violet-600 border-violet-500/30')}>{a.payment_terms === 'claim' ? 'Insurance / MBI' : 'On account'}</span>}
              </div>
              <p className="text-sm text-muted truncate">{[a?.customer_type === 'business' && c.name ? `Contact: ${c.name}` : null, c.email, c.phone, c.regos?.length ? c.regos.join(', ') : null].filter(Boolean).join(' · ')}</p>
              {!!c.importedRegos?.length && (
                <p className="text-xs text-muted flex flex-wrap gap-2">Past history:
                  {c.importedRegos.map((r: string) => <button key={r} type="button" className="font-bold text-torqued-red" onClick={() => setHistoryRego(r)}>{r}</button>)}
                </p>
              )}
              {a && (owing !== 0 || lim != null) && (
                <p className={cn('text-xs font-semibold', lim != null && owing > lim ? 'text-torqued-red' : 'text-muted')}>
                  {formatCurrency(Math.abs(owing))} {owing < 0 ? 'in credit' : 'owing'}{lim != null ? ` · credit limit ${formatCurrency(lim)}${owing > lim ? ` — over by ${formatCurrency(owing - lim)}` : ''}` : ''}
                </p>
              )}
            </div>
            <div className="flex gap-2 shrink-0 flex-wrap">
              <button type="button" className={actCls('plain')} onClick={() => setCustPanel(c)}>Transactions & credit</button>
              <button type="button" className={actCls('plain')} onClick={() => openEditCustomer(c)}>Edit</button>
              <button type="button" className={actCls('plain')} onClick={() => {
                setColdForm({ customerName: c.name || '', email: c.email || '', phone: c.phone || '', rego: c.regos?.[0] || '', make: '', model: '', description: '', date: '' });
                setShowColdQuote(true);
              }}>New quote</button>
            </div>
          </Card>
        );
      })}

      {custMatches().length > 100 && <p className="text-sm text-muted">Showing 100 of {custMatches().length.toLocaleString()}. Search to find the rest.</p>}

      {editCustomer && (() => {
        const f = editCustForm;
        const set = (patch: Partial<typeof CUST_BLANK>) => setEditCustForm(prev => ({ ...prev, ...patch }));
        const biz = f.type === 'business';
        const canSave = biz ? !!(f.legalName.trim() || f.company.trim()) : !!f.name.trim();
        const field = (id: string, label: string, el: React.ReactNode) => <div><label htmlFor={id} className={UI_LABEL}>{label}</label>{el}</div>;
        return (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => !editCustBusy && setEditCustomer(null)}>
            <div role="dialog" aria-modal="true" aria-label={editCustomer.isNew ? 'Add customer' : 'Edit customer'} onClick={e => e.stopPropagation()}
              className="font-raleway bg-background border border-border rounded-3xl p-6 w-full max-w-xl max-h-[92vh] overflow-y-auto space-y-5 shadow-2xl">
              <div className="flex justify-between items-start gap-3">
                <div>
                  <h3 className="text-xl tracking-tight">{editCustomer.isNew ? 'Add customer' : 'Edit customer'}</h3>
                  {editCustomer.regos?.length ? <p className="text-sm text-muted">Vehicles: {editCustomer.regos.join(', ')}</p> : null}
                </div>
                <button onClick={() => setEditCustomer(null)} aria-label="Close" className="w-9 h-9 rounded-xl hover:bg-card flex items-center justify-center text-muted hover:text-foreground"><X size={20} /></button>
              </div>
              <div>
                <p className={UI_LABEL}>Type</p>
                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Customer type">
                  {([['individual', 'Individual'], ['business', 'Business']] as const).map(([v, l]) => (
                    <button key={v} type="button" role="radio" aria-checked={f.type === v} onClick={() => set({ type: v, hasAccount: v === 'business' ? true : f.hasAccount, ...(v === 'business' && f.terms === 'cash' && !editCustomer?.account ? { terms: 'month_20th' } : {}) })}
                      className={cn('h-11 rounded-xl border text-sm font-semibold transition-colors', f.type === v ? 'border-torqued-red bg-torqued-red/5 text-foreground' : 'border-border text-muted hover:text-foreground')}>{l}</button>
                  ))}
                </div>
              </div>
              {biz ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {field('c-legal', 'Legal name', <input id="c-legal" value={f.legalName} onChange={e => set({ legalName: e.target.value })} placeholder="e.g. Acme Insurance Limited" className={UI_INPUT} />)}
                  {field('c-trading', 'Trading name', <input id="c-trading" value={f.company} onChange={e => set({ company: e.target.value })} placeholder="e.g. Acme Insurance" className={UI_INPUT} />)}
                  {field('c-contact', 'Contact person', <input id="c-contact" value={f.name} onChange={e => set({ name: e.target.value })} placeholder="Best person to deal with" className={UI_INPUT} />)}
                  {field('c-nzbn', 'NZBN', <input id="c-nzbn" inputMode="numeric" value={f.nzbn} onChange={e => set({ nzbn: e.target.value })} placeholder="13 digits" className={UI_INPUT} />)}
                  {field('c-email', 'Contact / invoice email', <input id="c-email" type="email" value={f.email} onChange={e => set({ email: e.target.value })} placeholder="accounts@business.co.nz" className={UI_INPUT} />)}
                  {field('c-phone', 'Contact phone', <input id="c-phone" value={f.phone} onChange={e => set({ phone: e.target.value })} placeholder="09 123 4567" className={UI_INPUT} />)}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">{field('c-name', 'Name', <input id="c-name" value={f.name} onChange={e => set({ name: e.target.value })} placeholder="Customer name" className={UI_INPUT} />)}</div>
                  {field('c-email', 'Email', <input id="c-email" type="email" value={f.email} onChange={e => set({ email: e.target.value })} placeholder="email@example.com" className={UI_INPUT} />)}
                  {field('c-phone', 'Phone', <input id="c-phone" value={f.phone} onChange={e => set({ phone: e.target.value })} placeholder="021 234 5678" className={UI_INPUT} />)}
                </div>
              )}
              {!biz && !editCustomer.isNew && (
                <label className="flex items-start gap-3 text-sm cursor-pointer">
                  <input type="checkbox" checked={f.hasAccount} onChange={e => set({ hasAccount: e.target.checked })} className="mt-0.5 w-4 h-4 accent-[#FF1800] shrink-0" />
                  <span>Set up an account<span className="block text-xs text-muted">Billing address, payment terms and a credit limit.</span></span>
                </label>
              )}
              {f.hasAccount && (
                <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
                  {field('c-addr', biz ? 'Address (bill to)' : 'Billing address', <textarea id="c-addr" rows={3} value={f.address} onChange={e => set({ address: e.target.value })} placeholder={'Street\nSuburb, City 0000'} className={cn(UI_INPUT, 'h-auto py-2.5')} />)}
                  <div>
                    <p className={UI_LABEL}>Payment terms</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2" role="radiogroup" aria-label="Payment terms">
                      {Object.entries(ACCOUNT_TERMS_LABEL).map(([v, l]) => (
                        <button key={v} type="button" role="radio" aria-checked={f.terms === v} onClick={() => set({ terms: v })}
                          className={cn('text-left rounded-xl border px-3 py-2.5 text-sm font-semibold transition-colors', f.terms === v ? 'border-torqued-red bg-torqued-red/5 text-foreground' : 'border-border text-muted hover:text-foreground')}>{l}</button>
                      ))}
                    </div>
                  </div>
                  {f.terms === 'custom_date' && field('c-due', 'Payment due (in full) on', <input id="c-due" type="date" value={f.dueDate} onChange={e => set({ dueDate: e.target.value })} className={UI_INPUT} />)}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {field('c-limit', 'Credit limit ($, optional)', <input id="c-limit" type="number" min={0} step="1" value={f.creditLimit} onChange={e => set({ creditLimit: e.target.value })} placeholder="No limit" className={UI_INPUT} />)}
                  </div>
                  {field('c-terms', 'Other terms (printed on invoices)', <textarea id="c-terms" rows={2} value={f.manualTerms} onChange={e => set({ manualTerms: e.target.value })} placeholder="e.g. Quote claim number on remittance. Excess paid by the insured." className={cn(UI_INPUT, 'h-auto py-2.5')} />)}
                  <label className="flex items-start gap-3 text-sm cursor-pointer">
                    <input type="checkbox" checked={f.autoEmail} onChange={e => set({ autoEmail: e.target.checked })} className="mt-0.5 w-4 h-4 accent-[#FF1800] shrink-0" />
                    <span>Email the tax invoice (PDF) automatically<span className="block text-xs text-muted">Sent when you check the job out. You can always send or download it from the job.</span></span>
                  </label>
                  {f.type === 'business' && <label className="flex items-start gap-3 text-sm cursor-pointer">
                    <input type="checkbox" checked={f.autoStatement} onChange={e => set({ autoStatement: e.target.checked })} className="mt-0.5 w-4 h-4 accent-[#FF1800] shrink-0" />
                    <span>Email a statement on the 1st of each month<span className="block text-xs text-muted">Covers the month before, payable by the 20th unless you set a date or it’s a claim.</span></span>
                  </label>}
                </div>
              )}
              <div className="flex gap-3">
                <button type="button" className={cn(actCls('plain'), 'flex-1 justify-center h-11')} disabled={editCustBusy} onClick={() => setEditCustomer(null)}>Cancel</button>
                <button type="button" className={cn(actCls('primary'), 'flex-1 justify-center h-11')} disabled={editCustBusy || !canSave} onClick={saveEditCustomer}>{editCustBusy ? 'Saving…' : editCustomer.isNew ? 'Add customer' : 'Save changes'}</button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );

  const renderPayments = () => {
    const paidJobs = pastJobs.filter((j: any) => j.payment_status === 'confirmed');
    const grossAll = paidJobs.reduce((s: number, j: any) => s + (parseFloat(j.total_price) || 0), 0);
    const payoutAll = grossAll; // no commission
    const sub = billing || {};
    const currentPlan = planById((userProfile as any)?.subscription_tier);
    const startPlan = async (tier: PlanTier) => {
      const r = await mechanicFetch('/api/stripe/create-subscription', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: user!.email, mechanicId: user!.id, tier, billing: 'launch' }) });
      const d = await r.json(); if (d.url) window.location.href = d.url; else alert(d.error || 'Could not start checkout.');
    };
    return (
      <div className="space-y-5 pb-12 max-w-3xl">
        <div>
          <p className="text-sm text-muted">
            {currentPlan ? <>You're on <span className="font-bold text-foreground">Torqued {currentPlan.name}</span> (${currentPlan.exGst}/month + GST), billed to your card. </> : 'Your monthly plan is billed to your card. '}
            Torqued takes no commission: online job payments are paid out to you weekly, less card processing fees.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Card className="p-4 bg-card border-border">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted">{currentPlan ? `Plan · ${currentPlan.name}` : 'Subscription'}</p>
            <p className={`text-lg font-black mt-1 ${sub.active ? 'text-emerald-500' : 'text-torqued-red'}`}>{(sub.status || (sub.active ? 'active' : 'inactive')).toUpperCase()}</p>
            {sub.nextBilling && <p className="text-[11px] text-muted">Next bill {new Date(sub.nextBilling).toLocaleDateString('en-NZ')}</p>}
          </Card>
          <Card className="p-4 bg-card border-border">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted">Paid jobs</p>
            <p className="text-lg font-black mt-1 text-foreground">{formatCurrency(payoutAll)}</p>
            <p className="text-[11px] text-muted">{paidJobs.length} paid job{paidJobs.length === 1 ? '' : 's'}</p>
          </Card>
          <Card className="p-4 bg-card border-border">
            <p className="text-[10px] font-black uppercase tracking-widest text-muted">This week</p>
            <p className="text-lg font-black mt-1 text-foreground">{formatCurrency(weekRevenue)}</p>
          </Card>
        </div>

        <PayoutAccount />

        {!sub.active && (
          <Card className="p-5 bg-torqued-red/5 border-torqued-red/20 space-y-4">
            <div>
              <p className="text-sm font-bold">Choose a plan to start receiving bookings</p>
              <p className="text-xs text-muted mt-0.5">Launch offer: {LAUNCH_OFFER.months1to3PctOff}% off months 1–3, {LAUNCH_OFFER.months4to6PctOff}% off months 4–6. Unlimited technicians, jobs and marketplace bookings on every plan — no commission.</p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {PLANS.map(plan => (
                <div key={plan.id} className={cn('rounded-xl border p-4 flex flex-col gap-2 bg-card', plan.id === ((userProfile as any)?.subscription_tier || 'pro') ? 'border-torqued-red' : 'border-border')}>
                  <p className="text-sm font-black">{plan.name}</p>
                  <p className="text-xl font-black">${plan.exGst}<span className="text-[11px] font-bold text-muted"> /mo + GST</span></p>
                  <p className="text-[11px] text-muted">First 3 months ${(plan.exGst * (100 - LAUNCH_OFFER.months1to3PctOff) / 100).toFixed(2)}/mo</p>
                  <ul className="text-[11px] text-muted space-y-0.5 flex-1">{plan.features.map(f => <li key={f}>· {f}</li>)}</ul>
                  <Button size="sm" className="bg-torqued-red text-white" onClick={() => startPlan(plan.id)}>Choose {plan.name}</Button>
                </div>
              ))}
            </div>
          </Card>
        )}

        <Card className="p-4 bg-card border-border flex items-center justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-foreground">Weekly revenue report</p>
            <p className="text-xs text-muted">Last completed week (Mon–Sun): every paid job, including payments you took yourself.</p>
          </div>
          <Button size="sm" className="bg-torqued-red text-white shrink-0" onClick={downloadWeeklyReport}>Download PDF</Button>
        </Card>

        <div>
          <h3 className="text-sm font-black uppercase tracking-widest text-muted mb-2">Subscription payment history</h3>
          {(!sub.invoices || sub.invoices.length === 0) ? (
            <Card className="p-6 text-center text-muted text-sm italic bg-card border-border">{sub.note || 'No subscription payments yet.'}</Card>
          ) : (
            <div className="space-y-2">
              {sub.invoices.map((inv: any) => (
                <Card key={inv.id} className="p-3 bg-card border-border flex items-center justify-between text-sm">
                  <div>
                    <p className="font-bold">{new Date(inv.date).toLocaleDateString('en-NZ')} · {formatCurrency(inv.amount)}</p>
                    <p className="text-[11px] text-muted uppercase">{inv.status}</p>
                  </div>
                  {(inv.pdf || inv.url) && <a href={inv.pdf || inv.url} target="_blank" rel="noreferrer" className="text-xs font-bold text-torqued-red hover:underline">Receipt</a>}
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderAssistant = () => {
    const suggestions = ['Oil capacity & grade for a 2017 VW Golf GTE?', 'Front brake caliper bolt torque for a Toyota Hilux?', 'Cambelt interval for a 2015 Mazda CX-5 diesel?'];
    return (
      <div className="flex flex-col h-[calc(100vh-160px)] max-w-3xl">
        <div>
          <p className="text-sm text-muted">Quick generalist data — oil capacities, fluid types, torque specs, intervals. Always confirm exact figures against the OEM manual.</p>
          <p className="text-[11px] text-torqued-red font-bold mt-1">Tip: type "order: cambelt kit x1" to add a part straight to your Parts-to-order list. You can also attach a photo for visual analysis.</p>
        </div>
        <div className="flex-1 overflow-y-auto space-y-3 py-4">
          {chatMessages.length === 0 && (
            <div className="space-y-2">
              {suggestions.map(s => (
                <button key={s} onClick={() => setChatInput(s)} className="block w-full text-left text-sm p-3 rounded-xl bg-card border border-border text-muted hover:border-torqued-red/40 hover:text-foreground transition-all">{s}</button>
              ))}
            </div>
          )}
          {chatMessages.map((m, i) => (
            <div key={i} className={cn('max-w-[85%] space-y-1', m.role === 'user' ? 'ml-auto' : '')}>
              {(m as any).image && (
                <img src={(m as any).image} alt="attached" className={cn('max-h-40 rounded-xl object-cover', m.role === 'user' ? 'ml-auto' : '')} />
              )}
              <div className={cn('p-3 rounded-2xl text-sm whitespace-pre-wrap', m.role === 'user' ? 'bg-torqued-red text-white' : 'bg-card border border-border text-foreground')}>{m.content}</div>
              {m.role === 'assistant' && !m.content.startsWith('✓ Added') && (
                <button onClick={() => { const part = prompt('Add which part to your order list?'); if (part?.trim()) { addPartToOrder(part, 1, quoteJob?.reg); setChatMessages(cm => [...cm, { role: 'assistant', content: `✓ Added "${part.trim()}" to your Parts-to-order list.` }]); } }}
                  className="text-[10px] font-bold text-torqued-red hover:underline">+ add a part to order list</button>
              )}
            </div>
          ))}
          {chatBusy && <div className="bg-card border border-border text-muted text-sm p-3 rounded-2xl w-fit">Thinking…</div>}
        </div>
        {chatPhoto && (
          <div className="relative w-fit mb-2">
            <img src={chatPhoto} alt="pending" className="h-20 rounded-xl object-cover border border-torqued-red/40" />
            <button onClick={() => setChatPhoto(null)} className="absolute -top-1 -right-1 w-5 h-5 bg-torqued-red rounded-full flex items-center justify-center text-white"><X size={10} /></button>
          </div>
        )}
        <div className="flex gap-2 pt-2 border-t border-border">
          <label className="cursor-pointer flex items-center justify-center w-12 h-12 bg-card border border-border rounded-xl text-muted hover:border-torqued-red hover:text-torqued-red transition-all shrink-0">
            <Camera size={18} />
            <input type="file" accept="image/*" className="hidden" onChange={e => {
              const f = e.target.files?.[0]; if (!f) return;
              const reader = new FileReader();
              reader.onload = ev => setChatPhoto(ev.target?.result as string);
              reader.readAsDataURL(f);
              e.target.value = '';
            }} />
          </label>
          <input value={chatInput} onChange={e => setChatInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') sendChat(); }}
            placeholder="Ask a question or attach a photo…" className="flex-1 bg-card border border-border rounded-xl px-4 h-12 text-sm text-foreground focus:outline-none focus:border-torqued-red" />
          <Button className="bg-torqued-red text-white" disabled={chatBusy || (!chatInput.trim() && !chatPhoto)} onClick={() => sendChat()}>Send</Button>
        </div>
      </div>
    );
  };

  const renderVehicleHealth = () => (
    <div className="space-y-5">
      <div className="flex gap-2">
        <button onClick={() => setHealthSubtab('health')}
          className={cn('px-4 h-9 rounded-xl text-xs font-black uppercase tracking-wider transition-all', healthSubtab === 'health' ? 'bg-torqued-red text-white' : 'bg-card border border-border text-muted hover:text-foreground')}>Health Lookup</button>
        <button onClick={() => { if (healthSubtab !== 'ppi') { setPpiPreloadBooking(''); setPpiPreloadRego(''); setPpiPreloadName(''); setPpiPreloadEmail(''); setPpiPreloadMileage(''); } setHealthSubtab('ppi'); }}
          className={cn('px-4 h-9 rounded-xl text-xs font-black uppercase tracking-wider transition-all', healthSubtab === 'ppi' ? 'bg-torqued-red text-white' : 'bg-card border border-border text-muted hover:text-foreground')}>Pre-Purchase Inspection</button>
      </div>
      {healthSubtab === 'health'
        ? <VehicleHealthLookup mechanicId={user?.id} />
        : <PrePurchaseInspection key={ppiPreloadBooking || ppiPreloadRego || 'ppi'} mechanicId={user?.id} workshopName={profileData.name} workshopAddress={profileData.address} initialRego={ppiPreloadRego || undefined} initialCustomerName={ppiPreloadName || undefined} initialCustomerEmail={ppiPreloadEmail || undefined} initialMileage={ppiPreloadMileage || undefined} logo={profileData.profilePhotoUrl || undefined} bookingId={ppiPreloadBooking || undefined}
          onPrint={sheet => printChecklist(allJobRows.find((r: any) => r.id === ppiPreloadBooking) || null, sheet)}
          onCompleted={() => setJobsReload(n => n + 1)} onInvoice={jobId => accountInvoice({ id: jobId }, false)} />}
    </div>
  );

  // ── Contract PDF generation ───────────────────────────────────────────────────
  const generateContractPdf = (signerTitle: string): string => {
    const doc = new jsPDF({ unit: 'mm', format: 'a4' });
    const pageW = 210;
    const margin = 15;
    const contentW = pageW - margin * 2;
    let y = 20;

    const addPage = () => { doc.addPage(); y = 20; };
    const checkY = (needed = 10) => { if (y + needed > 277) addPage(); };

    const writeText = (text: string, size: number, bold = false, color: [number, number, number] = [0, 0, 0]) => {
      doc.setFontSize(size);
      doc.setFont('helvetica', bold ? 'bold' : 'normal');
      doc.setTextColor(...color);
      const lines = doc.splitTextToSize(text, contentW);
      checkY(lines.length * (size * 0.4));
      doc.text(lines, margin, y);
      y += lines.length * (size * 0.4) + 2;
    };

    const writePara = (text: string) => {
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(30, 30, 30);
      const lines = doc.splitTextToSize(text, contentW);
      checkY(lines.length * 4);
      doc.text(lines, margin, y);
      y += lines.length * 4 + 3;
    };

    const writeSection = (title: string) => {
      checkY(14);
      y += 4;
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(255, 24, 0);
      doc.text(title, margin, y);
      y += 6;
      doc.setTextColor(0, 0, 0);
    };

    const today = new Date();
    const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
    const todayStr = `${today.getDate()} ${months[today.getMonth()]} ${today.getFullYear()}`;
    const workshopName = ob.legal_name || ob.name || '[Workshop]';
    const tradingName = ob.name || '[Trading Name]';
    const address = ob.address ? `${ob.address}, New Zealand` : '[Workshop Address], New Zealand';
    const nzbn = ob.nzbn || '[NZBN]';
    const gst = (ob as any).gst_number || 'Not registered';
    const signerName = ob.owner_name || '[Signer Name]';
    const title = signerTitle || 'Owner';
    const now = new Date();
    const h = now.getHours();
    const ampm = h >= 12 ? 'PM' : 'AM';
    const hh = String(h > 12 ? h - 12 : h === 0 ? 12 : h).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const dd = String(now.getDate()).padStart(2, '0');
    const mo = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    const mechSignedAt = `${dd}/${mo}/${yyyy} at ${hh}:${mm} ${ampm}`;

    // Header
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(21, 4, 2);
    doc.text('TORQUED', margin, 12);
    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(255, 24, 0);
    doc.text('NZ MECHANIC PLATFORM', margin + 30, 12);
    doc.setFillColor(255, 24, 0);
    doc.rect(0, 18, 210, 2, 'F');
    y = 28;

    writeText('TORQUED NZ MECHANIC PLATFORM AGREEMENT', 14, true, [21, 4, 2]);
    y += 2;
    writeText(`Date: ${todayStr}`, 9, false, [80, 80, 80]);
    y += 3;

    // Parties
    writeSection('PARTIES');
    writePara(`This Mechanic Platform Agreement ("Agreement") is entered into as of ${todayStr} between:`);
    writePara(`Platform Operator: Torqued Limited, a company incorporated in New Zealand ("Torqued"), operating the Torqued platform at torqued.site.`);
    writePara(`Workshop / Service Partner: ${workshopName} ("Workshop" or "Partner"), trading as: ${tradingName}, of ${address}, NZBN: ${nzbn}, GST Number: ${gst}.`);
    writePara(`Together referred to as the "Parties."`);

    writeSection('1. DEFINITIONS');
    writePara(`1.1 "Platform" means the Torqued web and mobile application, APIs, and associated infrastructure operated by Torqued.`);
    writePara(`1.2 "Services" means the automotive repair, maintenance, and diagnostic services offered by the Workshop through the Platform.`);
    writePara(`1.3 "Customer" means any individual or entity that books Services through the Platform.`);
    writePara(`1.4 "Booking" means a confirmed appointment made by a Customer for Services through the Platform.`);
    writePara(`1.5 "Subscription Fee" means the recurring monthly fee for the Workshop's chosen Plan (Starter, Pro or Max), which is the only fee Torqued charges for use of the Platform.`);
    writePara(`1.6 "Payout" means the payment to the Workshop of Customer payments collected through the Platform, less card processing fees only.`);
    writePara(`1.7 "Workshop Data" means customer, vehicle, job, quote and invoice records entered into or imported into the Platform by or for the Workshop.`);

    writeSection('2. PLATFORM ACCESS & SUBSCRIPTION');
    const planForContract = planById(ob.subscription_tier) || planById('pro')!;
    writePara(`2.1 Subscription Fee: The Workshop has chosen the Torqued ${planForContract.name} Plan and agrees to pay NZD $${planForContract.exGst}.00 + GST per month, billed monthly in advance via the Workshop's nominated payment method through Stripe. Plans: Starter $89, Pro $149, Max $249 per month + GST. Every Plan includes unlimited technicians, jobs and marketplace bookings; Plans differ by features only.`);
    writePara(`2.2 Billing Start Date: Billing shall commence on the date agreed during onboarding (the "Billing Start Date"). The Workshop may configure its profile and add services before the Billing Start Date, but listing visibility and the ability to accept Bookings will only activate from the Billing Start Date.`);
    writePara(`2.3 Trial Periods: Where Torqued grants a trial period, no subscription fee is charged during that period. On expiry of the trial period, the standard subscription fee applies automatically unless the Workshop cancels before the trial ends.`);
    writePara(`2.4 Launch Offer: Where the Workshop signs up under the launch offer, the Subscription Fee is discounted 50% for months 1 to 3 and 25% for months 4 to 6, with the full Subscription Fee applying from month 7.`);
    writePara(`2.5 Cancellation: Either Party may cancel this Agreement by providing 30 days' written notice. Subscription fees are non-refundable for the current billing period on cancellation.`);

    writeSection('3. NO COMMISSION; PAYMENTS & PAYOUTS');
    writePara(`3.1 No Commission: Torqued charges no commission or per-job fee on any Booking, whether the Customer books online, by phone or as a walk-in. The Subscription Fee is Torqued's only charge.`);
    writePara(`3.2 Payout Schedule: Torqued will process Payouts to the Workshop's nominated NZ bank account on a weekly basis (each Monday for the prior week's completed Bookings), subject to all funds having been received from Customers.`);
    writePara(`3.3 Payment Processing: Customer payments taken online are processed through Stripe. Torqued acts as the merchant of record for Customer-facing transactions. Payouts to the Workshop are the full amount paid by the Customer, less Stripe card processing fees only.`);
    writePara(`3.4 GST: The Subscription Fee is stated exclusive of GST; GST is added at the prevailing rate.`);
    writePara(`3.5 Disputes: In the event of a disputed payment, Torqued reserves the right to withhold Payout pending resolution, not to exceed 30 days.`);

    writeSection('4. WORKSHOP OBLIGATIONS');
    writePara(`4.1 The Workshop agrees to: (a) maintain all necessary licences, certifications, and registrations required under New Zealand law to provide the Services; (b) provide Services to the standard of a reasonably competent automotive professional; (c) comply with all applicable New Zealand legislation, including (without limitation) the Consumer Guarantees Act 1993 ("CGA"), the Fair Trading Act 1986, the Health and Safety at Work Act 2015, and the Privacy Act 2020; (d) respond to Booking requests within the timeframes specified on the Platform (or within 24 hours where no timeframe is specified); (e) honour confirmed Bookings unless cancellation is permitted under this Agreement; (f) maintain adequate public liability insurance (minimum $1,000,000 per event) and notify Torqued of any material change to coverage; (g) promptly notify Torqued of any complaint, claim, or regulatory investigation relating to Services provided through the Platform.`);
    writePara(`4.2 Pricing Accuracy: The Workshop is solely responsible for setting accurate and lawful prices for Services on the Platform. Torqued bears no liability for pricing errors made by the Workshop.`);
    writePara(`4.3 Consumer Guarantees Act Compliance: The Workshop acknowledges that Services provided to consumers are subject to guarantees under the CGA and agrees to resolve any CGA claims in accordance with the Act. Torqued may facilitate resolution but is not liable for Workshop obligations under the CGA.`);

    writeSection('5. TORQUED OBLIGATIONS');
    writePara(`5.1 Torqued agrees to: (a) provide the Workshop with access to the Platform in accordance with this Agreement; (b) process Customer payments in a timely manner and make Payouts in accordance with clause 3.2; (c) provide reasonable technical support for Platform-related issues; (d) maintain reasonable security standards for data processed through the Platform; (e) notify the Workshop of any material changes to Platform fees or terms with at least 30 days' notice.`);
    writePara(`5.2 Availability: Torqued will use commercially reasonable efforts to keep the Platform available 99.5% of the time each calendar month, excluding planned maintenance notified at least 48 hours in advance and scheduled outside 7:00am-6:00pm NZ time on business days. Torqued keeps daily backups of Workshop Data.`);
    writePara(`5.3 Support: Torqued will respond to support requests within one business day, and to a request reporting that the Workshop cannot quote, book or invoice within 4 business hours. Max Plan workshops receive priority support.`);

    writeSection('6. CANCELLATIONS & REFUNDS');
    writePara(`6.1 Cancellation Policy: The Workshop's cancellation policy (as configured on the Platform) applies to Customer Bookings. The Workshop is responsible for honouring its stated policy.`);
    writePara(`6.2 Refunds: Where a Customer is entitled to a refund (whether under the Workshop's cancellation policy, the CGA, or otherwise), the Workshop authorises Torqued to process such refund from the Workshop's Payout. Torqued will notify the Workshop of any refund processed.`);
    writePara(`6.3 Disputes Between Workshop and Customer: Torqued may, at its discretion, facilitate dispute resolution between the Workshop and Customer but is not obligated to do so and bears no liability for the outcome of any dispute.`);

    writeSection('7. INTELLECTUAL PROPERTY');
    writePara(`7.1 Platform IP: All intellectual property in the Platform (including software, trademarks, and content developed by Torqued) remains the exclusive property of Torqued.`);
    writePara(`7.2 Workshop Content: The Workshop grants Torqued a non-exclusive, royalty-free licence to use the Workshop's trading name, logo, descriptions, and photos on the Platform for the purpose of providing the Services.`);
    writePara(`7.3 Restrictions: The Workshop must not reverse-engineer, copy, or create derivative works from the Platform or its underlying technology.`);

    writeSection('8. PRIVACY & DATA');
    writePara(`8.1 Data Handling: Torqued collects and handles personal information in accordance with its Privacy Policy at torqued.site/privacy and the Privacy Act 2020.`);
    writePara(`8.2 Customer Data: The Workshop acknowledges that Customer personal information accessed through the Platform may only be used for the purpose of providing Services under a confirmed Booking and must not be used for unsolicited marketing, sold to third parties, or retained beyond what is necessary under applicable law.`);
    writePara(`8.3 Data Breach: Each Party must promptly notify the other of any actual or reasonably suspected data breach affecting the other's data.`);
    writePara(`8.4 Ownership of Workshop Data: The Workshop owns its Workshop Data, including data imported from other software. Torqued holds and processes Workshop Data on the Workshop's behalf as its agent under section 11 of the Privacy Act 2020 and uses it only to provide the Platform.`);
    writePara(`8.5 Export on Cancellation: On request at any time, and for 30 days after termination, Torqued will provide the Workshop with an export of its Workshop Data in a standard format (CSV). After that period Torqued will delete Workshop Data except where retention is required by law.`);

    writeSection('9. LIABILITY & INDEMNITY');
    writePara(`9.1 Limitation of Liability: To the maximum extent permitted by New Zealand law, Torqued's total liability to the Workshop under or in connection with this Agreement is limited to the total subscription fees paid by the Workshop in the 3 months immediately preceding the event giving rise to the claim.`);
    writePara(`9.2 Excluded Loss: Torqued is not liable for any indirect, consequential, special, or punitive loss, including loss of profit, revenue, or opportunity, arising from this Agreement.`);
    writePara(`9.3 Workshop Indemnity: The Workshop indemnifies Torqued against any claim, loss, damage, or expense (including legal costs) arising from: (a) the Workshop's breach of this Agreement; (b) the Workshop's provision of (or failure to provide) Services; (c) any infringement by the Workshop of a third party's intellectual property; or (d) the Workshop's non-compliance with applicable law.`);
    writePara(`9.4 Consumer Law: Nothing in this Agreement limits any rights the Workshop may have under the Consumer Guarantees Act 1993 or the Fair Trading Act 1986 where those Acts apply.`);

    writeSection('10. TERM & TERMINATION');
    writePara(`10.1 Term: This Agreement commences on the date it is signed and continues until terminated in accordance with this clause.`);
    writePara(`10.2 Termination by Notice: Either Party may terminate this Agreement on 30 days' written notice to the other Party at legal@torquedapp.nz.`);
    writePara(`10.3 Immediate Termination: Torqued may terminate this Agreement immediately and without notice if the Workshop: (a) breaches any material provision of this Agreement and fails to remedy the breach within 7 days of notice; (b) becomes insolvent or enters liquidation or receivership; (c) engages in fraudulent, illegal, or seriously harmful conduct; or (d) receives repeated Customer complaints that Torqued reasonably considers to reflect a systemic failure in service quality.`);
    writePara(`10.4 Effect of Termination: On termination: (a) all outstanding Payouts owed to the Workshop will be paid within 14 days, net of any amounts owed to Torqued; (b) the Workshop's access to the Platform will be suspended, subject to the data export right in clause 8.5; and (c) clauses 7, 8, 9, and 11 survive termination.`);

    writeSection('11. GOVERNING LAW & DISPUTES');
    writePara(`11.1 Governing Law: This Agreement is governed by the laws of New Zealand.`);
    writePara(`11.2 Dispute Resolution: The Parties agree to attempt to resolve any dispute in good faith through negotiation before initiating legal proceedings. If the dispute is not resolved within 20 business days of one Party giving written notice, either Party may refer the dispute to mediation under the AMINZ mediation rules, or (if mediation fails) to arbitration or the courts of New Zealand.`);
    writePara(`11.3 Consumer Disputes: Nothing in this clause limits the Workshop's right to make a complaint to the Commerce Commission or bring proceedings in the Disputes Tribunal.`);

    writeSection('12. GENERAL');
    writePara(`12.1 Entire Agreement: This Agreement constitutes the entire agreement between the Parties regarding its subject matter and supersedes all prior representations, discussions, or agreements.`);
    writePara(`12.2 Amendments: Torqued may amend this Agreement by providing at least 30 days' written notice to the Workshop. Continued use of the Platform after the effective date of an amendment constitutes acceptance.`);
    writePara(`12.3 Waiver: A failure by a Party to exercise a right under this Agreement does not constitute a waiver of that right.`);
    writePara(`12.4 Severability: If any provision of this Agreement is unenforceable, the remaining provisions continue in full force.`);
    writePara(`12.5 Notices: Notices under this Agreement may be given by email to the addresses on file for each Party. Torqued's legal contact is legal@torquedapp.nz.`);
    writePara(`12.6 Relationship: The Parties are independent contractors. Nothing in this Agreement creates an employment, partnership, agency, or joint venture relationship.`);

    // Signature block
    checkY(70);
    y += 6;
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(21, 4, 2);
    doc.text('SIGNATURES', margin, y);
    y += 8;

    // Torqued signatory
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('For and on behalf of Torqued Limited:', margin, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.text('Signed: Sri Berry', margin, y); y += 5;
    doc.text('Title: Director / Co-Founder', margin, y); y += 5;
    doc.text('Date/Time: 15/06/2026 at 9:00 AM', margin, y); y += 10;

    // Workshop signatory
    doc.setFont('helvetica', 'bold');
    doc.text(`For and on behalf of ${workshopName}:`, margin, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.text(`Signed: ${signerName}`, margin, y); y += 5;
    doc.text(`Title: ${title}`, margin, y); y += 5;
    doc.text(`Trading as: ${tradingName}`, margin, y); y += 5;
    doc.text(`Date/Time: ${mechSignedAt}`, margin, y); y += 10;

    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('By electronically signing this Agreement, the Workshop confirms it has read, understood, and agrees to be bound by its terms.', margin, y);

    return doc.output('datauristring').split(',')[1];
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return renderDashboard();
      case 'jobs': return renderMyJobs();
      case 'quotes':
      case 'manual-quotes': return renderQuotes();
      case 'customers': return renderCustomers();
      case 'vehicle-health': return renderVehicleHealth();
      case 'assistant': return renderAssistant();
      case 'payments': return renderPayments();
      case 'parts': return renderParts();
      case 'profile': return renderProfile();
      case 'calendar': return renderCalendar();
      case 'import': return <ImportWizard onDone={to => setActiveTab(to)} />;
      default: return renderDashboard();
    }
  };

  // Password setup — shown when mechanic arrived via magic link and hasn't set a password yet
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [passwordSetStatus, setPasswordSetStatus] = useState<'idle' | 'saving' | 'done' | 'error'>('idle');
  const [passwordSetError, setPasswordSetError] = useState<string | null>(null);
  const needsPassword = typeof window !== 'undefined' && localStorage.getItem('torqued_needs_password') === '1';

  // Self-contained reset/onboarding link: ?reset_token=<signed>. Captured once at mount.
  const [resetToken] = useState(() => new URLSearchParams(window.location.search).get('reset_token'));
  const [passwordSetConfirmed, setPasswordSetConfirmed] = useState(false);
  if (resetToken && !passwordSetConfirmed) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-card border border-border rounded-3xl p-8 space-y-6 shadow-xl">
          <Logo />
          {passwordSetStatus === 'done' ? (
            <div className="space-y-4 text-center">
              <div className="w-14 h-14 bg-emerald-500 text-white rounded-full flex items-center justify-center mx-auto"><CheckCircle2 size={28} /></div>
              <div className="space-y-1">
                <h2 className="text-2xl font-black tracking-tighter">Password set</h2>
                <p className="text-sm text-muted">Your password has been updated. Sign in below with your new password.</p>
              </div>
              <button
                className="w-full h-12 bg-torqued-red text-white rounded-xl font-bold text-sm"
                onClick={() => { window.history.replaceState({}, document.title, window.location.pathname); setPasswordSetConfirmed(true); }}
              >
                Continue to sign in →
              </button>
            </div>
          ) : (
            <>
              <div className="space-y-1">
                <h2 className="text-2xl font-black tracking-tighter">Set your password</h2>
                <p className="text-sm text-muted">Choose a password for your Torqued workshop account.</p>
              </div>
              <div className="space-y-3">
                <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="New password (min 8 characters)" className="w-full bg-background border border-border rounded-xl px-4 h-12 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red" />
                <input type="password" value={newPasswordConfirm} onChange={e => setNewPasswordConfirm(e.target.value)} placeholder="Confirm password" className="w-full bg-background border border-border rounded-xl px-4 h-12 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red" />
                {passwordSetError && <p className="text-xs text-torqued-red font-bold">{passwordSetError}</p>}
                <button
                  disabled={passwordSetStatus === 'saving' || newPassword.length < 8 || newPassword !== newPasswordConfirm}
                  className="w-full h-12 bg-torqued-red text-white rounded-xl font-bold text-sm disabled:opacity-40"
                  onClick={async () => {
                    if (newPassword !== newPasswordConfirm) { setPasswordSetError('Passwords do not match.'); return; }
                    if (newPassword.length < 8) { setPasswordSetError('Password must be at least 8 characters.'); return; }
                    setPasswordSetStatus('saving'); setPasswordSetError(null);
                    const controller = new AbortController();
                    const timeout = setTimeout(() => controller.abort(), 15000);
                    try {
                      const r = await fetch('/api/auth/set-password', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: resetToken, password: newPassword }), signal: controller.signal });
                      const d = await r.json();
                      if (!r.ok) { setPasswordSetStatus('error'); setPasswordSetError(d.error || 'Could not set password.'); return; }
                      setPasswordSetStatus('done');
                    } catch (e: any) {
                      setPasswordSetStatus('error');
                      setPasswordSetError(e?.name === 'AbortError' ? 'That took too long. Please check your connection and try again.' : (e?.message || 'Could not set password.'));
                    } finally { clearTimeout(timeout); }
                  }}
                >
                  {passwordSetStatus === 'saving' ? 'Setting password…' : 'Set password →'}
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  if (user && needsPassword && passwordSetStatus !== 'done') {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-card border border-border rounded-3xl p-8 space-y-6 shadow-xl">
          <Logo />
          <div className="space-y-1">
            <h2 className="text-2xl font-black tracking-tighter">Set your password</h2>
            <p className="text-sm text-muted">You're in via a magic link. Create a password so you can sign in next time.</p>
          </div>
          <div className="space-y-3">
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">New password</label>
              <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} placeholder="At least 8 characters" className="w-full bg-background border border-border rounded-xl px-4 h-12 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red" />
            </div>
            <div>
              <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">Confirm password</label>
              <input type="password" value={newPasswordConfirm} onChange={e => setNewPasswordConfirm(e.target.value)} placeholder="Repeat password" className="w-full bg-background border border-border rounded-xl px-4 h-12 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red" />
            </div>
            {passwordSetError && <p className="text-xs text-torqued-red font-bold">{passwordSetError}</p>}
            <button
              disabled={passwordSetStatus === 'saving' || newPassword.length < 8 || newPassword !== newPasswordConfirm}
              className="w-full h-12 bg-torqued-red text-white rounded-xl font-bold text-sm disabled:opacity-40"
              onClick={async () => {
                if (newPassword !== newPasswordConfirm) { setPasswordSetError('Passwords do not match.'); return; }
                if (newPassword.length < 8) { setPasswordSetError('Password must be at least 8 characters.'); return; }
                setPasswordSetStatus('saving');
                setPasswordSetError(null);
                try {
                  const { error } = await supabase.auth.updateUser({ password: newPassword });
                  if (error) { setPasswordSetStatus('error'); setPasswordSetError(error.message); return; }
                  localStorage.removeItem('torqued_needs_password');
                  setPasswordSetStatus('done');
                } catch (e: any) { setPasswordSetStatus('error'); setPasswordSetError(e?.message || 'Could not set password.'); }
              }}
            >
              {passwordSetStatus === 'saving' ? 'Setting password…' : 'Set password & continue →'}
            </button>
            <button className="w-full text-xs text-muted hover:text-foreground py-2" onClick={() => { localStorage.removeItem('torqued_needs_password'); setPasswordSetStatus('done'); }}>
              Skip for now
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Wait for auth + onboarding-status to fully resolve before deciding what to render —
  // otherwise the paywall/login gate below briefly flashes while userProfile/onboardingComplete
  // are still their initial null values.
  if (user && accountError && onboardingComplete === null) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-card border border-border rounded-3xl p-8 space-y-4 text-center shadow-xl">
          <h2 className="text-2xl font-black tracking-tight">We couldn’t load your workshop</h2>
          <p className="text-sm text-muted">Nothing has changed. Check your connection and try again.</p>
          <Button fullWidth className="bg-torqued-red text-white" onClick={() => { setAccountError(false); setAccountTry(n => n + 1); }}>Try again</Button>
          <button type="button" className="text-sm text-muted underline" onClick={() => logout()}>Sign out</button>
        </div>
      </div>
    );
  }

  if (!isAuthReady || (user && onboardingComplete === null)) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-border border-t-torqued-red rounded-full animate-spin" />
      </div>
    );
  }

  // Onboarding wizard — shown after login, before subscription, until completed.
  // Also shown (jumped straight to the contract step) for admin-onboarded accounts
  // that have business details filled in but haven't signed the contract yet.
  if (user && (onboardingComplete === false || !agreementSigned)) {
    const obInput = "w-full bg-card border border-border rounded-xl px-4 h-12 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red";
    const obLabel = "text-[10px] font-black uppercase tracking-widest text-muted block mb-1";
    const OB_STEPS = 5;
    const STEP_NAMES = ['Email', 'Workshop', 'Payouts', 'Plan', 'Agreement'];
    const nzbnDigits = ob.nzbn.replace(/\D/g, '');
    const missing = [
      !ob.name.trim() && 'workshop name',
      nzbnDigits.length !== 13 && 'a 13-digit NZBN',
      !String(ob.years_in_trade).trim() && 'years in trade',
      !ob.address.trim() && 'address',
      !ob.phone.trim() && 'phone',
      !ob.owner_name.trim() && 'owner name',
      !ob.bio.trim() && 'a description',
    ].filter(Boolean) as string[];
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
        <div className="w-full max-w-lg bg-card border border-border rounded-3xl p-8 space-y-6 shadow-xl">
          <div className="flex items-center justify-between">
            <Logo />
            <span className="text-[10px] font-black uppercase tracking-widest text-muted">Step {obStep + 1} of {OB_STEPS} · {STEP_NAMES[obStep]}</span>
          </div>
          <div className="h-1.5 bg-border rounded-full overflow-hidden"><div className="h-full bg-torqued-red transition-all" style={{ width: `${((obStep + 1)/OB_STEPS)*100}%` }} /></div>

          {/* Step 0: Email OTP verification */}
          {obStep === 0 && (
            <div className="space-y-4">
              <div><h2 className="text-2xl font-black tracking-tight">Verify Your Workshop Email</h2><p className="text-sm text-muted">Enter the email address the workshop owner can access.</p></div>
              <div>
                <label className={obLabel}>Workshop Email <span className="text-torqued-red">*</span></label>
                <input className={obInput} type="email" placeholder="workshop@example.com" value={obEmail} onChange={e => { setObEmail(e.target.value); setObOtpSent(false); setObOtp(''); setObOtpError(''); }} disabled={obOtpVerified} />
              </div>
              {!obOtpVerified && !obOtpSent && (
                <Button fullWidth className="bg-torqued-red text-white" disabled={!obEmail || obOtpLoading} onClick={async () => {
                  setObOtpLoading(true); setObOtpError('');
                  try {
                    const r = await mechanicFetch('/api/mechanic/send-email-otp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: obEmail, mechanicId: user.id }) });
                    const d = await r.json();
                    if (r.ok) setObOtpSent(true);
                    else setObOtpError(d.error || 'Could not send code');
                  } catch { setObOtpError('Could not connect'); } finally { setObOtpLoading(false); }
                }}>{obOtpLoading ? 'Sending…' : 'Send Verification Code'}</Button>
              )}
              {obOtpSent && !obOtpVerified && (
                <div className="space-y-3">
                  <p className="text-xs text-muted">A 6-digit code was sent to <strong className="text-foreground">{obEmail}</strong>.</p>
                  <div>
                    <label className={obLabel}>Verification Code</label>
                    <input className={obInput} type="text" inputMode="numeric" maxLength={6} placeholder="000000" value={obOtp} onChange={e => { setObOtp(e.target.value); setObOtpError(''); }} />
                  </div>
                  {obOtpError && <p className="text-xs text-torqued-red">{obOtpError}</p>}
                  <div className="flex gap-3">
                    <Button variant="outline" className="border-border text-foreground" disabled={obOtpLoading} onClick={async () => {
                      setObOtpLoading(true); setObOtpError('');
                      try {
                        const r = await mechanicFetch('/api/mechanic/send-email-otp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: obEmail, mechanicId: user.id }) });
                        if (!r.ok) { const d = await r.json(); setObOtpError(d.error || 'Could not resend'); }
                      } catch { setObOtpError('Could not connect'); } finally { setObOtpLoading(false); }
                    }}>Resend</Button>
                    <Button fullWidth className="bg-torqued-red text-white" disabled={obOtp.length < 6 || obOtpLoading} onClick={async () => {
                      setObOtpLoading(true); setObOtpError('');
                      try {
                        const r = await mechanicFetch('/api/mechanic/verify-email-otp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: obEmail, code: obOtp, mechanicId: user.id }) });
                        const d = await r.json();
                        if (d.verified) { setObOtpVerified(true); setObOtpError(''); }
                        else setObOtpError(d.error || 'Invalid or expired code');
                      } catch { setObOtpError('Could not connect'); } finally { setObOtpLoading(false); }
                    }}>{obOtpLoading ? 'Verifying…' : 'Verify'}</Button>
                  </div>
                </div>
              )}
              {obOtpVerified && (
                <div className="space-y-4">
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 text-sm font-bold"><span>✓</span><span>Email verified: {obEmail}</span></div>
                  <Button fullWidth className="bg-torqued-red text-white" onClick={() => setObStep(1)}>Continue</Button>
                </div>
              )}
            </div>
          )}

          {obStep === 1 && (
            <div className="space-y-4">
              <div><h2 className="text-2xl font-black tracking-tight">Workshop Details</h2><p className="text-sm text-muted">Tell us about your business.</p></div>
              <label className="flex items-center gap-4 cursor-pointer">
                <span className="w-16 h-16 shrink-0 rounded-2xl border border-dashed border-border bg-background flex items-center justify-center overflow-hidden text-muted">
                  {obLogo ? <img src={obLogo} alt="Your logo" className="w-full h-full object-contain bg-white" /> : <Camera size={20} />}
                </span>
                <span>
                  <span className="block text-sm font-bold text-foreground">{obLogoBusy ? 'Uploading…' : obLogo ? 'Change your logo' : 'Add your logo'}</span>
                  <span className="block text-xs text-muted">Optional. Shown on your booking page, quotes and invoices.</span>
                </span>
                <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={obLogoBusy} onChange={async e => {
                  const file = e.target.files?.[0]; e.target.value = '';
                  if (!file) return;
                  setObLogoBusy(true); setObError('');
                  try { setObLogo(await uploadWorkshopLogo(file)); } catch (err: any) { setObError(err?.message || 'Could not upload the image.'); }
                  finally { setObLogoBusy(false); }
                }} />
              </label>
              {obError && <p role="alert" className="text-xs text-torqued-red font-semibold">{obError}</p>}
              <div><label className={obLabel}>Workshop name <span className="text-torqued-red">*</span></label><input className={obInput} placeholder="e.g. Smith's Auto" value={ob.name} onChange={e=>setOb({...ob,name:e.target.value})} /></div>
              <div><label className={obLabel}>Legal name, if different</label><input className={obInput} placeholder="Leave blank if same as above" value={ob.legal_name} onChange={e=>setOb({...ob,legal_name:e.target.value})} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={obLabel}>NZBN <span className="text-torqued-red">*</span></label><input className={obInput} placeholder="13-digit NZBN" value={ob.nzbn} onChange={e=>setOb({...ob,nzbn:e.target.value})} /></div>
                <div><label className={obLabel}>Years in Trade <span className="text-torqued-red">*</span></label><input type="number" className={obInput} placeholder="e.g. 12" value={ob.years_in_trade} onChange={e=>setOb({...ob,years_in_trade:e.target.value})} /></div>
              </div>
              {/* Address with Nominatim autocomplete */}
              <div className="relative">
                <label className={obLabel}>Workshop Address <span className="text-torqued-red">*</span></label>
                <input className={obInput} value={ob.address} onChange={e => {
                  const val = e.target.value;
                  setOb({...ob, address: val});
                  setAddrSuggestions([]);
                  if (addrTimer) clearTimeout(addrTimer);
                  if (val.length > 3) {
                    setAddrTimer(setTimeout(async () => {
                      try {
                        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&countrycodes=nz&limit=5&q=${encodeURIComponent(val)}`);
                        const data = await res.json();
                        setAddrSuggestions(data || []);
                      } catch { setAddrSuggestions([]); }
                    }, 400));
                  }
                }} placeholder="Start typing your address…" />
                {addrSuggestions.length > 0 && (
                  <div className="absolute z-50 left-0 right-0 top-full mt-1 bg-card border border-border rounded-xl overflow-hidden shadow-2xl">
                    {addrSuggestions.map((s, i) => (
                      <button key={i} type="button" className="w-full text-left px-4 py-2.5 text-sm text-foreground hover:bg-muted/20 border-b border-border last:border-0"
                        onClick={() => { setOb({...ob, address: s.display_name}); setAddrSuggestions([]); }}>
                        {s.display_name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div><label className={obLabel}>Workshop Phone <span className="text-torqued-red">*</span></label><input className={obInput} value={ob.phone} onChange={e=>setOb({...ob,phone:e.target.value})} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className={obLabel}>Owner Name <span className="text-torqued-red">*</span></label><input className={obInput} value={ob.owner_name} onChange={e=>setOb({...ob,owner_name:e.target.value})} /></div>
                <div><label className={obLabel}>Owner phone</label><input className={obInput} value={ob.owner_phone} onChange={e=>setOb({...ob,owner_phone:e.target.value})} /></div>
              </div>
              <div>
                <label className={obLabel}>Workshop description <span className="text-torqued-red">*</span></label>
                <p className="text-xs text-muted mb-1">Customers see this on your booking page.</p>
                <textarea className="w-full bg-card border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red resize-none" rows={4}
                  placeholder="Who you are, what you work on and what you’re good at…"
                  value={ob.bio} onChange={e => { const words = e.target.value.split(/\s+/).filter(Boolean); if (words.length <= 200) setOb({...ob, bio: e.target.value}); }} />
                <p className="text-[10px] text-muted mt-1">{ob.bio.split(/\s+/).filter(Boolean).length} / 200 words</p>
              </div>
              <div className="bg-card border border-border rounded-xl p-4 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-foreground">Offer Warrant of Fitness (WoF) inspections?</p>
                    <p className="text-xs text-muted mt-0.5">You'll need to hold a WoF Authority to offer these.</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={ob.wants_wof}
                    onClick={() => setOb({ ...ob, wants_wof: !ob.wants_wof })}
                    className={`shrink-0 w-12 h-7 rounded-full transition-all relative ${ob.wants_wof ? 'bg-emerald-500' : 'bg-border'}`}
                  >
                    <span className={`absolute top-1 w-5 h-5 bg-white rounded-full transition-all ${ob.wants_wof ? 'left-6' : 'left-1'}`} />
                  </button>
                </div>
                {ob.wants_wof && (
                  <p className="text-xs text-muted">Great — we'll follow up by email for a scan of your WoF Authority before this goes live.</p>
                )}
              </div>
              <div className="flex gap-3">
                <Button variant="outline" className="border-border text-foreground" onClick={()=>setObStep(0)}>Back</Button>
                <Button fullWidth className="bg-torqued-red text-white" disabled={!!missing.length} onClick={()=>{ setObError(''); setOb({ ...ob, nzbn: nzbnDigits }); setObStep(2); }}>Continue</Button>
              </div>
              {!!missing.length && <p className="text-xs text-muted">Still needed: {missing.join(', ')}.</p>}
            </div>
          )}

          {obStep === 2 && (
            <div className="space-y-4">
              <div><h2 className="text-2xl font-black tracking-tight">Payout Details</h2><p className="text-sm text-muted">Where we send your earnings.</p></div>
              <div><label className={obLabel}>Legal account name</label><input className={obInput} autoComplete="off" placeholder="As shown on your bank statement" value={obBank.name} onChange={e=>setObBank({...obBank,name:e.target.value})} /></div>
              <div><label className={obLabel}>NZ bank account number</label><input className={obInput} inputMode="numeric" autoComplete="off" placeholder="00-0000-0000000-00" value={obBank.number} onChange={e=>setObBank({...obBank,number:e.target.value})} /></div>
              {obError && <p role="alert" className="text-xs text-torqued-red font-semibold">{obError}</p>}
              <div className="flex gap-3"><Button variant="outline" className="border-border text-foreground" onClick={()=>{setObError('');setObStep(1);}}>Back</Button><Button fullWidth className="bg-torqued-red text-white" disabled={obSaving} onClick={async()=>{
                setObError('');
                if (obBank.name.trim() || obBank.number.trim()) {
                  setObSaving(true);
                  try { await savePayoutAccount(obBank.name, obBank.number); } catch (e: any) { setObError(e?.message || 'Could not save your bank account.'); return; } finally { setObSaving(false); }
                }
                setObStep(3);
              }}>{obBank.name.trim() || obBank.number.trim() ? 'Continue' : 'Skip for now'}</Button></div>
            </div>
          )}

          {obStep === 3 && (
            <div className="space-y-4">
              <div><h2 className="text-2xl font-black tracking-tight">Rates & Subscription</h2><p className="text-sm text-muted">Set your pricing, choose your plan and select your start date.</p></div>
              <div>
                <label className={obLabel}>Plan <span className="text-torqued-red">*</span></label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2" role="radiogroup" aria-label="Plan">
                  {PLANS.map(plan => (
                    <button key={plan.id} type="button" role="radio" aria-checked={ob.subscription_tier === plan.id} onClick={() => setOb({ ...ob, subscription_tier: plan.id })}
                      className={cn('text-left rounded-xl border p-3 transition-all', ob.subscription_tier === plan.id ? 'border-torqued-red bg-torqued-red/5' : 'border-border bg-card hover:border-torqued-red/40')}>
                      <p className="text-sm font-black">{plan.name} · ${plan.exGst}<span className="text-[10px] font-bold text-muted">/mo + GST</span></p>
                      <p className="text-[10px] text-muted mt-0.5">{plan.audience}</p>
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-muted mt-1">No commission on any job. Launch offer: 50% off months 1–3, 25% off months 4–6.</p>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div><label className={obLabel}>Labour $/hr incl. GST</label><input type="number" className={obInput} value={ob.labour_rate||''} onChange={e=>setOb({...ob,labour_rate:parseFloat(e.target.value)||0})} /></div>
                <div><label className={obLabel}>Technicians</label><input type="number" className={obInput} value={ob.technicians||''} onChange={e=>setOb({...ob,technicians:parseInt(e.target.value)||1})} /></div>
                <div><label className={obLabel}>Parts lead (days)</label><input type="number" className={obInput} value={ob.parts_lead_days||''} onChange={e=>setOb({...ob,parts_lead_days:parseInt(e.target.value)||1})} /></div>
              </div>
              <div>
                <label className={obLabel}>Subscription Start Date <span className="text-torqued-red">*</span></label>
                <input type="date" className={obInput} value={ob.billing_start_date} onChange={e=>setOb({...ob,billing_start_date:e.target.value})}
                  min={localISO(new Date())} />
                <p className="text-[10px] text-muted mt-1">You can configure your profile and add parts before this date. You'll be listed and able to accept jobs from this date onwards.</p>
              </div>
              {obSaving && <p className="text-xs text-muted">Saving…</p>}
              <div className="flex gap-3">
                <Button variant="outline" className="border-border text-foreground" onClick={()=>setObStep(2)}>Back</Button>
                <Button fullWidth className="bg-torqued-red text-white" disabled={obSaving || !ob.billing_start_date} onClick={()=>setObStep(4)}>Continue to Subscription</Button>
              </div>
            </div>
          )}

          {obStep === 4 && (
            <div className="space-y-4">
              <div><h2 className="text-2xl font-black tracking-tight">Mechanic Agreement</h2><p className="text-sm text-muted">Review and sign to complete your registration.</p></div>
              <div className="bg-card border border-border rounded-xl p-4 space-y-3 max-h-48 overflow-y-auto text-xs text-foreground/60 leading-relaxed">
                <p className="font-bold text-foreground/80 text-sm">Mechanic Platform Agreement</p>
                <p className="text-muted">Effective Date: {new Date().toLocaleDateString('en-NZ', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
                <p className="text-muted font-bold">Key Terms: Torqued {(planById(ob.subscription_tier) || planById('pro')!).name} plan, NZD ${(planById(ob.subscription_tier) || planById('pro')!).exGst}/month + GST · No commission on any job · Weekly Monday payouts · You own your data · NZ law governs</p>
                <p><span className="font-bold text-foreground/80">1. Parties</span><br />Torqued NZ, Dunedin, New Zealand, NZBN: 9429053747006 ("Torqued")<br />AND {ob.legal_name || ob.name || '[Workshop Legal Name]'} trading as {ob.name || '[Trading Name]'}, {ob.address || '[Address]'}, NZBN: {ob.nzbn || '[NZBN]'} ("Mechanic Partner")</p>
                <p><span className="font-bold text-foreground/80">2. Platform Access</span><br />Torqued grants a non-exclusive licence to list services and receive bookings, subject to ongoing subscription payment. The Partner must hold valid NZ business registration, appropriate qualifications, and public liability insurance.</p>
                <p><span className="font-bold text-foreground/80">3. Obligations</span><br />The Partner must perform all services with reasonable care and skill, maintain accurate listings and pricing, communicate professionally, and comply with all applicable NZ laws and trade standards.</p>
                <p><span className="font-bold text-foreground/80">4. Fees & Payment</span><br />Subscription: NZD ${(planById(ob.subscription_tier) || planById('pro')!).exGst}.00 + GST/month via Stripe (launch offer: 50% off months 1–3, 25% off months 4–6).<br />No commission: Torqued takes nothing from any job, however it was booked.<br />Weekly Payout = everything customers paid online, less card processing fees only, disbursed every Monday.</p>
                <p><span className="font-bold text-foreground/80">5. Consumer Guarantees</span><br />The Partner is the supplier under the Consumer Guarantees Act 1993 and is solely responsible for service quality, defects, and customer claims. Torqued operates as a marketplace only.</p>
                <p><span className="font-bold text-foreground/80">6. Liability & Indemnity</span><br />The Partner indemnifies Torqued against all losses arising from services performed, breach of this Agreement, or negligence. Torqued's liability is limited to 3 months' subscription fees paid.</p>
                <p><span className="font-bold text-foreground/80">7. Intellectual Property</span><br />All Platform IP is owned by Torqued. The Partner grants Torqued a licence to use their business name and listings to operate the Platform.</p>
                <p><span className="font-bold text-foreground/80">8. Privacy, Data & Confidentiality</span><br />Both parties must comply with the Privacy Act 2020. You own your customer and vehicle data (including imported data); Torqued holds it on your behalf and will export it to you on request and for 30 days after you cancel. Torqued targets 99.5% monthly uptime with daily backups. Confidential information must not be disclosed for 2 years post-termination.</p>
                <p><span className="font-bold text-foreground/80">9. Term & Termination</span><br />Rolling monthly. Either party may terminate: Partner by cancelling subscription (access continues to end of billing cycle); Torqued on 30 days' notice or immediately for material breach, insolvency, or safety risk.</p>
                <p><span className="font-bold text-foreground/80">10. Dispute Resolution</span><br />Good faith negotiation (14 days) → AMINZ mediation → NZ courts.</p>
                <p><span className="font-bold text-foreground/80">11. General</span><br />Governed by New Zealand law. Independent contractor relationship. Torqued may amend on 30 days' notice.</p>
                <p className="text-muted border-t border-border pt-2">Signed on behalf of Torqued:<br />Sri Berry · Torqued NZ · NZBN 9429053747006<br />Digitally signed {new Date().toLocaleDateString('en-NZ', { day: 'numeric', month: 'long', year: 'numeric' })} at 9:00 AM</p>
              </div>
              <div className="space-y-3">
                <div><label className={obLabel}>Signer's Full Name <span className="text-torqued-red">*</span></label><input className={obInput} placeholder="e.g. Jane Smith" value={ob.owner_name} onChange={e=>setOb({...ob,owner_name:e.target.value})} /></div>
                <div><label className={obLabel}>Signer's Title</label><input className={obInput} placeholder="e.g. Director, Owner" value={ob.signer_title} onChange={e=>setOb({...ob, signer_title: e.target.value})} /></div>
              </div>
              {obSaving && <p className="text-xs text-muted">Processing…</p>}
              {obError && <p className="text-xs text-torqued-red font-semibold">{obError}</p>}
              <div className="flex gap-3">
                <Button variant="outline" className="border-border text-foreground" onClick={()=>setObStep(3)}>Back</Button>
                <Button fullWidth className="bg-torqued-red text-white" disabled={obSaving || !ob.owner_name} onClick={async()=>{
                  setObSaving(true);
                  setObError('');
                  try {
                    const saveRes = await mechanicFetch('/api/mechanic/save-onboarding', {
                      method:'POST', headers:{'Content-Type':'application/json'},
                      body: JSON.stringify({ mechanicId: user.id, fields: { ...ob, agreement_signed_at: new Date().toISOString(), agreement_signed_by: ob.owner_name }, complete: true }),
                    });
                    if (!saveRes.ok) {
                      const d = await saveRes.json().catch(() => ({}));
                      throw new Error(d?.error || 'Could not save your agreement. Please try again.');
                    }
                    try {
                      const pdfBase64 = generateContractPdf(ob.signer_title || 'Owner');
                      await mechanicFetch('/api/mechanic/email-contract', {
                        method: 'POST', headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ mechanicId: user.id, pdfBase64, email: user.email, workshopName: ob.legal_name || ob.name, ownerName: ob.owner_name }),
                      });
                    } catch (e) { console.error('Contract email failed (non-blocking):', e); }
                    try { localStorage.removeItem(`torqued_onboarding_${user.id}`); } catch {}
                    // The portal loaded before these existed; show them without a reload.
                    setProfileData(p => ({ ...p, name: ob.name || p.name, address: ob.address || p.address, phone: ob.phone || p.phone, bio: ob.bio || p.bio, nzbn: ob.nzbn || p.nzbn, profilePhotoUrl: obLogo || p.profilePhotoUrl }));
                    setOnboardingComplete(true);
                    setAgreementSigned(true);
                  } catch (e: any) {
                    setObError(e?.message || 'Could not save your agreement. Please try again.');
                  } finally { setObSaving(false); }
                }}>I Agree & Complete Registration</Button>
              </div>
              <p className="text-[10px] text-muted text-center">By clicking above, you confirm you have authority to sign on behalf of {ob.legal_name || ob.name} and agree to the Torqued Mechanic Agreement. A PDF copy will be emailed to you.</p>
            </div>
          )}
          <p className="text-center text-xs text-muted">Signed in as {user.email} · <button type="button" className="underline" onClick={() => logout()}>Sign out</button></p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
{/* Navigation */}
        <nav className="p-4 md:px-8 flex justify-between items-center bg-background/80 border-b border-border backdrop-blur-sm">
          <Logo />
          <Button size="sm" className="bg-torqued-red text-white" onClick={() => { setShowSignupModal(false); setMechSignupSent(false); }}>
            Sign In
          </Button>
        </nav>

        <main className="flex-1 flex items-center justify-center p-6 py-20 relative overflow-y-auto">
          {/* Subtle background glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-torqued-red/10 blur-[120px] rounded-full -z-10" />

          <div className="w-full max-w-xl space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              className="w-full bg-card border border-border shadow-2xl rounded-3xl p-8 sm:p-12 space-y-8 text-center"
            >
              <div className="w-20 h-20 bg-torqued-red/10 border border-torqued-red/20 text-torqued-red rounded-2xl flex items-center justify-center mx-auto shadow-inner">
                <Wrench size={38} className="animate-pulse" />
              </div>

              <div className="space-y-3">
                <h2 className="text-3xl sm:text-5xl font-black tracking-tighter uppercase text-foreground leading-none">
                  Mechanic Sign-In
                </h2>
              </div>

              {mechSignupSent ? (
                <div className="space-y-5 text-center">
                  <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 text-3xl">✉️</div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-black text-foreground">Check your email</h3>
                    <p className="text-sm text-muted">
                      We've sent a confirmation link to <span className="text-foreground font-bold">{mechEmail}</span>. Click it to activate your workshop account, then log in.
                    </p>
                  </div>

                  {mechResendMsg && (
                    <p className="text-xs font-bold text-emerald-400">{mechResendMsg}</p>
                  )}

                  <button
                    disabled={mechResendCooldown > 0}
                    onClick={async () => {
                      setMechResendMsg(null);
                      const err = await resendMechanicLink(mechEmail);
                      if (err) { setMechResendMsg(err); }
                      else { setMechResendMsg('Link resent — check your inbox.'); setMechResendCooldown(30); }
                    }}
                    className="text-xs font-bold text-torqued-red hover:text-red-400 disabled:text-muted disabled:cursor-not-allowed transition-colors"
                  >
                    {mechResendCooldown > 0 ? `Resend link in ${mechResendCooldown}s` : "Didn't get it? Resend link"}
                  </button>

                  <Button
                    fullWidth
                    variant="outline"
                    className="border-border text-foreground"
                    onClick={() => { setMechSignupSent(false); setMechPassword(''); setMechResendMsg(null); }}
                  >
                    Back to Login
                  </Button>
                </div>
              ) : (
                <div className="space-y-4 text-left">
                  <div className="space-y-3">
                    <input
                      type="email"
                      placeholder="Email address"
                      autoComplete="username webauthn"
                      value={mechEmail}
                      onChange={e => setMechEmail(e.target.value)}
                      className="w-full bg-card border border-border rounded-xl px-4 h-12 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red"
                    />
                    <input
                      type="password"
                      placeholder="Password"
                      value={mechPassword}
                      onChange={e => setMechPassword(e.target.value)}
                      className="w-full bg-card border border-border rounded-xl px-4 h-12 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red"
                    />
                  </div>

                  {mechAuthError && (
                    <p className="text-xs text-torqued-red font-bold">{mechAuthError}</p>
                  )}

                  <div className="text-right -mt-1">
                    <button
                      type="button"
                      disabled={mechAuthLoading}
                      onClick={async () => {
                        if (!mechEmail) { setMechAuthError('Enter your email above first, then tap "Forgot password".'); return; }
                        setMechAuthError(null); setMechResendMsg(null); setMechAuthLoading(true);
                        try {
                          const r = await mechanicFetch('/api/mechanic/forgot-password', {
                            method: 'POST', headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ email: mechEmail }),
                          });
                          const d = await r.json();
                          if (!r.ok) setMechAuthError(d.error || 'Could not send reset link.');
                          else setMechResendMsg('✓ Password reset link sent — check your email.');
                        } catch { setMechAuthError('Could not connect. Please try again.'); }
                        finally { setMechAuthLoading(false); }
                      }}
                      className="text-[11px] font-bold text-muted hover:text-torqued-red transition-colors"
                    >
                      Forgot password?
                    </button>
                  </div>
                  {mechResendMsg && <p className="text-xs text-emerald-500 font-bold">{mechResendMsg}</p>}

                  <Button
                    fullWidth
                    size="lg"
                    disabled={mechAuthLoading}
                    className="bg-torqued-red hover:bg-red-700 text-white font-black uppercase text-xs tracking-widest h-14"
                    onClick={async () => {
                      setMechAuthError(null);
                      setMechAuthLoading(true);
                      try {
                        await loginMechanic(mechEmail, mechPassword);
                        // Offer a passkey only if this account doesn't already have one.
                        if (passkeysSupported() && mechEmail && !(await hasPasskey('mechanic', mechEmail)) && window.confirm('Sign in faster next time? Add a passkey and use Face ID, Touch ID, Windows Hello or your phone instead of your password.')) {
                          try { const r = await registerPasskey('mechanic', mechEmail); window.alert(r.alreadyRegistered ? 'This device already has your passkey.' : 'Passkey added.'); } catch (e: any) { window.alert(e?.message || 'Could not add a passkey.'); }
                        }
                      } catch (e: any) {
                        setMechAuthError(e.message || 'Authentication failed');
                      } finally {
                        setMechAuthLoading(false);
                      }
                    }}
                  >
                    {mechAuthLoading ? 'Please wait...' : 'Log In'}
                  </Button>

                  {passkeysSupported() && (
                    <button
                      onClick={() => signInWithMechanicPasskey(false)}
                      disabled={mechAuthLoading}
                      className="w-full text-xs font-bold text-muted hover:text-foreground border border-border rounded-xl h-12 flex items-center justify-center gap-2"
                    >
                      <span aria-hidden>🔑</span> Sign in with passkey
                    </button>
                  )}
                </div>
              )}

              {onBack && (
                <button
                  className="text-[10px] font-bold text-white/40 hover:text-white tracking-widest uppercase block mx-auto pt-2"
                  onClick={onBack}
                >
                  ← Back to Landing Page
                </button>
              )}
            </motion.div>

            {!mechSignupSent && (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="w-full bg-card border border-border rounded-3xl p-6 sm:p-8 text-center space-y-3"
              >
                <h3 className="text-xl sm:text-2xl font-black tracking-tight text-foreground">Join Torqued.</h3>
                <p className="text-sm text-muted">Reclaim your time.</p>
                <Button
                  fullWidth
                  className="bg-torqued-red hover:bg-red-700 text-white"
                  onClick={() => { setMechAuthError(null); setShowSignupModal(true); }}
                >
                  Sign Up
                </Button>
              </motion.div>
            )}
          </div>
        </main>

        {/* Workshop signup popup */}
        <AnimatePresence>
          {showSignupModal && (
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 overflow-y-auto bg-black/80">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setShowSignupModal(false)}
                className="absolute inset-0 bg-background/50 backdrop-blur-sm"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 30 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 30 }}
                className="relative w-full max-w-md bg-card border border-border shadow-2xl rounded-3xl p-6 sm:p-8 space-y-5"
              >
                <div className="space-y-1.5 text-left">
                  <h3 className="text-2xl font-black tracking-tight text-foreground">Join Torqued</h3>
                  <p className="text-sm text-muted">Set up your workshop account — you'll verify your workshop email next.</p>
                </div>

                <div className="space-y-3 text-left">
                  <input
                    type="text"
                    placeholder="Workshop / Business Name"
                    value={mechName}
                    onChange={e => setMechName(e.target.value)}
                    className="w-full bg-background border border-border rounded-xl px-4 h-12 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red"
                  />
                  <input
                    type="email"
                    placeholder="Email address"
                    value={mechEmail}
                    onChange={e => setMechEmail(e.target.value)}
                    className="w-full bg-background border border-border rounded-xl px-4 h-12 text-sm text-foreground placeholder:text-muted focus:outline-none focus:border-torqued-red"
                  />
                </div>

                {mechAuthError && (
                  <p className="text-xs text-torqued-red font-bold">{mechAuthError}</p>
                )}

                <div className="flex gap-3">
                  <Button variant="outline" className="border-border text-foreground" onClick={() => setShowSignupModal(false)}>Cancel</Button>
                  <Button
                    fullWidth
                    disabled={mechAuthLoading}
                    className="bg-torqued-red hover:bg-red-700 text-white font-black uppercase text-xs tracking-widest h-12"
                    onClick={async () => {
                      setMechAuthError(null);
                      setMechAuthLoading(true);
                      try {
                        const result = await signUpMechanic(mechEmail, mechName);
                        if (result.error) setMechAuthError(result.error);
                        else {
                          // Carry the details they just gave us straight into onboarding
                          // step 1 — no re-typing the workshop name/email.
                          setObEmail(mechEmail);
                          setOb(o => ({ ...o, name: mechName }));
                          if (result.needsConfirmation) { setShowSignupModal(false); setMechSignupSent(true); }
                        }
                      } catch (e: any) {
                        setMechAuthError(e.message || 'Authentication failed');
                      } finally {
                        setMechAuthLoading(false);
                      }
                    }}
                  >
                    {mechAuthLoading ? 'Please wait...' : 'Create Account'}
                  </Button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>
    );
  }

  // New signups land here after signing the onboarding agreement, until an admin
  // reviews and approves the account — no Stripe/paywall step until then.
  // Only gate on an EXPLICIT pending/rejected status — missing/undefined (accounts
  // created before this column existed, or before migration 050 has been run) must
  // never be treated as "not approved", or every existing mechanic gets locked out.
  if (userProfile?.reviewStatus === 'pending' || userProfile?.reviewStatus === 'rejected') {
    return (
      <div className="min-h-screen bg-background text-foreground flex flex-col">
        <nav className="p-4 md:px-8 flex justify-between items-center bg-background/80 border-b border-border backdrop-blur-sm">
          <Logo />
          <Button size="sm" variant="outline" className="border-border" onClick={() => { setIncomingJobs([]); setCustomers([]); setBilling(null); setJobNotes({}); setVehiclePhotos({}); setProfileData({ name: '', nzbn: '', phone: '', address: '', serviceAreas: [], diagnosticTools: [], certifications: [], labourRate: 145, shopFee: 25, offersPpi: false, bio: '', profilePhotoUrl: '', bannerImage: '' }); logout(); }}>
            Sign Out
          </Button>
        </nav>

        <main className="flex-1 flex items-center justify-center p-6 py-20 relative overflow-hidden">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-torqued-red/10 blur-[120px] rounded-full -z-10" />

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="w-full max-w-xl bg-card border border-border shadow-2xl rounded-3xl p-8 sm:p-12 space-y-6 text-center"
          >
            <div className="w-20 h-20 bg-torqued-red/10 border border-torqued-red/20 text-torqued-red rounded-2xl flex items-center justify-center mx-auto shadow-inner">
              <Clock size={38} />
            </div>

            <div className="space-y-3">
              <h2 className="text-3xl sm:text-4xl font-black tracking-tighter uppercase text-foreground leading-none">
                Application Under Review
              </h2>
              <p className="text-sm sm:text-base text-muted">
                Thanks for signing up — we're reviewing your account and will be in touch if we need anything else from you. Keep an eye on your inbox.
              </p>
            </div>
          </motion.div>
        </main>
      </div>
    );
  }

  return (
    <div className="mech-ui font-raleway min-h-screen bg-background text-foreground flex flex-col md:flex-row transition-colors duration-300 overflow-x-clip">
      {/* Mobile Header */}
      <div className="md:hidden p-4 border-b border-border flex justify-between items-center bg-background sticky top-0 z-50">
        <Logo />
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            className="p-2 hover:bg-card rounded-lg text-muted"
          >
            {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
          </button>
          <button 
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 hover:bg-card rounded-lg"
          >
            {isMobileMenuOpen ? <X size={24} /> : <Filter size={24} />}
          </button>
        </div>
      </div>

      {/* Sidebar */}
      <aside className={cn(
        "w-full md:w-72 bg-background/50 backdrop-blur-2xl text-foreground flex flex-col fixed md:sticky top-[64px] md:top-0 h-[calc(100vh-64px)] md:h-screen border-r border-border z-40 transition-transform md:translate-x-0",
        isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="hidden md:flex p-8 border-b border-border h-24 items-center">
          <Logo />
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto min-h-0">
          {sidebarItems.map(item => (
            <button
              key={item.id}
              onClick={() => {
                setActiveTab(item.id);
                setIsMobileMenuOpen(false);
              }}
              className={cn(
                "w-full flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all font-semibold text-sm",
                activeTab === item.id || (activeTab === 'import' && item.id === 'profile') ? "bg-torqued-red text-white" : "text-muted hover:bg-card hover:text-foreground"
              )}
            >
              <item.icon size={18} />
              <span>{item.label}</span>
              {item.badge && (
                <span className="ml-auto bg-torqued-red text-white text-[10px] px-1.5 py-0.5 rounded-full ring-2 ring-background">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-border space-y-2">
          <div className="flex items-center gap-3 p-3 bg-card rounded-xl border border-border">
            <div className="w-10 h-10 bg-torqued-red rounded-lg flex items-center justify-center font-bold text-white text-xs">
              {(profileData.name || 'W').split(' ').map((w: string) => w[0]).slice(0, 2).join('')}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold truncate">{profileData.name || 'Workshop'}</p>
              <p className="text-[10px] text-muted truncate">{profileData.address ? profileData.address.split(',')[0] : user?.email || ''}</p>
            </div>
          </div>
          <button
            onClick={() => { setIncomingJobs([]); setCustomers([]); setBilling(null); setJobNotes({}); setVehiclePhotos({}); setProfileData({ name: '', nzbn: '', phone: '', address: '', serviceAreas: [], diagnosticTools: [], certifications: [], labourRate: 145, shopFee: 25, offersPpi: false, bio: '', profilePhotoUrl: '', bannerImage: '' }); logout(); }}
            className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl border border-border text-xs font-bold text-muted hover:text-torqued-red hover:border-torqued-red/40 hover:bg-torqued-red/5 transition-all"
          >
            <LogOut size={14} /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto overflow-x-hidden min-w-0 bg-background">
        {portalLoading && (
          <div className="flex items-center justify-center h-64">
            <div className="w-8 h-8 border-4 border-border border-t-torqued-red rounded-full animate-spin" />
          </div>
        )}
        {!portalLoading && billingStartDate && new Date(billingStartDate) > new Date() && (
          <div className="mb-6 flex items-start gap-3 bg-amber-500/10 border border-amber-500/25 rounded-2xl px-5 py-4">
            <AlertCircle size={18} className="text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-foreground">Listing activates on {new Date(billingStartDate).toLocaleDateString('en-NZ', { day: 'numeric', month: 'long', year: 'numeric' })}</p>
              <p className="text-xs text-muted mt-0.5">You can configure your profile and add services now. Your workshop will appear in customer search and you can accept jobs from your subscription start date.</p>
            </div>
          </div>
        )}
        {!portalLoading && <><header className="flex flex-col lg:flex-row lg:justify-between lg:items-center gap-6 mb-8">
          <div>
            <h1 className="text-4xl text-foreground tracking-tighter">
              {activeTab === 'import' ? 'Import data' : sidebarItems.find(i => i.id === activeTab)?.label}
            </h1>
            <p className="text-muted font-semibold text-sm">{new Date().toLocaleDateString('en-NZ', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            {/* Theme Toggle */}
            <div className="flex bg-card p-1 rounded-xl border border-border">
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
                    <Icon size={16} />
                  </button>
                );
              })}
            </div>

            <div className="relative flex-1 lg:flex-none">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" size={18} />
              <input 
                placeholder="Search jobs, regos..." 
                className="bg-card border border-border rounded-xl pl-10 pr-4 py-2 text-sm outline-none focus:border-torqued-red/30 w-full lg:w-64 text-foreground transition-all focus:bg-card/80 font-mono tracking-tight"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>
        </header>

        {searchQuery && (
          <div className="bg-card border border-border rounded-3xl p-6 mb-8 mt-4 space-y-6 text-foreground max-w-7xl mx-auto shadow-xl">
            <div className="flex justify-between items-center pb-4 border-b border-border">
              <div className="flex items-center gap-2.5">
                <span className="w-2 h-2 bg-torqued-red rounded-full animate-ping" />
                <h3 className="text-lg font-black tracking-tight text-foreground uppercase">Live Registry Lookup</h3>
              </div>
              <Button variant="outline" size="sm" onClick={() => setSearchQuery('')} className="border-border text-foreground hover:bg-background">Clear Search</Button>
            </div>
            
            {(() => {
              const query = searchQuery.trim().toUpperCase();
              const matchedJob = incomingJobs.find(j => j.reg.toUpperCase().includes(query) || j.model.toUpperCase().includes(query));
              if (matchedJob) {
                return (
                  <div className="p-6 bg-background border border-border hover:border-torqued-red/20 transition-all rounded-3xl flex flex-col justify-between space-y-6 max-w-sm">
                    <div className="space-y-4 text-left">
                      <span className="text-[10px] font-mono tracking-widest bg-emerald-500/10 text-emerald-400 font-extrabold px-2.5 py-1 rounded-full uppercase border border-emerald-500/10">Vehicle Found</span>
                      <h4 className="text-2xl font-black text-foreground tracking-tight">{matchedJob.reg}</h4>
                      <p className="text-sm font-bold text-foreground">{matchedJob.model}</p>
                      <p className="text-xs text-muted leading-relaxed">{matchedJob.details}</p>
                    </div>
                    <div className="pt-2">
                      <Button
                        fullWidth
                        onClick={() => {
                          setSelectedJobId(matchedJob.id);
                          setSearchQuery('');
                        }}
                        className="bg-torqued-red text-white hover:bg-red-700 font-bold text-xs"
                      >
                        View Health Report
                      </Button>
                    </div>
                  </div>
                );
              } else {
                return (
                  <div className="py-4 text-center text-muted text-sm font-medium">
                    No matching vehicles found for "{searchQuery}".
                  </div>
                );
              }
            })()}
          </div>
        )}

        {renderContent()}</>}
      </main>
      {selectedJobId && renderHealthReport()}

      {/* Cold quote: create a booking for a customer with no prior Torqued relationship */}
      {historyRego && <VehicleHistory rego={historyRego} onClose={() => setHistoryRego(null)} />}
      {showColdQuote && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-label="New quote" className="font-raleway w-full max-w-3xl bg-background border border-border rounded-3xl p-6 sm:p-8 space-y-5 max-h-[92vh] overflow-y-auto">
            {coldStep === 'details' ? (<>
            <div>
              <h3 className="font-raleway font-bold normal-case text-2xl tracking-tight text-foreground">New quote</h3>
              <p className="text-xs text-muted">Add an email to send the quote; without one it's still saved and downloadable as a PDF. If they pay online you receive the full amount — Torqued takes no commission.</p>
            </div>
            {/* Search existing customers (name / phone / rego) */}
            <div className="space-y-1">
              <input value={custSearch} onChange={e => setCustSearch(e.target.value)} placeholder="Search existing customer by name, phone or rego…"
                className="w-full bg-background border border-border rounded-lg px-3 h-10 text-sm text-foreground" />
              {custSearch.trim() && (
                <div className="max-h-32 overflow-y-auto rounded-lg border border-border divide-y divide-border">
                  {customers.filter(c => [c.name, c.email, c.phone, ...(c.regos || [])].join(' ').toLowerCase().includes(custSearch.toLowerCase().trim())).slice(0, 6).map((c, i) => (
                    <button key={i} onClick={() => { setColdForm(f => ({ ...f, customerName: c.name || '', email: c.email || '', phone: c.phone || '', rego: c.regos?.[0] || f.rego })); setCustSearch(''); }}
                      className="block w-full text-left px-3 py-2 text-xs hover:bg-card">
                      <span className="font-bold text-foreground">{c.name || c.email}</span> <span className="text-muted">{c.phone || ''} {c.regos?.length ? `· ${c.regos.join(', ')}` : ''}</span>
                    </button>
                  ))}
                  {customers.filter(c => [c.name, c.email, c.phone, ...(c.regos || [])].join(' ').toLowerCase().includes(custSearch.toLowerCase().trim())).length === 0 && <p className="px-3 py-2 text-xs text-muted italic">No match — fill the fields below to add a new customer.</p>}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {([['customerName','Customer name *'],['email','Email (to send the quote)'],['phone','Phone'],['rego','Rego'],['make','Make'],['model','Model']] as const).map(([f,l]) => (
                <input key={f} value={(coldForm as any)[f]} placeholder={l} aria-label={l}
                  onChange={e => {
                    setColdForm(c => ({ ...c, [f]: f === 'rego' ? e.target.value.toUpperCase() : e.target.value }));
                    if (f === 'rego') { setColdRegoLookedUp(false); setHistAccessState('idle'); setUnlockedHistory(null); }
                  }}
                  onBlur={f === 'rego' ? async () => {
                    const plate = coldForm.rego.trim().toUpperCase();
                    if (!plate || coldRegoLookedUp) return;
                    setColdRegoLookedUp(true);
                    try {
                      // Try Carjam first, fall back to our vehicles table
                      const cj = await fetch(`/api/rego/carjam?plate=${encodeURIComponent(plate)}`).then(r => r.ok ? r.json() : null);
                      if (cj?.make) {
                        setColdForm(c => ({ ...c, make: c.make || cj.make || '', model: c.model || cj.model || '' }));
                      } else {
                        const v = await mechanicFetch(`/api/vehicles/${encodeURIComponent(plate)}`).then(r => r.ok ? r.json() : null);
                        if (v) setColdForm(c => ({ ...c, make: c.make || v.make || '', model: c.model || v.model || '' }));
                      }
                      // Auto-fill customer name/email from most recent booking for this rego
                      if (user?.id) {
                        const custRes = await mechanicFetch(`/api/mechanic/customer-lookup?mechanicId=${encodeURIComponent(user.id)}&rego=${encodeURIComponent(plate)}`).then(r => r.ok ? r.json() : null).catch(() => null);
                        if (custRes?.customer) {
                          if (custRes.customer.customer_name && !coldForm.customerName) setColdForm(c => ({ ...c, customerName: custRes.customer.customer_name }));
                          if (custRes.customer.email && !coldForm.email) setColdForm(c => ({ ...c, email: custRes.customer.email }));
                          if (custRes.customer.customer_phone && !coldForm.phone) setColdForm(c => ({ ...c, phone: custRes.customer.customer_phone }));
                        }
                      }
                      // After vehicle details fetched, check if customer account exists
                      await checkHistoryAccess(plate);
                    } catch {}
                  } : undefined}
                  className="bg-background border border-border rounded-lg px-3 h-10 text-sm text-foreground" />
              ))}
            </div>

            {/* Service History Access Panel */}
            {histAccessState !== 'idle' && coldForm.rego && (
              <div className="rounded-xl border border-border bg-background p-4 space-y-3">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted">Customer Service History</p>

                {histAccessState === 'checking' && (
                  <p className="text-xs text-muted flex items-center gap-2">
                    <span className="inline-block w-3 h-3 border-2 border-muted border-t-foreground rounded-full animate-spin" />
                    Checking for Torqued account…
                  </p>
                )}

                {histAccessState === 'no_account' && (
                  <p className="text-xs text-muted">No Torqued account linked to this plate. You can still proceed with the quote.</p>
                )}

                {histAccessState === 'no_email' && (
                  <p className="text-xs text-amber-500">This customer has a Torqued account but no email on file. Contact support to resolve.</p>
                )}

                {histAccessState === 'needs_otp' && (
                  <div className="space-y-2">
                    <p className="text-xs text-foreground">The owner of this vehicle has a Torqued account. We'll email them a secure link to grant you 12 hours of access to their service history — no code to relay.</p>
                    <button
                      onClick={() => checkHistoryAccess(coldForm.rego)}
                      className="text-xs font-bold bg-torqued-red text-white px-4 py-2 rounded-lg hover:bg-torqued-red/80 transition-colors">
                      Email access link
                    </button>
                  </div>
                )}

                {(histAccessState === 'otp_sent' || histAccessState === 'already_sent' || histAccessState === 'entering_code') && (
                  <div className="space-y-2">
                    <p className="text-xs text-foreground">
                      {histAccessState === 'already_sent'
                        ? 'An access request has already been sent to the vehicle owner (email + their My Garage).'
                        : 'We\'ve emailed the vehicle owner a 12-hour access request with a link and a 6-digit code (also in their My Garage).'}
                      {histOtpExpiry && <span className="text-muted"> Valid until {new Date(histOtpExpiry).toLocaleString('en-NZ', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}.</span>}
                    </p>
                    <p className="text-xs text-muted">Ask them for the 6-digit code in that email:</p>
                    <div className="flex gap-2">
                      <input
                        value={histOtpInput}
                        onChange={e => setHistOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        onKeyDown={e => { if (e.key === 'Enter') unlockHistoryWithCode(); }}
                        inputMode="numeric" autoComplete="one-time-code" placeholder="123456" aria-label="6-digit code"
                        className="w-32 bg-background border border-border rounded-lg px-3 h-9 text-sm font-mono tracking-[0.3em] text-foreground focus:outline-none focus:border-torqued-red" />
                      <button
                        onClick={unlockHistoryWithCode}
                        disabled={histOtpInput.length !== 6}
                        className="text-sm font-semibold bg-torqued-red text-white px-4 h-9 rounded-lg hover:bg-torqued-red/80 disabled:opacity-50 transition-colors">
                        Unlock history
                      </button>
                    </div>
                    <p className="text-xs text-muted">
                      Approved by link or in My Garage instead? <button onClick={verifyHistOtp} className="font-semibold text-foreground underline underline-offset-2">Check access</button>
                      {' · '}<button onClick={resendHistoryRequest} className="font-semibold text-foreground underline underline-offset-2">Resend email</button>
                    </p>
                    {histAccessMsg && <p className="text-xs text-amber-500 font-bold">{histAccessMsg}</p>}
                  </div>
                )}

                {histAccessState === 'verifying' && (
                  <p className="text-xs text-muted flex items-center gap-2">
                    <span className="inline-block w-3 h-3 border-2 border-muted border-t-foreground rounded-full animate-spin" />
                    Verifying code…
                  </p>
                )}

                {histAccessState === 'prior_booking' && (
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1.5">
                    <span>✓</span> Prior booking found — loading history…
                  </p>
                )}

                {histAccessState === 'granted' && unlockedHistory && (
                  <div className="space-y-2">
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 font-bold flex items-center gap-1.5">
                      <span>✓</span> Service history unlocked
                    </p>
                    {unlockedHistory.imported.length === 0 && unlockedHistory.torquedJobs.length === 0 && (
                      <p className="text-xs text-muted italic">No service history records on file.</p>
                    )}
                    <div className="space-y-1 max-h-40 overflow-y-auto">
                      {unlockedHistory.torquedJobs.map((j: any, i: number) => (
                        <div key={`tj${i}`} className="flex justify-between text-xs text-foreground bg-card rounded px-2 py-1.5 border border-border">
                          <span className="font-medium">{(j.date || (j.created_at || '').slice(0, 10))} · {(j.service_ids || []).join(', ') || 'Torqued job'}</span>
                          <span className="text-muted shrink-0">${j.total_price || 0}</span>
                        </div>
                      ))}
                      {unlockedHistory.imported.map((h: any, i: number) => (
                        <div key={`ih${i}`} className="flex justify-between text-xs text-foreground bg-card rounded px-2 py-1.5 border border-border">
                          <span>{h.source === 'ppi' && <span className="text-[8px] bg-torqued-red/10 text-torqued-red px-1 mr-1 rounded uppercase border border-torqued-red/30 font-black">PPI</span>}{h.service_date || '—'} · {h.work_done || 'Service'}{h.provider ? ` · ${h.provider}` : ''}</span>
                          <span className="text-muted shrink-0">{h.mileage ? `${Number(h.mileage).toLocaleString()} km` : ''}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {histAccessState === 'error' && (
                  <p className="text-xs text-torqued-red">{histAccessMsg || 'Something went wrong.'}</p>
                )}
              </div>
            )}

            <PricedJobs rego={coldForm.rego} make={coldForm.make} model={coldForm.model} mechanicId={user?.id || ''}
              selected={coldJobs.map(j => j.id)}
              onToggle={job => setColdJobs(list => list.some(j => j.id === job.id) ? list.filter(j => j.id !== job.id) : [...list, job])}
              onManual={name => setColdManual(list => list.includes(name) ? list : [...list, name])} />
            {!!coldManual.length && (
              <div className="flex flex-wrap gap-1.5">
                {coldManual.map(name => (
                  <button key={name} type="button" onClick={() => setColdManual(list => list.filter(n => n !== name))} aria-label={`Remove ${name}`}
                    className="px-2.5 h-8 rounded-lg text-xs font-semibold border border-dashed border-torqued-red text-foreground inline-flex items-center gap-1.5">
                    {name} <span className="text-muted">· price by hand</span> <X size={13} />
                  </button>
                ))}
              </div>
            )}

            <textarea value={coldForm.description} onChange={e => setColdForm(c => ({ ...c, description: e.target.value }))} rows={2} placeholder="Work required / notes" className="w-full bg-background border border-border rounded-lg px-3 py-2 text-sm text-foreground resize-none" />
            <div className="flex gap-2">
              <Button variant="outline" fullWidth className="text-foreground border-border" onClick={() => { setShowColdQuote(false); setHistAccessState('idle'); setUnlockedHistory(null); setColdRegoLookedUp(false); }}>Cancel</Button>
              <Button fullWidth className="bg-torqued-red text-white" disabled={!coldForm.customerName.trim() || (!coldForm.email.trim() && !coldForm.phone.trim())} onClick={() => setColdStep('book')}>Next →</Button>
            </div>
            </>) : (() => {
              const first = coldForm.customerName.trim().split(/\s+/)[0];
              const car = [coldForm.make, coldForm.model].filter(Boolean).join(' ') || coldForm.rego || 'car';
              const work = [...coldJobs.map(j => ({ name: j.name, price: `$${j.total.toLocaleString('en-NZ')}` })), ...coldManual.map(name => ({ name, price: 'to price' }))];
              return (<>
                <div>
                  <h3 className="font-raleway font-bold normal-case text-2xl tracking-tight text-foreground">Ready to book {first}’s {car} in for service?</h3>
                  <p className="text-sm text-muted">Pick the drop-off day and time. It goes straight into My Jobs and the diary.</p>
                </div>
                {!!work.length && (
                  <ul className="rounded-xl border border-border bg-card px-3 py-2 text-sm divide-y divide-border">
                    {work.map(w => <li key={w.name} className="flex justify-between gap-3 py-1"><span className="text-foreground">{w.name}</span><span className="text-muted tabular-nums">{w.price}</span></li>)}
                  </ul>
                )}
                <BookingDatePicker mechanicId={user?.id || ''} value={coldForm.date} onChange={date => setColdForm(c => ({ ...c, date }))} />
                <div className="flex flex-col-reverse sm:flex-row gap-2">
                  <Button variant="outline" className="text-foreground border-border" disabled={coldBusy} onClick={() => setColdStep('details')}>Back</Button>
                  <Button variant="outline" className="sm:flex-1 text-foreground border-border" disabled={coldBusy} onClick={() => createColdQuote('')}>Not yet, just the quote</Button>
                  <Button className="sm:flex-1 bg-torqued-red text-white" disabled={coldBusy || !coldForm.date} onClick={() => createColdQuote(coldForm.date)}>{coldBusy ? 'Creating…' : 'Book & build quote →'}</Button>
                </div>
              </>);
            })()}
          </div>
        </div>
      )}

      {/* Quote workspace — full screen, two columns, autosaves to a draft */}
      <AnimatePresence>
        {quoteJob && (() => {
          const row = allJobRows.find((r: any) => r.id === quoteJob.id) || null;
          const isManual = !!row?.is_cold_quote;
          const ch: Channel = row ? channelOf(row) : 'online';
          const st = row ? quoteStatusOf(row) : null;
          const isJob = row ? isJobRow(row) : false;
          const pay = row ? paySummary({ ...row, quoted_price: qTotal > 0 ? qTotal : row.quoted_price }) : null;
          const quoteEmail = quoteJob.email || quoteJob.customerEmail || '';
          const custName = quoteJob.customerName && quoteJob.customerName !== quoteJob.reg ? quoteJob.customerName : '';
          const vehicle = quoteJob.vehicleLabel && quoteJob.vehicleLabel !== quoteJob.reg ? quoteJob.vehicleLabel : [quoteJob.year, quoteJob.make, quoteJob.vehicleModel].filter(Boolean).join(' ');
          const items = qItemsNow;
          const note = [
            ...qParts.filter(p=>p.name).map(p=>`${p.name} x${p.qty} — $${(p.qty*p.unitPrice).toFixed(2)}`),
            `Labour: ${qLabourHours}h × $${qLabourRate} = $${qLabourTotal.toFixed(2)}`,
            ...qOther.filter(o=>o.name).map(o=>`${o.name} — $${o.amount.toFixed(2)}`),
            qShopFee>0?`Workshop fee — $${qShopFee.toFixed(2)}`:'',
            qDiscount>0?`Discount: -$${qDiscount.toFixed(2)}`:'',
            qNotes.trim()?`\nNotes: ${qNotes.trim()}`:''
          ].filter(Boolean).join('\n');
          const settle = () => { clearTimeout(qDraftTimer.current); qBaselineRef.current = qSnapshot; };
          const goToQuotes = () => { setQuoteJob(null); setActiveTab('quotes'); };
          const persistNow = async () => {
            settle();
            const d = await mpost('/api/mechanic/save-quote', { bookingId: quoteJob.id, total: qTotal, note, items });
            if (d.row) upsertRow(d.row); else applyQuoteResult(quoteJob.id, d.quoteItems, qTotal);
            return d;
          };
          // Save only — no email. Walk-ins without email, or handing over a printed copy.
          const saveOnly = async (thenDownload: boolean) => {
            setQSending(true);
            try {
              await persistNow();
              if (thenDownload) downloadBase64Pdf(await buildQuotePdf(quoteJob), `Torqued-Quote-${String(quoteJob.id).toUpperCase()}.pdf`);
              goToQuotes();
            } catch (e: any) { alert(e?.message || 'Could not save the quote. Check your connection and try again.'); }
            finally { setQSending(false); }
          };
          const emailQuote = async () => {
            setQSending(true);
            try {
              settle();
              const pdfBase64 = await buildQuotePdf(quoteJob);
              const r = await mechanicFetch('/api/mechanic/send-quote-pdf', {
                method: 'POST', headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ bookingId: quoteJob.id, total: qTotal, note, customerName: quoteJob.customerName, pdfBase64, items }),
              });
              const d = await r.json().catch(() => ({}));
              if (!r.ok) { alert(d.error || 'Could not save the quote.'); return; }
              applyQuoteResult(quoteJob.id, d.quoteItems, qTotal);
              if (d.emailed) {
                if (!isJob) {
                  mechanicFetch('/api/mechanic/update-job-status', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ bookingId: quoteJob.id, status: 'quoted' }) }).catch(() => {});
                  patchRow(quoteJob.id, { status: 'quoted' });
                }
                goToQuotes();
              } else {
                alert(`Quote saved, but it was NOT emailed.\n\n${d.reason || ''}\n\nIt's under Quotes, where you can download the PDF or try emailing again.`);
                goToQuotes();
              }
            } catch { alert('Could not generate the quote. Check your connection and try again.'); }
            finally { setQSending(false); }
          };
          const saveSettings = async (patch: Record<string, any>) => {
            if (!row) return;
            try { const d = await mpost('/api/mechanic/quote-settings', { bookingId: row.id, ...patch }); if (d.row) upsertRow(d.row); }
            catch (e: any) { alert(e?.message || 'Could not save that setting.'); }
          };
          const addToCalendar = async () => {
            if (!row || !qSchedule) return;
            setQSending(true);
            try { const d = await mpost('/api/mechanic/schedule-quote', { bookingId: row.id, date: qSchedule }); if (d.row) upsertRow(d.row); }
            catch (e: any) { alert(e?.message || 'Could not add it to the calendar.'); }
            finally { setQSending(false); }
          };
          const fmtWhen = (d: any) => d ? new Date(d).toLocaleString('en-NZ', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '';
          const cust = row ? customerForRow(row) : null;
          const custRows = cust ? rowsForCustomer(cust) : [];
          const custTx = transactionsFor(custRows);
          const custPaid = paidBy(custTx, cust);
          const draftText = qDraftState.status === 'saving' ? 'Saving draft…'
            : qDraftState.status === 'saved' ? `Draft saved ${qDraftState.at ? new Date(qDraftState.at).toLocaleTimeString('en-NZ', { hour: 'numeric', minute: '2-digit' }) : ''}`
            : qDraftState.status === 'error' ? 'Autosave failed — your changes are still here'
            : 'Autosaves as you type';
          const sumRow = (label: string, val: string, cls = 'text-muted') => (
            <div className={cn('flex justify-between gap-3 text-sm', cls)}><span>{label}</span><span className="tabular-nums">{val}</span></div>
          );
          return (
            <motion.div key="quote-workspace" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-[120] flex bg-black/70 backdrop-blur-sm p-0 sm:p-4 lg:p-6">
              <motion.div initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 16, opacity: 0 }}
                role="dialog" aria-modal="true" aria-label="Quote"
                className="font-raleway w-full max-w-[1440px] mx-auto bg-background border border-border sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
                {/* Header */}
                <div className="flex items-center gap-3 px-4 sm:px-6 py-4 border-b border-border">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-xl sm:text-2xl tracking-tight">Quote</h3>
                      {quoteJob.reg && <span className="torqued-badge text-[10px]">{quoteJob.reg}</span>}
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-muted"><span className={cn('w-2 h-2 rounded-full', CHANNEL_META[ch].dot)} />{CHANNEL_META[ch].label}</span>
                      {st && <span className={cn('text-[11px] font-semibold px-2 py-0.5 rounded-md border', QUOTE_STATUS_META[st].cls)}>{QUOTE_STATUS_META[st].label}</span>}
                    </div>
                    <p className="text-sm text-muted truncate">{[custName, vehicle].filter(Boolean).join(' · ') || quoteJob.model}</p>
                  </div>
                  <p className={cn('text-xs hidden sm:block', qDraftState.status === 'error' ? 'text-torqued-red font-semibold' : 'text-muted')} aria-live="polite">{draftText}</p>
                  <button onClick={closeQuoteEditor} aria-label="Close quote" className="w-10 h-10 rounded-xl hover:bg-card flex items-center justify-center text-muted hover:text-foreground shrink-0"><X size={20} /></button>
                </div>

                <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_400px] overflow-y-auto lg:overflow-hidden">
                  {/* Line items */}
                  <div className="lg:overflow-y-auto p-4 sm:p-6 space-y-4">
                    <p className="text-xs text-muted sm:hidden" aria-live="polite">{draftText}</p>
                    {qDraftState.restored && (
                      <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 px-4 py-3 text-sm text-foreground">
                        Restored your unsaved draft from {new Date(qDraftState.restored).toLocaleString('en-NZ', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}. Save or email it when it's ready.
                      </div>
                    )}
                    {row?.description && (
                      <div className={UI_CARD}>
                        <p className={UI_LABEL}>Work requested</p>
                        <p className="text-sm text-foreground">{String(row.description).replace(/^\[EV Quote Request\]\s*/, '')}</p>
                      </div>
                    )}

                    <section className={UI_CARD} aria-label="Priced jobs">
                      <PricedJobs rego={quoteJob.rego || quoteJob.reg || row?.vehicle_rego} make={row?.vehicle_make} model={row?.vehicle_model} mechanicId={user?.id || ''}
                        selected={qParts.filter(p => p.job).map(p => p.job!)} onToggle={togglePricedJob} onManual={name => addManualLines([name])} />
                    </section>

                    <section className={UI_CARD} aria-label="Parts">
                      <div className="flex items-center justify-between gap-3 flex-wrap">
                        <h4 className={UI_HEAD}>Parts</h4>
                        <div className="flex items-center gap-2 flex-wrap">
                          {parts.length > 0 && (
                            <select aria-label="Add a part from inventory" onChange={e => {
                              const inv = parts.find(p => p.id === e.target.value);
                              if (inv) setQParts([...qParts.filter(p => p.name), { name: inv.name, qty: 1, unitPrice: inv.unitPrice }]);
                              e.target.value = '';
                            }} className="bg-background border border-border rounded-xl px-3 h-10 text-sm text-foreground max-w-[280px]">
                              <option value="">+ From inventory…</option>
                              {parts.map(p => <option key={p.id} value={p.id}>{p.name} — ${p.unitPrice} ({p.quantity} in stock)</option>)}
                            </select>
                          )}
                          <button onClick={() => setQParts([...qParts, { name: '', qty: 1, unitPrice: 0 }])} className="h-10 px-3 rounded-xl border border-border text-sm font-semibold text-torqued-red hover:bg-torqued-red/5 inline-flex items-center gap-1"><Plus size={15} /> Add part</button>
                        </div>
                      </div>
                      <div className="hidden sm:grid grid-cols-[minmax(0,1fr)_76px_120px_110px_84px] gap-2 px-1 text-xs font-semibold uppercase tracking-wide text-muted">
                        <span>Part</span><span>Qty</span><span>Unit price</span><span className="text-right">Line total</span><span />
                      </div>
                      {qParts.length === 0 && <p className="text-sm text-muted">No parts yet.</p>}
                      {qParts.map((p, i) => {
                        const stk = stockFor(p.name);
                        const needed = p.qty || 0;
                        const inStock = stk != null && stk >= needed && needed > 0;
                        return (
                          <div key={i} className="space-y-1">
                            <div className="grid grid-cols-[minmax(0,1fr)_64px_96px_auto] sm:grid-cols-[minmax(0,1fr)_76px_120px_110px_84px] gap-2 items-center">
                              <input aria-label={`Part ${i + 1} name`} value={p.name} onChange={e => { const n=[...qParts]; n[i]={...p,name:e.target.value}; setQParts(n); }} placeholder="Part name" className={UI_INPUT} />
                              <DecimalInput aria-label={`Part ${i + 1} quantity`} value={p.qty || 0} onValue={qty => { const n=[...qParts]; n[i]={...p,qty}; setQParts(n); }} placeholder="Qty" className={UI_INPUT} />
                              <input aria-label={`Part ${i + 1} unit price`} type="number" min={0} step="0.01" value={p.unitPrice||''} onChange={e => { const n=[...qParts]; n[i]={...p,unitPrice:parseFloat(e.target.value)||0}; setQParts(n); }} placeholder="$ each" className={UI_INPUT} />
                              <span className="hidden sm:block text-right text-sm font-semibold tabular-nums">{formatCurrency((p.qty || 0) * (p.unitPrice || 0))}</span>
                              <div className="flex items-center justify-end gap-1">
                                {!p.job && <button onClick={() => aiLookupPart(i)} disabled={partLookupBusy===i} title="Look up price (NZ suppliers)" aria-label="Look up price with AI" className="h-10 px-2.5 rounded-lg text-xs font-bold text-torqued-red hover:bg-torqued-red/5">{partLookupBusy===i?'…':'AI'}</button>}
                                <button onClick={() => setQParts(qParts.filter((_,j)=>j!==i))} aria-label="Remove part" className="h-10 w-10 rounded-lg flex items-center justify-center text-muted hover:text-torqued-red hover:bg-torqued-red/5"><Trash2 size={16} /></button>
                              </div>
                            </div>
                            {p.job && !!p.lines?.length && <p className="pl-1 text-xs text-muted">Includes {p.lines.map(l => l.label).join(', ')}</p>}
                            {p.name.trim() && !p.job && (
                              <div className="flex items-center gap-2 pl-1 text-xs">
                                {inStock
                                  ? <span className="font-semibold text-emerald-600">✓ In stock ({stk})</span>
                                  : <><span className="font-semibold text-amber-600">To order{stk ? ` (only ${stk} in stock)` : ''}</span>
                                      {partsToOrder.some(po => po.name.trim().toLowerCase() === p.name.trim().toLowerCase())
                                        ? <span className="font-semibold text-emerald-600 inline-flex items-center gap-1"><CheckCircle2 size={12} /> On the order list</span>
                                        : <button onClick={() => savePartsToOrder([...partsToOrder, { id: Math.random().toString(36).slice(2), name: p.name, qty: Math.ceil(needed) || 1, forRego: quoteJob?.reg }])} className="font-semibold text-torqued-red underline underline-offset-2">+ add to order list</button>}</>}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </section>

                    <section className={UI_CARD} aria-label="Labour">
                      <h4 className={UI_HEAD}>Labour</h4>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                        <div><label htmlFor="q-hours" className={UI_LABEL}>Hours</label><input id="q-hours" type="number" min={0} step="0.25" value={qLabourHours||''} onChange={e=>setQLabourHours(parseFloat(e.target.value)||0)} className={UI_INPUT} /></div>
                        <div><label htmlFor="q-rate" className={UI_LABEL}>Rate ($/hr)</label><input id="q-rate" type="number" min={0} value={qLabourRate||''} onChange={e=>setQLabourRate(parseFloat(e.target.value)||0)} className={UI_INPUT} /></div>
                        <div className="col-span-2 sm:col-span-1"><p className={UI_LABEL}>Labour total</p><p className="h-11 flex items-center text-base font-bold tabular-nums">{formatCurrency(qLabourTotal)}</p></div>
                      </div>
                    </section>

                    <section className={UI_CARD} aria-label="Other costs">
                      <div className="flex items-center justify-between gap-3">
                        <h4 className={UI_HEAD}>Other costs</h4>
                        <button onClick={() => setQOther([...qOther, { name: '', amount: 0 }])} className="h-10 px-3 rounded-xl border border-border text-sm font-semibold text-torqued-red hover:bg-torqued-red/5 inline-flex items-center gap-1"><Plus size={15} /> Add cost</button>
                      </div>
                      {qOther.length === 0 && <p className="text-sm text-muted">Disposal fees, sublet work, freight — anything else.</p>}
                      {qOther.map((o, i) => (
                        <div key={i} className="grid grid-cols-[minmax(0,1fr)_120px_40px] gap-2 items-center">
                          <input aria-label={`Cost ${i + 1} description`} value={o.name} onChange={e => { const n=[...qOther]; n[i]={...o,name:e.target.value}; setQOther(n); }} placeholder="e.g. Disposal fee" className={UI_INPUT} />
                          <input aria-label={`Cost ${i + 1} amount`} type="number" min={0} step="0.01" value={o.amount||''} onChange={e => { const n=[...qOther]; n[i]={...o,amount:parseFloat(e.target.value)||0}; setQOther(n); }} placeholder="$" className={UI_INPUT} />
                          <button onClick={() => setQOther(qOther.filter((_,j)=>j!==i))} aria-label="Remove cost" className="h-10 w-10 rounded-lg flex items-center justify-center text-muted hover:text-torqued-red hover:bg-torqued-red/5"><Trash2 size={16} /></button>
                        </div>
                      ))}
                    </section>

                    <section className={UI_CARD} aria-label="Fees, discount and timing">
                      <h4 className={UI_HEAD}>Fees, discount & timing</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div><label htmlFor="q-fee" className={UI_LABEL}>Workshop fee ($)</label><input id="q-fee" type="number" min={0} step="0.01" value={qShopFee||''} onChange={e=>setQShopFee(parseFloat(e.target.value)||0)} className={UI_INPUT} /><p className="text-xs text-muted mt-1">Freight, sundries & consumables</p></div>
                        <div><label htmlFor="q-discount" className={UI_LABEL}>Discount ($)</label><input id="q-discount" type="number" min={0} step="0.01" value={qDiscount||''} onChange={e=>setQDiscount(parseFloat(e.target.value)||0)} className={UI_INPUT} /></div>
                        <div><label htmlFor="q-lead" className={UI_LABEL}>Parts lead time (business days)</label><input id="q-lead" type="number" min={0} max={30} value={qLeadTimeDays||''} onChange={e=>setQLeadTimeDays(Math.max(0,parseInt(e.target.value)||0))} placeholder="0" className={UI_INPUT} />
                          {qLeadTimeDays > 0 && <p className="text-xs text-amber-600 mt-1">Earliest drop-off: {qLeadTimeDays} business day{qLeadTimeDays!==1?'s':''} from now</p>}</div>
                      </div>
                    </section>

                    <section className={UI_CARD} aria-label="Notes for the customer">
                      <label htmlFor="q-notes" className={UI_HEAD}>Notes for the customer</label>
                      <textarea id="q-notes" value={qNotes} onChange={e=>setQNotes(e.target.value)} rows={5} placeholder="E.g. Found worn front pads; recommend replacing rear discs within 6 months." className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground resize-y focus:outline-none focus:border-torqued-red" />
                    </section>
                  </div>

                  {/* Summary, actions, booking, payment, customer */}
                  <aside className="lg:overflow-y-auto border-t lg:border-t-0 lg:border-l border-border bg-card/40 p-4 sm:p-6 space-y-4">
                    <section className={UI_CARD} aria-label="Summary">
                      <h4 className={UI_HEAD}>Summary</h4>
                      {sumRow('Parts', formatCurrency(qPartsTotal))}
                      {sumRow(`Labour (${qLabourHours}h × ${formatCurrency(qLabourRate)})`, formatCurrency(qLabourTotal))}
                      {qOtherTotal > 0 && sumRow('Other costs', formatCurrency(qOtherTotal))}
                      {qShopFee > 0 && sumRow('Workshop fee', formatCurrency(qShopFee))}
                      {qDiscount > 0 && sumRow('Discount', `−${formatCurrency(qDiscount)}`, 'text-emerald-600')}
                      <div className="flex justify-between items-baseline gap-3 pt-3 border-t border-border">
                        <span className="text-base font-bold">Total <span className="text-xs font-semibold text-muted">GST incl.</span></span>
                        <span className="text-2xl font-bold text-torqued-red tabular-nums">{formatCurrency(qTotal)}</span>
                      </div>
                      {pay && !pay.online && pay.paid > 0 && (<>
                        {sumRow('Paid to date', formatCurrency(pay.paid), 'text-emerald-600')}
                        {sumRow('Balance', formatCurrency(pay.balance), pay.balance > 0 ? 'text-foreground font-semibold' : 'text-emerald-600')}
                      </>)}
                    </section>

                    <div className="space-y-2">
                      <Button fullWidth disabled={qSending || !quoteEmail} className="bg-torqued-red text-white" onClick={emailQuote}>
                        {qSending ? 'Working…' : quoteEmail ? `Email quote PDF — ${formatCurrency(qTotal)}` : 'No email on file — save or download'}
                      </Button>
                      <div className="grid grid-cols-2 gap-2">
                        <Button variant="outline" disabled={qSending} className="border-border text-foreground px-3" onClick={() => saveOnly(false)}>Save quote</Button>
                        <Button variant="outline" disabled={qSending} className="border-border text-foreground px-3" onClick={() => saveOnly(true)}>Save & PDF</Button>
                      </div>
                      <p className="text-xs text-muted text-center">Drafts autosave. Every quote is kept under Quotes, even if the email fails.</p>
                    </div>

                    {isManual && row && (
                      <section className={UI_CARD} aria-label="Book it in">
                        <h4 className={UI_HEAD}>Book it in</h4>
                        <p className="text-sm text-muted">{isJob
                          ? <>Booked for <strong className="text-foreground">{fmtWhen(row.date)}</strong>{row.quote_items?.meta?.bookedBy === 'customer' ? ' by the customer' : ''} — it's in My Jobs and the diary.</>
                          : "When the customer says yes, add it to the calendar — it moves to My Jobs and the diary."}</p>
                        <div><label htmlFor="q-when" className={UI_LABEL}>Drop-off date & time</label><input id="q-when" type="datetime-local" value={qSchedule} onChange={e => setQSchedule(e.target.value)} className={UI_INPUT} /></div>
                        <Button fullWidth variant="outline" disabled={qSending || !qSchedule} className="border-border text-foreground" onClick={addToCalendar}>{isJob ? 'Update booking time' : 'Add to calendar'}</Button>
                        {!isJob && pay && pay.depositOutstanding > 0 && <p className="text-xs font-semibold text-amber-600">No deposit yet — it'll be flagged in My Jobs until it's paid.</p>}
                      </section>
                    )}

                    {isManual && row && (() => {
                      const bt = row.quote_items?.meta?.billTo || null;
                      const accounts = customers.filter((c: any) => c.account).map((c: any) => c.account);
                      const who = billToWho(bt);
                      const share = bt ? (Number(bt.amount) > 0 ? Math.min(Number(bt.amount), qTotal) : qTotal) : 0;
                      const owingElsewhere = bt?.accountId ? accountOwing(bt.accountId, row.id) : 0;
                      const over = bt && bt.creditLimit != null ? r2(owingElsewhere + share - Number(bt.creditLimit)) : 0;
                      const f = btForm;
                      const setF = (patch: Partial<typeof BT_BLANK>) => setBtForm(prev => ({ ...prev, ...patch }));
                      const isNewAcct = !f.accountId;
                      const shareFields = (
                        <div className="grid grid-cols-2 gap-2">
                          <div><label htmlFor="bt-amt" className={UI_LABEL}>They pay ($)</label>
                            <input id="bt-amt" type="number" min={0} step="0.01" value={f.amount} onChange={e => setF({ amount: e.target.value })} placeholder={`All — ${formatCurrency(qTotal)}`} className={UI_INPUT} /></div>
                          <div><label htmlFor="bt-ref" className={UI_LABEL}>Claim / PO no.</label>
                            <input id="bt-ref" value={f.reference} onChange={e => setF({ reference: e.target.value })} placeholder="Optional" className={UI_INPUT} /></div>
                        </div>
                      );
                      return (
                        <section className={UI_CARD} aria-label="Bill to">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className={UI_HEAD}>Bill to</h4>
                            {bt && !btOpen && <button type="button" className="text-xs font-semibold text-muted hover:text-foreground underline underline-offset-2" onClick={() => { setBtForm({ ...BT_BLANK, accountId: bt.accountId || '', amount: bt.amount != null ? String(bt.amount) : '', reference: bt.reference || '' }); setBtOpen(true); }}>Change</button>}
                          </div>
                          {bt && !btOpen ? (
                            <div className="space-y-3 text-sm">
                              <div className="space-y-0.5">
                                <p className="font-bold text-foreground">{who}</p>
                                {bt.legalName && bt.company && bt.legalName !== bt.company && <p className="text-xs text-muted">{bt.legalName}</p>}
                                {bt.name && bt.name !== who && <p className="text-muted">Attn: {bt.name}</p>}
                                {bt.address && <p className="text-muted whitespace-pre-line">{bt.address}</p>}
                                {bt.email && <p className="text-muted truncate">{bt.email}</p>}
                                {bt.nzbn && <p className="text-xs text-muted">NZBN {bt.nzbn}</p>}
                              </div>
                              <div className="rounded-xl bg-background border border-border p-3 space-y-1.5">
                                {sumRow(`${who} pays${bt.reference ? ` · ${bt.reference}` : ''}`, formatCurrency(share))}
                                {sumRow('Customer pays', formatCurrency(Math.max(0, qTotal - share)))}
                                <p className="text-xs text-muted">{bt.termsLabel}{bt.manualTerms ? ` · ${bt.manualTerms}` : ''}</p>
                              </div>
                              {over > 0 && <p className="text-xs font-semibold text-torqued-red">This takes {who} {formatCurrency(over)} over their {formatCurrency(Number(bt.creditLimit))} credit limit.</p>}
                              <div className="flex gap-2 flex-wrap">
                                <button type="button" className={actCls('plain')} onClick={() => { const c = customers.find((x: any) => x.account?.id === bt.accountId); if (c) openEditCustomer(c); }}>Account & terms</button>
                                <button type="button" className={actCls('muted')} disabled={btBusy} onClick={() => saveBillTo(row, { remove: true })}>Remove</button>
                              </div>
                            </div>
                          ) : btOpen ? (
                            <div className="space-y-3">
                              {accounts.length > 0 && (
                                <div><label htmlFor="bt-acct" className={UI_LABEL}>Account</label>
                                  <select id="bt-acct" value={f.accountId} onChange={e => setF({ accountId: e.target.value })} className={UI_INPUT}>
                                    <option value="">+ New customer / business</option>
                                    {accounts.map((a: any) => <option key={a.id} value={a.id}>{a.company || a.legal_name || a.name}{a.payment_terms === 'claim' ? ' · insurance' : a.payment_terms !== 'cash' ? ' · on account' : ''}</option>)}
                                  </select>
                                </div>
                              )}
                              {isNewAcct && (<>
                                <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Bill-to type">
                                  {([['business', 'Business / insurer'], ['individual', 'Individual']] as const).map(([v, l]) => (
                                    <button key={v} type="button" role="radio" aria-checked={f.type === v} onClick={() => setF({ type: v })}
                                      className={cn('h-10 rounded-xl border text-sm font-semibold transition-colors', f.type === v ? 'border-torqued-red bg-torqued-red/5 text-foreground' : 'border-border text-muted hover:text-foreground')}>{l}</button>
                                  ))}
                                </div>
                                {f.type === 'business' ? (<>
                                  <input aria-label="Legal name" value={f.legalName} onChange={e => setF({ legalName: e.target.value })} placeholder="Legal name" className={UI_INPUT} />
                                  <input aria-label="Trading name" value={f.company} onChange={e => setF({ company: e.target.value })} placeholder="Trading name" className={UI_INPUT} />
                                  <input aria-label="Contact person" value={f.name} onChange={e => setF({ name: e.target.value })} placeholder="Contact person" className={UI_INPUT} />
                                  <input aria-label="NZBN" inputMode="numeric" value={f.nzbn} onChange={e => setF({ nzbn: e.target.value })} placeholder="NZBN (optional)" className={UI_INPUT} />
                                </>) : (
                                  <input aria-label="Name" value={f.name} onChange={e => setF({ name: e.target.value })} placeholder="Name" className={UI_INPUT} />
                                )}
                                <input aria-label="Invoice email" type="email" value={f.email} onChange={e => setF({ email: e.target.value })} placeholder="Invoice email" className={UI_INPUT} />
                                <input aria-label="Phone" value={f.phone} onChange={e => setF({ phone: e.target.value })} placeholder="Phone (optional)" className={UI_INPUT} />
                                <textarea aria-label="Bill-to address" rows={3} value={f.address} onChange={e => setF({ address: e.target.value })} placeholder={'Bill-to address\nStreet, Suburb, City'} className={cn(UI_INPUT, 'h-auto py-2.5')} />
                              </>)}
                              {shareFields}
                              <p className="text-xs text-muted">Leave "They pay" blank to bill the whole job. The customer pays the rest — e.g. the insurance excess.</p>
                              <div className="grid grid-cols-2 gap-2">
                                <button type="button" className={cn(actCls('plain'), 'justify-center')} disabled={btBusy} onClick={() => setBtOpen(false)}>Cancel</button>
                                <button type="button" className={cn(actCls('primary'), 'justify-center')} disabled={btBusy}
                                  onClick={() => saveBillTo(row, isNewAcct
                                    ? { billTo: { type: f.type, legalName: f.legalName, company: f.company, name: f.name, email: f.email, phone: f.phone, nzbn: f.nzbn, address: f.address }, amount: f.amount, reference: f.reference }
                                    : { accountId: f.accountId, amount: f.amount, reference: f.reference })}>{btBusy ? 'Saving…' : 'Save bill-to'}</button>
                              </div>
                            </div>
                          ) : (
                            <>
                              <p className="text-sm text-muted">Optional — invoice a business, insurer or someone other than the driver, for all or part of the job. Saving creates a customer account.</p>
                              <button type="button" className={actCls('plain')} onClick={() => { setBtForm(BT_BLANK); setBtOpen(true); }}>+ Add bill-to</button>
                            </>
                          )}
                        </section>
                      );
                    })()}

                    {isManual && row && pay && (
                      <section className={UI_CARD} aria-label="Payment">
                        <h4 className={UI_HEAD}>Payment</h4>
                        <div>
                          <label htmlFor="q-terms" className={UI_LABEL}>Before work starts</label>
                          <select id="q-terms" value={qTerms.require} onChange={e => { const t = { ...qTerms, require: e.target.value }; setQTerms(t); saveSettings({ paymentTerms: t }); }} className={UI_INPUT}>
                            {Object.entries(PAY_REQ_LABEL).filter(([v]) => v !== 'on_account' || !!row.quote_items?.meta?.billTo).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                          </select>
                        </div>
                        {qTerms.require === 'deposit' && (
                          <div>
                            <label htmlFor="q-deposit" className={UI_LABEL}>Minimum deposit ($)</label>
                            <div className="flex gap-2">
                              <input id="q-deposit" type="number" min={0} step="0.01" value={qTerms.depositAmount || ''} onChange={e => setQTerms(t => ({ ...t, depositAmount: parseFloat(e.target.value) || 0 }))} onBlur={() => saveSettings({ paymentTerms: qTerms })} className={UI_INPUT} />
                              {[25, 50].map(pct => (
                                <button key={pct} type="button" disabled={!(qTotal > 0)} onClick={() => { const t = { ...qTerms, depositAmount: r2(qTotal * pct / 100) }; setQTerms(t); saveSettings({ paymentTerms: t }); }}
                                  className="h-11 px-3 rounded-xl border border-border text-sm font-semibold hover:bg-background shrink-0 disabled:opacity-40">{pct}%</button>
                              ))}
                            </div>
                          </div>
                        )}
                        <div>
                          <p className={UI_LABEL}>How they'll pay</p>
                          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="How the customer will pay">
                            {([['torqued', 'Invoice with Torqued', 'Pay link · card, Afterpay, Klarna'], ['manual', 'Manual payment', 'Cash, EFTPOS or internal']] as const).map(([v, l, sub]) => (
                              <button key={v} type="button" role="radio" aria-checked={qBilling === v} onClick={() => { setQBilling(v); saveSettings({ billing: v }); }}
                                className={cn('text-left rounded-xl border p-3 transition-colors', qBilling === v ? 'border-torqued-red bg-torqued-red/5' : 'border-border hover:bg-background')}>
                                <span className="block text-sm font-bold">{l}</span><span className="block text-xs text-muted mt-0.5">{sub}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                        <label className="flex items-start gap-3 text-sm cursor-pointer">
                          <input type="checkbox" checked={qAllowOnline} onChange={e => { setQAllowOnline(e.target.checked); saveSettings({ allowOnlineBooking: e.target.checked }); }} className="mt-0.5 w-4 h-4 accent-[#FF1800] shrink-0" />
                          <span>Let the customer pick a date and book from their quote link
                            <span className="block text-xs text-muted">Their chosen time goes straight into your diary and My Jobs.{qTerms.require === 'deposit' ? ' They pay the deposit to confirm.' : qTerms.require === 'full_before' ? ' They pay in full to confirm.' : ''}</span></span>
                        </label>
                        <div className="rounded-xl bg-background border border-border p-3 space-y-1.5">
                          {sumRow('Paid to date', formatCurrency(pay.paid))}
                          {sumRow('Balance', formatCurrency(pay.balance), pay.balance > 0 ? 'text-foreground font-semibold' : 'text-emerald-600')}
                          {pay.depositOutstanding > 0 && <p className="text-xs font-semibold text-amber-600">Deposit of {formatCurrency(pay.depositOutstanding)} still to collect before work starts.</p>}
                          {pay.ledger.length > 0 && <ul className="divide-y divide-border border-t border-border mt-2">{pay.ledger.map((x: any) => renderLedgerItem(row, x))}</ul>}
                        </div>
                        <Button size="sm" variant="outline" fullWidth className="border-border text-foreground" onClick={() => openPayModal({ ...row, quoted_price: qTotal > 0 ? qTotal : row.quoted_price }, pay.depositOutstanding > 0 ? 'deposit' : 'credit')}>+ Deposit / credit</Button>
                      </section>
                    )}

                    {!isManual && row && (
                      <section className={UI_CARD} aria-label="Payment">
                        <h4 className={UI_HEAD}>Payment</h4>
                        <p className="text-sm text-muted">{row.payment_status === 'confirmed' ? `Paid online via Torqued — ${formatCurrency(parseFloat(row.total_price) || 0)}.` : 'The customer pays online through Torqued when they accept the quote.'}</p>
                      </section>
                    )}

                    {cust && (
                      <section className={UI_CARD} aria-label="Customer">
                        <h4 className={UI_HEAD}>Customer</h4>
                        <div className="text-sm space-y-0.5">
                          <p className="font-bold text-foreground">{cust.name || '—'}</p>
                          {cust.phone && <p><a href={`tel:${cust.phone}`} className="text-muted hover:text-foreground">{cust.phone}</a></p>}
                          {cust.email && <p className="text-muted truncate">{cust.email}</p>}
                        </div>
                        <p className="text-xs text-muted">{custRows.length} quote{custRows.length === 1 ? '' : 's'} & job{custRows.length === 1 ? '' : 's'} with you · {formatCurrency(custPaid)} paid to date</p>
                        {custTx.length > 0 && <ul className="divide-y divide-border">{custTx.slice(0, 3).map((x: any) => renderLedgerItem(x.row, x))}</ul>}
                        <Button size="sm" variant="outline" fullWidth className="border-border text-foreground" onClick={() => setCustPanel(cust)}>Transactions & credit</Button>
                      </section>
                    )}
                  </aside>
                </div>
              </motion.div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {pdfReady && (
        <div role="status" className="font-raleway fixed bottom-4 left-1/2 -translate-x-1/2 z-[300] flex items-center gap-4 bg-card backdrop-blur-xl border border-border rounded-2xl shadow-2xl px-5 py-3 text-sm max-w-[94vw]">
          <span className="text-foreground truncate">{pdfReady.filename} is ready.</span>
          <a href={pdfReady.url} target="_blank" rel="noreferrer" className="font-bold text-torqued-red whitespace-nowrap">Open</a>
          <a href={pdfReady.url} download={pdfReady.filename} className="font-bold text-torqued-red whitespace-nowrap">Save</a>
          <button type="button" aria-label="Dismiss" className="text-muted hover:text-foreground" onClick={() => setPdfReady(null)}><X size={16} /></button>
        </div>
      )}

      {/* Customer profile — transaction history, deposits & credit */}
      {custPanel && (() => {
        const same = (x: any) => (!!custPanel.email && String(x.email || '').toLowerCase() === String(custPanel.email).toLowerCase()) || (!!custPanel.phone && x.phone === custPanel.phone);
        const c = custPanel.account ? custPanel : { ...custPanel, account: customers.find(x => x.account && same(x))?.account };
        const rows = rowsForCustomer(c).sort((x: any, y: any) => new Date(y.created_at || 0).getTime() - new Date(x.created_at || 0).getTime());
        const tx = transactionsFor(rows);
        const paidTotal = paidBy(tx, c);
        const owing = rows.filter(isJobRow).reduce((t: number, r: any) => t + owedBy(r, c), 0);
        return (
          <div className="fixed inset-0 z-[150] flex bg-black/70 backdrop-blur-sm p-0 sm:p-4 lg:p-8" onClick={() => setCustPanel(null)}>
            <div role="dialog" aria-modal="true" aria-label="Customer transactions" onClick={e => e.stopPropagation()}
              className="font-raleway w-full max-w-5xl mx-auto bg-background border border-border sm:rounded-3xl shadow-2xl flex flex-col overflow-hidden">
              <div className="flex items-start gap-3 px-4 sm:px-6 py-4 border-b border-border">
                <div className="min-w-0 flex-1">
                  <h3 className="text-xl sm:text-2xl tracking-tight">{c.name || c.email || c.phone || 'Customer'}</h3>
                  <p className="text-sm text-muted truncate">{[c.phone, c.email, ...(c.regos || [])].filter(Boolean).join(' · ')}</p>
                </div>
                <div className="flex gap-2 shrink-0 flex-wrap justify-end">
                  <Button size="sm" variant="outline" className="border-border text-foreground" onClick={() => { setCustPanel(null); setColdForm({ customerName: c.name || '', email: c.email || '', phone: c.phone || '', rego: c.regos?.[0] || '', make: '', model: '', description: '', date: '' }); setShowColdQuote(true); }}>New quote</Button>
                  <button onClick={() => setCustPanel(null)} aria-label="Close" className="w-9 h-9 rounded-xl hover:bg-card flex items-center justify-center text-muted hover:text-foreground"><X size={20} /></button>
                </div>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 space-y-6">
                <div key={c.account?.id || c.email || c.phone || c.name}><AccountPanel customer={c} jobs={{ paid: paidTotal, owing }}
                  onAccount={account => { setCustPanel({ ...c, account }); reloadCustomers(); }} /></div>
                <section className="space-y-2">
                  <h4 className={UI_HEAD}>Quotes & jobs</h4>
                  {rows.length === 0 && <p className="text-sm text-muted">No quotes or jobs yet.</p>}
                  {rows.map((r: any) => {
                    const ps = paySummary(r); const job = isJobRow(r); const st = quoteStatusOf(r);
                    return (
                      <div key={r.id} className="rounded-2xl border border-border bg-card p-3 sm:p-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap text-xs">
                            {r.vehicle_rego && <span className="torqued-badge text-[10px]">{r.vehicle_rego}</span>}
                            <span className="inline-flex items-center gap-1 font-semibold text-muted"><span className={cn('w-2 h-2 rounded-full', CHANNEL_META[channelOf(r)].dot)} />{CHANNEL_META[channelOf(r)].label}</span>
                            <span className={cn('font-semibold px-2 py-0.5 rounded-md border', job ? (r.status === 'completed' ? 'bg-foreground/5 text-muted border-border' : 'bg-violet-500/15 text-violet-600 border-violet-500/30') : QUOTE_STATUS_META[st].cls)}>{job ? (r.status === 'completed' ? 'Job · done' : 'Job') : QUOTE_STATUS_META[st].label}</span>
                          </div>
                          <p className="text-sm text-foreground mt-1">{r.vehicle_label || r.vehicle_rego || 'Vehicle'} · Ref {String(r.id).toUpperCase()}{r.date ? ` · ${new Date(r.date).toLocaleDateString('en-NZ', { day: 'numeric', month: 'short', year: 'numeric' })}` : ''}</p>
                        </div>
                        <div className="text-sm tabular-nums text-right">
                          <p className="font-bold">{ps.total > 0 ? formatCurrency(ps.total) : '—'}</p>
                          <p className="text-xs text-muted">
                            {billedElsewhere(r, c) ? `Billed to ${billToWho(ps.billTo)}` : `Paid ${formatCurrency(ps.paid)}`}{owedBy(r, c) > 0 && ps.total > 0 ? ` · owes ${formatCurrency(owedBy(r, c))}` : ''}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          {r.is_cold_quote && ps.balance > 0 && <Button size="sm" variant="outline" className="border-border text-foreground" onClick={() => openPayModal(r)}>Add payment</Button>}
                          <Button size="sm" variant="outline" className="border-border text-foreground" onClick={() => { setCustPanel(null); openQuoteEditor(rowToJobShape(r), r); }}>Open</Button>
                        </div>
                      </div>
                    );
                  })}
                </section>
                <section className="space-y-2">
                  <h4 className={UI_HEAD}>Transaction history</h4>
                  {tx.length === 0 ? <p className="text-sm text-muted">No payments yet.</p> : (
                    <ul className="rounded-2xl border border-border bg-card px-4 divide-y divide-border">
                      {tx.map((x: any) => (
                        <li key={x.id} className="py-2.5">
                          <p className="text-[11px] text-muted">{x.row?.vehicle_rego || ''} · Ref {String(x.row?.id || '').toUpperCase()}</p>
                          <ul>{renderLedgerItem(x.row, x)}</ul>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Record a payment / deposit / credit taken outside Torqued */}
      {payModal && (() => {
        const row = allJobRows.find((r: any) => r.id === payModal.rowId);
        if (!row) return null;
        const ps = paySummary(row);
        const choices = (payModal.choices || []).map(id => allJobRows.find((r: any) => r.id === id)).filter(Boolean) as any[];
        const amountNum = parseFloat(payForm.amount) || 0;
        return (
          <div className="fixed inset-0 z-[260] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => !payBusy && setPayModal(null)}>
            <div role="dialog" aria-modal="true" aria-label="Record a payment" onClick={e => e.stopPropagation()}
              className="font-raleway w-full max-w-lg max-h-[92vh] overflow-y-auto bg-background border border-border rounded-3xl p-6 sm:p-7 space-y-5 shadow-2xl">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-xl tracking-tight">Record payment</h3>
                  <p className="text-sm text-muted">{row.customer_name || 'Customer'} · {row.vehicle_label || row.vehicle_rego || ''}</p>
                </div>
                <button onClick={() => setPayModal(null)} aria-label="Close" className="w-9 h-9 rounded-xl hover:bg-card flex items-center justify-center text-muted hover:text-foreground"><X size={20} /></button>
              </div>
              {choices.length > 1 && (
                <div>
                  <label htmlFor="pay-target" className={UI_LABEL}>Apply to</label>
                  <select id="pay-target" value={row.id} onChange={e => setPayModal({ ...payModal, rowId: e.target.value })} className={UI_INPUT}>
                    {choices.map((r: any) => <option key={r.id} value={r.id}>{(r.vehicle_rego || 'Vehicle')} · Ref {String(r.id).toUpperCase()} · {isJobRow(r) ? 'Job' : 'Quote'}{paySummary(r).total > 0 ? ` · ${formatCurrency(paySummary(r).total)}` : ' · no price yet'}</option>)}
                  </select>
                </div>
              )}
              <div className="rounded-xl bg-card border border-border p-3 grid grid-cols-3 gap-2 text-center">
                <div><p className="text-xs text-muted">Total</p><p className="font-bold tabular-nums">{ps.total > 0 ? formatCurrency(ps.total) : '—'}</p></div>
                <div><p className="text-xs text-muted">Paid</p><p className="font-bold tabular-nums text-emerald-600">{formatCurrency(ps.paid)}</p></div>
                <div><p className="text-xs text-muted">Balance</p><p className="font-bold tabular-nums">{ps.total > 0 ? formatCurrency(ps.balance) : '—'}</p></div>
              </div>
              {ps.depositOutstanding > 0 && <p className="text-sm font-semibold text-amber-600 -mt-2">Deposit of {formatCurrency(ps.depositOutstanding)} required before work starts.</p>}
              {ps.billTo && (
                <div>
                  <p className={UI_LABEL}>Who paid</p>
                  <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Who paid">
                    {([['customer', 'Customer', ps.customerBalance], ['account', billToWho(ps.billTo), ps.accountBalance]] as const).map(([v, l, owing]) => (
                      <button key={v} type="button" role="radio" aria-checked={payForm.payer === v}
                        onClick={() => setPayForm(f => ({ ...f, payer: v, amount: owing > 0 ? owing.toFixed(2) : f.amount, method: v === 'account' ? 'bank_transfer' : f.method }))}
                        className={cn('text-left rounded-xl border p-3 transition-colors', payForm.payer === v ? 'border-torqued-red bg-torqued-red/5' : 'border-border hover:bg-card')}>
                        <span className="block text-sm font-bold truncate">{l}</span><span className="block text-xs text-muted">{owing > 0 ? `${formatCurrency(owing)} owing` : 'Nothing owing'}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <label htmlFor="pay-amount" className={UI_LABEL}>Amount ($)</label>
                <div className="flex gap-2">
                  <input id="pay-amount" type="number" min={0} step="0.01" inputMode="decimal" value={payForm.amount} onChange={e => setPayForm(f => ({ ...f, amount: e.target.value }))} className={UI_INPUT} />
                  {ps.depositOutstanding > 0 && <button type="button" onClick={() => setPayForm(f => ({ ...f, amount: ps.depositOutstanding.toFixed(2) }))} className="h-11 px-3 rounded-xl border border-border text-sm font-semibold hover:bg-card shrink-0">Deposit</button>}
                  {ps.balance > 0 && <button type="button" onClick={() => setPayForm(f => ({ ...f, amount: (ps.billTo ? (f.payer === 'account' ? ps.accountBalance : ps.customerBalance) : ps.balance).toFixed(2) }))} className="h-11 px-3 rounded-xl border border-border text-sm font-semibold hover:bg-card shrink-0">Full balance</button>}
                </div>
              </div>
              <div>
                <p className={UI_LABEL}>How they paid</p>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2" role="radiogroup" aria-label="Payment method">
                  {MANUAL_METHODS.map(m => (
                    <button key={m} type="button" role="radio" aria-checked={payForm.method === m} onClick={() => setPayForm(f => ({ ...f, method: m }))}
                      className={cn('h-11 rounded-xl border text-sm font-semibold transition-colors', payForm.method === m ? 'border-torqued-red bg-torqued-red/5 text-foreground' : 'border-border text-muted hover:text-foreground')}>{PAY_METHOD_LABEL[m]}</button>
                  ))}
                </div>
              </div>
              <div>
                <label htmlFor="pay-note" className={UI_LABEL}>Notes (optional)</label>
                <textarea id="pay-note" rows={2} value={payForm.note} onChange={e => setPayForm(f => ({ ...f, note: e.target.value }))} placeholder="e.g. Deposit taken over the phone · EFTPOS receipt 004512" className={cn(UI_INPUT, 'h-auto py-2.5')} />
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1 border-border text-foreground" disabled={payBusy} onClick={() => setPayModal(null)}>Cancel</Button>
                <Button className="flex-1 bg-torqued-red text-white" disabled={payBusy || !(amountNum > 0)} onClick={submitPayment}>{payBusy ? 'Saving…' : `Record ${amountNum > 0 ? formatCurrency(amountNum) : ''}`}</Button>
              </div>
              <p className="text-xs text-muted text-center">For payments taken in the shop or outside Torqued. To let the customer pay by card, Afterpay or Klarna, use Invoice with Torqued.</p>
            </div>
          </div>
        );
      })()}

      {/* Refund Modal */}
      {refundModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-foreground/30 backdrop-blur-sm" onClick={() => !refundBusy && setRefundModal(null)}>
          <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-md space-y-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black">Issue Refund</h3>
              <button onClick={() => !refundBusy && setRefundModal(null)} className="text-muted hover:text-foreground text-xl">✕</button>
            </div>
            <p className="text-xs text-muted">Job <strong className="text-foreground">#{refundModal.job.id}</strong> · {refundModal.job.vehicle_rego || refundModal.job.reg} · <strong className="text-foreground">${Number(refundModal.job.total_price || refundModal.job.suggestedQuote || 0).toFixed(2)} paid</strong></p>
            <div className="space-y-3">
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">Refund Amount (NZD) — leave blank for full refund</label>
                <input type="number" min={0} step={0.01} value={refundAmount} onChange={e => setRefundAmount(e.target.value)} placeholder={`Full refund ($${Number(refundModal.job.total_price || 0).toFixed(2)})`} className="w-full bg-background border border-border rounded-xl px-3 h-10 text-sm text-foreground" />
              </div>
              <div>
                <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">Reason (required)</label>
                <textarea value={refundReason} onChange={e => setRefundReason(e.target.value)} rows={3} placeholder="Describe the reason for this refund…" className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground resize-none" />
              </div>
            </div>
            <div className="flex gap-3">
              <button onClick={() => !refundBusy && setRefundModal(null)} className="flex-1 px-4 h-10 rounded-xl border border-border text-sm font-bold text-foreground hover:bg-background">Cancel</button>
              <button disabled={refundBusy || !refundReason.trim()} onClick={async () => {
                setRefundBusy(true);
                const r = await mechanicFetch('/api/stripe/refund', {
                  method: 'POST', headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({ bookingId: refundModal.job.id, amount: refundAmount.trim() ? parseFloat(refundAmount) : undefined, reason: refundReason.trim() }),
                });
                const d = await r.json();
                setRefundBusy(false);
                if (d.success) {
                  alert(`Refunded $${d.refunded}. Recorded with reason: "${refundReason}"`);
                  setRefundModal(null);
                } else { alert(d.error || 'Refund failed — check Stripe dashboard.'); }
              }} className="flex-1 px-4 h-10 rounded-xl bg-amber-500 text-white text-sm font-black disabled:opacity-50">
                {refundBusy ? 'Processing…' : 'Issue Refund'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Request Modal */}
      <AnimatePresence>
        {rescheduleModal && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-foreground/30 backdrop-blur-sm" onClick={() => setRescheduleModal(null)}>
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              onClick={e => e.stopPropagation()}
              className="bg-background border border-border rounded-2xl p-6 w-full max-w-md space-y-5 shadow-2xl"
            >
              <div className="flex justify-between items-center">
                <h3 className="text-lg font-black text-foreground">Request Reschedule</h3>
                <button onClick={() => setRescheduleModal(null)} className="text-muted hover:text-foreground text-xl">✕</button>
              </div>
              <p className="text-sm text-muted">Propose a new date & time to the customer for job <strong className="text-foreground">#{rescheduleModal.job.id}</strong>. They will receive an email to accept or contact you.</p>
              <div className="space-y-3">
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">Proposed Date & Time</label>
                  <input type="datetime-local" value={rescheduleDate} onChange={e => setRescheduleDate(e.target.value)}
                    className="w-full bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-torqued-red" />
                </div>
                <div>
                  <label className="text-[10px] font-black uppercase tracking-widest text-muted block mb-1">Reason / Comment (optional)</label>
                  <textarea value={rescheduleComment} onChange={e => setRescheduleComment(e.target.value)} rows={3} placeholder="e.g. Parts delayed, technician unavailable…"
                    className="w-full bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-torqued-red resize-none" />
                </div>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" className="flex-1 border-border text-foreground" onClick={() => setRescheduleModal(null)}>Cancel</Button>
                <Button disabled={!rescheduleDate || rescheduleSending} className="flex-1 bg-torqued-red text-white" onClick={async () => {
                  setRescheduleSending(true);
                  try {
                    const r = await mechanicFetch('/api/mechanic/reschedule-request', {
                      method: 'POST', headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ bookingId: rescheduleModal.job.id, proposedDate: rescheduleDate, comment: rescheduleComment, mechanicName: profileData.name }),
                    });
                    const d = await r.json();
                    if (r.ok) { alert('Reschedule request sent to the customer.'); setRescheduleModal(null); }
                    else alert(d.error || 'Could not send request. Try again.');
                  } catch { alert('Connection error. Try again.'); }
                  finally { setRescheduleSending(false); }
                }}>{rescheduleSending ? 'Sending…' : 'Send Request'}</Button>
              </div>
            </motion.div>
          </div>
        )}

        {checkoutModal && (() => {
          const job = checkoutModal.job;
          const row = allJobRows.find((r: any) => r.id === job.id) || null;
          const ps = row ? paySummary(row) : null;
          const qi = row?.quote_items || {};
          const { meta: _m, draft, ...live } = qi as any;
          const lines: { label: string; amount: number }[] = [];
          (live.parts || []).filter((p: any) => p?.name).forEach((p: any) => lines.push({ label: `${p.name}${(p.qty || 1) !== 1 ? ` ×${p.qty}` : ''}`, amount: (Number(p.qty) || 1) * (Number(p.unitPrice) || 0) }));
          if (Number(live.labourHours) > 0) lines.push({ label: `Labour (${live.labourHours} h)`, amount: Number(live.labourHours) * (Number(live.labourRate) || 0) });
          (live.other || []).filter((o: any) => o?.name || o?.label).forEach((o: any) => lines.push({ label: o.name || o.label, amount: Number(o.amount) || 0 }));
          if (Number(live.shopFee) > 0) lines.push({ label: 'Workshop fee', amount: Number(live.shopFee) });
          if (Number(live.discount) > 0) lines.push({ label: 'Discount', amount: -Number(live.discount) });
          const bt = ps?.billTo || null;
          const custName = row?.customer_name && row.customer_name !== row.vehicle_rego ? row.customer_name : 'the customer';
          const custEmail = row?.email || row?.customer_email || '';
          const invoiceTo = bt ? billToWho(bt) : custName;
          const invoiceEmail = bt?.email || custEmail;
          const check = (on: boolean, set: (v: boolean) => void, title: React.ReactNode, sub: React.ReactNode, disabled = false) => (
            <label className={cn('flex items-start gap-3 rounded-xl border p-3 cursor-pointer transition-colors', on ? 'border-torqued-red/40 bg-torqued-red/5' : 'border-border', disabled && 'opacity-50 cursor-not-allowed')}>
              <input type="checkbox" checked={on} disabled={disabled} onChange={e => set(e.target.checked)} className="mt-0.5 w-4 h-4 accent-[#FF1800] shrink-0" />
              <span className="min-w-0"><span className="block text-sm font-semibold text-foreground">{title}</span><span className="block text-xs text-muted">{sub}</span></span>
            </label>
          );
          return (
            <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm" onClick={() => !checkoutBusy && setCheckoutModal(null)}>
              <motion.div role="dialog" aria-modal="true" aria-label="Check out"
                initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.97 }}
                onClick={e => e.stopPropagation()}
                className="font-raleway bg-background border border-border rounded-3xl p-6 w-full max-w-lg max-h-[92vh] overflow-y-auto space-y-5 shadow-2xl">
                <div className="flex justify-between items-start gap-3">
                  <div>
                    <h3 className="text-xl tracking-tight">Check out</h3>
                    <p className="text-sm text-muted">{[row?.vehicle_label || row?.vehicle_rego, row?.customer_name].filter(Boolean).join(' · ')}</p>
                  </div>
                  <button onClick={() => setCheckoutModal(null)} aria-label="Close" className="w-9 h-9 rounded-xl hover:bg-card flex items-center justify-center text-muted hover:text-foreground"><X size={20} /></button>
                </div>

                <section className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-foreground">1. Review the quote</p>
                    <button type="button" className="text-sm font-semibold text-muted hover:text-foreground underline underline-offset-2" onClick={() => { setCheckoutModal(null); openQuoteEditor(job, row); }}>Edit quote</button>
                  </div>
                  <div className="rounded-2xl border border-border bg-card p-3 space-y-1.5">
                    {lines.length ? lines.map((l, i) => (
                      <div key={i} className="flex justify-between gap-3 text-sm"><span className="text-foreground/80">{l.label}</span><span className="tabular-nums text-muted">{l.amount < 0 ? '−' : ''}{formatCurrency(Math.abs(l.amount))}</span></div>
                    )) : <p className="text-sm text-muted">{row?.description || 'No itemised quote.'}</p>}
                    <div className="flex justify-between gap-3 border-t border-border pt-2 text-sm font-bold"><span>Total <span className="font-normal text-muted">GST incl.</span></span><span className="tabular-nums text-torqued-red">{formatCurrency(ps?.total || 0)}</span></div>
                    {ps && !ps.online && <p className="text-xs text-muted">Paid {formatCurrency(ps.paid)}{ps.balance > 0 ? ` · ${formatCurrency(ps.balance)} to pay` : ' · paid in full'}{bt ? ` · ${billToWho(bt)} ${formatCurrency(ps.accountShare)} / customer ${formatCurrency(ps.customerShare)}` : ''}</p>}
                  </div>
                  {draft && <p className="text-xs font-semibold text-amber-600">This quote has unsaved changes — open Edit quote and save it so the invoice is right.</p>}
                </section>

                <section className="space-y-2">
                  <label htmlFor="co-km" className="text-sm font-bold text-foreground block">2. Odometer at check-out (km)</label>
                  <input id="co-km" type="text" inputMode="numeric" value={checkoutKm} onChange={e => setCheckoutKm(e.target.value)} placeholder={row?.mileage_in ? `Checked in at ${Number(row.mileage_in).toLocaleString()}` : 'e.g. 124500'}
                    className="w-full bg-card border border-border rounded-xl px-3 h-11 text-sm text-foreground focus:outline-none focus:border-torqued-red" />
                </section>

                <section className="space-y-2">
                  <label htmlFor="co-notes" className="text-sm font-bold text-foreground block">3. Comments &amp; recommendations <span className="font-normal text-muted">(optional)</span></label>
                  <textarea id="co-notes" value={checkoutNotes} onChange={e => setCheckoutNotes(e.target.value)} rows={3} maxLength={1500}
                    placeholder="Printed on the invoice, e.g. rear pads are due at the next service"
                    className="w-full bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-torqued-red resize-y" />
                </section>

                <section className="space-y-2">
                  <p className="text-sm font-bold text-foreground">4. Send</p>
                  {check(checkoutSendInvoice, setCheckoutSendInvoice,
                    <>Email the invoice to {invoiceTo}{bt ? <span className="font-normal text-muted"> (bill to)</span> : null}</>,
                    invoiceEmail ? `${invoiceEmail} · tax invoice PDF${bt && ps ? ` for ${formatCurrency(ps.accountShare)}` : ''}` : 'No email on file — download the PDF instead',
                    !invoiceEmail || !(ps && ps.total > 0))}
                  {check(checkoutNotify, setCheckoutNotify,
                    <>Tell {custName} their car is ready<span className="font-normal text-muted"> (ship to)</span></>,
                    custEmail ? `${custEmail}${row?.customer_phone ? ` · ${row.customer_phone}` : ''} · includes a review link` : 'No email on file — give them a call')}
                </section>

                {row && ps && !ps.online && ps.customerBalance > 0 && (
                  <div className="rounded-xl border border-amber-500/40 bg-amber-500/5 p-3 flex items-center justify-between gap-3">
                    <p className="text-sm"><span className="font-bold text-foreground">{formatCurrency(ps.customerBalance)} to collect from {custName}.</span> <span className="text-muted">Take it before the car goes.</span></p>
                    <button type="button" className={cn(actCls('plain'), 'shrink-0')} onClick={() => openPayModal(row)}>Record payment</button>
                  </div>
                )}

                <div className="flex gap-3">
                  <button type="button" className={cn(actCls('plain'), 'flex-1 justify-center h-11')} disabled={checkoutBusy} onClick={() => setCheckoutModal(null)}>Cancel</button>
                  <button type="button" className={cn(actCls('primary'), 'flex-1 justify-center h-11')} disabled={!checkoutKm.trim() || checkoutBusy} onClick={confirmCheckout}>
                    {checkoutBusy ? 'Checking out…' : checkoutSendInvoice || checkoutNotify ? 'Check out & send' : 'Check out'}
                  </button>
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>
    </div>
  );
};
