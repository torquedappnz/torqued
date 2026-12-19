// Booking widget settings, shared by the server, the settings page and the tests.
export interface WidgetSettings {
  slug: string; display_name: string; logo_url: string | null; primary_colour: string; accent_colour: string;
  font_choice: 'system' | 'serif' | 'rounded'; corner_style: 'square' | 'rounded' | 'pill';
  headline: string | null; subheadline: string | null; services_shown: string[] | null; show_prices: boolean;
  require_deposit: boolean; deposit_amount_cents: number | null; allowed_domains: string[]; enabled: boolean;
}

export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 50).replace(/-+$/, '');
export const validSlug = (s: string) => /^[a-z0-9][a-z0-9-]{1,48}[a-z0-9]$/.test(s);
export const validColour = (s: string) => /^#[0-9a-f]{6}$/i.test(s);

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
/** WCAG contrast ratio; 4.5 is the AA minimum for normal text. */
export function contrast(a: string, b: string) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
export const textOn = (hex: string) => contrast(hex, '#ffffff') >= contrast(hex, '#000000') ? '#ffffff' : '#000000';

/** "workshop.co.nz", "*.wixsite.com" or a full https:// origin → the host, or null. */
export function cleanDomain(v: string): string | null {
  const host = v.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/[/?#].*$/, '');
  return /^(\*\.)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?$/.test(host) || /^localhost(:\d+)?$/.test(host) ? host : null;
}
