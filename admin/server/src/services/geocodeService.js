/**
 * Turns a map pin into a street address with Nominatim, OpenStreetMap's free
 * geocoder. No API key. Its usage policy allows at most one request per second
 * and asks callers to cache results and identify themselves, so every lookup
 * goes through this server. Only the coordinates are sent.
 *
 * https://operations.osmfoundation.org/policies/nominatim/
 */
const DEFAULT_URL = 'https://nominatim.openstreetmap.org/reverse';
const GAP_MS = 1000;
const MAX_WAIT_MS = 5000;
const CACHE_SIZE = 500;

const cache = new Map();
let nextSlot = 0;

export class GeocodeError extends Error {}

/** The address at a point, or null when there is none there. */
export async function reverseGeocode(latitude, longitude) {
  // Five decimals is about one metre.
  const lat = latitude.toFixed(5);
  const lon = longitude.toFixed(5);
  const key = `${lat},${lon}`;
  if (cache.has(key)) return cache.get(key);

  const now = Date.now();
  const wait = Math.max(0, nextSlot - now);
  if (wait > MAX_WAIT_MS) throw new GeocodeError('Too many lookups');
  nextSlot = now + wait + GAP_MS;
  if (wait) await new Promise((resolve) => setTimeout(resolve, wait));

  const url = new URL(process.env.GEOCODER_URL || DEFAULT_URL);
  url.search = new URLSearchParams({ format: 'jsonv2', lat, lon });

  let body;
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': process.env.GEOCODER_USER_AGENT || 'address-lookup/1.0',
      },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw new Error(`Geocoder said ${response.status}`);
    body = await response.json();
  } catch (err) {
    console.error('Address lookup failed:', err.message);
    throw new GeocodeError('Address lookup failed');
  }

  const address =
    typeof body?.display_name === 'string' ? body.display_name : null;
  // Drop the oldest entry so the cache cannot grow without limit.
  if (cache.size >= CACHE_SIZE) cache.delete(cache.keys().next().value);
  cache.set(key, address);
  return address;
}
