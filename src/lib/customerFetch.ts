// fetch() for My Garage API routes. Verifying (emailed code, sign-in link or passkey) returns
// a signed `customerToken`, kept as `token` in the same localStorage record as the rest of the
// My Garage session. This sends it as a Bearer token, which is how the server knows who's asking.

export const CUSTOMER_SESSION_KEY = 'torqued_customer_session';
// Fired when the server turns down the stored token, so the portal can ask them to verify again.
export const CUSTOMER_AUTH_EXPIRED_EVENT = 'torqued:customer-auth-expired';

export function getCustomerToken(): string | null {
  try {
    const s = JSON.parse(localStorage.getItem(CUSTOMER_SESSION_KEY) || 'null');
    return typeof s?.token === 'string' && s.token ? s.token : null;
  } catch { return null; }
}

function storeRenewedToken(token: string) {
  try {
    const s = JSON.parse(localStorage.getItem(CUSTOMER_SESSION_KEY) || 'null');
    if (s) localStorage.setItem(CUSTOMER_SESSION_KEY, JSON.stringify({ ...s, token }));
  } catch { /* storage blocked: the current token still works */ }
}

export async function customerFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const token = getCustomerToken();
  const headers = new Headers(init.headers || {});
  if (token) headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(input, { ...init, headers });
  // Ignore answers about a token that's no longer the stored one (signed out, switched
  // account or changed email while this request was on its way).
  if (token && getCustomerToken() === token) {
    const renewed = res.headers.get('X-Customer-Token');
    if (renewed) storeRenewedToken(renewed);
    if (res.status === 401) {
      const body = await res.clone().json().catch(() => null);
      if (body?.code === 'auth_required' && getCustomerToken() === token) window.dispatchEvent(new Event(CUSTOMER_AUTH_EXPIRED_EVENT));
    }
  }
  return res;
}
