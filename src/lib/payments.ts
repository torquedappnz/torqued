// Which ways to pay may be offered. Afterpay and Klarna through Stripe, New Zealand:
// Pay in 4, $1 to $4,000 NZD, not for business customers, not for splitting a deposit.
export const BNPL_MIN_CENTS = 100;
export const BNPL_MAX_CENTS = 400_000;
export type BnplMethod = 'afterpay_clearpay' | 'klarna';

export interface BnplContext { amountCents: number; business?: boolean; deposit?: boolean; active: BnplMethod[]; }
export function bnplOptions({ amountCents, business, deposit, active }: BnplContext): { methods: BnplMethod[]; note: string | null } {
  if (!active.length || business || deposit) return { methods: [], note: null };
  if (amountCents > BNPL_MAX_CENTS) return { methods: [], note: 'Pay in 4 available for repairs up to $4,000' };
  if (amountCents < BNPL_MIN_CENTS) return { methods: [], note: null };
  return { methods: active, note: null };
}

/** "Flexible payments" is a claim (Fair Trading Act): only made while a Pay in 4 method is live. */
export const widgetSubheadline = (custom: string | null, active: BnplMethod[], pricedServices: boolean) => {
  const fallback = active.length ? (pricedServices ? 'Instant quotes, flexible payments' : 'Book online, flexible payments') : pricedServices ? 'Instant quotes' : 'Book online in minutes';
  const text = custom?.trim();
  if (!text) return fallback;
  if (!active.length && /flexible|pay ?in ?4|afterpay|klarna|interest.?free/i.test(text)) return fallback;
  if (!pricedServices && /instant (quote|price)/i.test(text)) return fallback;
  return text;
};

/** What a later finance provider implements; nothing does yet (Stripe Connect isn't set up). */
export interface PaymentProvider {
  id: string;
  isEligible(amountCents: number, customer: { business: boolean }): boolean;
  createPayment(order: { workshopId: string; bookingId: string; amountCents: number; kind: 'deposit' | 'full' }): Promise<{ url: string }>;
  handleWebhook(rawBody: Buffer, signature: string): Promise<void>;
  refund(paymentId: string, amountCents?: number): Promise<void>;
}
