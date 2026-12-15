// Which NZ city a workshop or customer is in, from coordinates or a written address.
// Wider Wellington (Hutt, Porirua, Kāpiti) counts as Wellington, Mosgiel/Port Chalmers as Dunedin, and so on.
const CITIES: { name: string; lat: number; lng: number; km: number; also?: string[] }[] = [
  { name: 'Whangārei', lat: -35.725, lng: 174.324, km: 35, also: ['Whangarei'] },
  { name: 'Auckland', lat: -36.865, lng: 174.765, km: 45, also: ['Manukau', 'North Shore', 'Waitakere', 'Papakura', 'Takapuna', 'Albany', 'Orewa', 'Henderson'] },
  { name: 'Hamilton', lat: -37.787, lng: 175.279, km: 30, also: ['Cambridge', 'Te Awamutu'] },
  { name: 'Tauranga', lat: -37.687, lng: 176.165, km: 28, also: ['Mount Maunganui', 'Papamoa', 'Pāpāmoa'] },
  { name: 'Rotorua', lat: -38.137, lng: 176.251, km: 25 },
  { name: 'Whakatāne', lat: -37.953, lng: 176.991, km: 25, also: ['Whakatane'] },
  { name: 'Taupō', lat: -38.686, lng: 176.07, km: 30, also: ['Taupo'] },
  { name: 'Gisborne', lat: -38.662, lng: 178.018, km: 35 },
  { name: 'New Plymouth', lat: -39.057, lng: 174.075, km: 30 },
  { name: 'Napier–Hastings', lat: -39.57, lng: 176.87, km: 30, also: ['Napier', 'Hastings', 'Havelock North'] },
  { name: 'Whanganui', lat: -39.93, lng: 175.05, km: 30, also: ['Wanganui'] },
  { name: 'Palmerston North', lat: -40.356, lng: 175.611, km: 30, also: ['Feilding'] },
  { name: 'Wellington', lat: -41.22, lng: 174.85, km: 45, also: ['Lower Hutt', 'Upper Hutt', 'Porirua', 'Paraparaumu', 'Petone', 'Kapiti', 'Kāpiti'] },
  { name: 'Masterton', lat: -40.95, lng: 175.657, km: 25 },
  { name: 'Nelson', lat: -41.29, lng: 173.25, km: 30, also: ['Richmond, Tasman', 'Stoke'] },
  { name: 'Blenheim', lat: -41.514, lng: 173.961, km: 30 },
  { name: 'Greymouth', lat: -42.45, lng: 171.21, km: 40 },
  { name: 'Christchurch', lat: -43.53, lng: 172.63, km: 40, also: ['Rangiora', 'Rolleston', 'Kaiapoi', 'Lyttelton'] },
  { name: 'Ashburton', lat: -43.9, lng: 171.75, km: 30 },
  { name: 'Timaru', lat: -44.397, lng: 171.255, km: 30 },
  { name: 'Oamaru', lat: -45.097, lng: 170.97, km: 30 },
  { name: 'Queenstown', lat: -45.02, lng: 168.69, km: 25, also: ['Frankton', 'Arrowtown'] },
  { name: 'Wānaka', lat: -44.7, lng: 169.15, km: 25, also: ['Wanaka'] },
  { name: 'Dunedin', lat: -45.874, lng: 170.504, km: 35, also: ['Mosgiel', 'Port Chalmers'] },
  { name: 'Invercargill', lat: -46.413, lng: 168.353, km: 35 },
];

function km(aLat: number, aLng: number, bLat: number, bLng: number) {
  const r = Math.PI / 180;
  const s = Math.sin((bLat - aLat) * r / 2) ** 2 + Math.cos(aLat * r) * Math.cos(bLat * r) * Math.sin((bLng - aLng) * r / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(s));
}

export function cityFromCoords(lat?: number | null, lng?: number | null): string | null {
  if (lat == null || lng == null || (!lat && !lng)) return null;
  let best: string | null = null, bestKm = Infinity;
  for (const c of CITIES) { const d = km(lat, lng, c.lat, c.lng); if (d <= c.km && d < bestKm) { best = c.name; bestKm = d; } }
  return best;
}

/** The last city named wins: NZ addresses end with the city ("Auckland Street, Blenheim"). */
export function cityFromText(text?: string | null): string | null {
  const t = ` ${String(text || '').toLowerCase()} `;
  let best: string | null = null, at = -1;
  for (const c of CITIES) for (const n of [c.name, ...(c.also || [])]) {
    const name = n.toLowerCase();
    for (let i = t.indexOf(name); i >= 0; i = t.indexOf(name, i + 1)) {
      if (/[a-zāēīōū]/.test(t[i - 1]) || /[a-zāēīōū]/.test(t[i + name.length] || ' ')) continue;
      if (i > at) { at = i; best = c.name; }
    }
  }
  return best;
}
