// A booking the customer made online that hasn't been paid for isn't a job yet: the workshop
// doesn't see it, and the customer sees it as not booked, with a way to pay.
export interface BookingLike {
  is_cold_quote?: boolean | null; status?: string | null; payment_status?: string | null;
  total_price?: number | string | null; quoted_price?: number | string | null; quote_items?: any;
}

export function awaitingPayment(b: BookingLike): boolean {
  if (b.is_cold_quote) return false;                                    // the workshop's own quote or walk-in
  if (!['pending_payment', 'pending', 'booked'].includes(String(b.status))) return false;
  if (!['pending', 'pending_payment', 'awaiting_approval', ''].includes(String(b.payment_status ?? ''))) return false;
  if (!(Number(b.total_price) > 0)) return false;                       // a quote request: the workshop has to see it to price it
  // Once the workshop has started quoting it, it stays with them.
  return !(Number(b.quoted_price) > 0) && !b.quote_items?.draft && !b.quote_items?.meta?.quoteStatus;
}
