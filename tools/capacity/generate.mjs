// Deterministic synthetic provider model generator. No real data: names are
// "Provider 00001" style, everything is derived from a seeded PRNG.
export const SPECIALTIES = ['general', 'cardiology', 'dermatology', 'pediatrics', 'orthopedics', 'dental', 'radiology', 'laboratory', 'pharmacy', 'physio'];
export const CITIES = ['City-A', 'City-B', 'City-C', 'City-D', 'City-E', 'City-F', 'City-G', 'City-H'];

export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Columnar output (arrays) so it can be loaded with unnest(). */
export function generateProviders(count, seed = 1) {
  if (!Number.isInteger(count) || count < 1) throw new RangeError('count must be a positive integer');
  const rnd = mulberry32(seed);
  const cols = { id: [], name: [], specialty: [], city: [], rating: [], accepts_new: [], created_at_s: [] };
  const base = Date.UTC(2024, 0, 1) / 1000;
  for (let i = 1; i <= count; i++) {
    cols.id.push(i);
    cols.name.push(`Provider ${String(i).padStart(6, '0')}`);
    cols.specialty.push(SPECIALTIES[Math.floor(rnd() * SPECIALTIES.length)]);
    cols.city.push(CITIES[Math.floor(rnd() * CITIES.length)]);
    cols.rating.push(Math.round((3 + rnd() * 2) * 10) / 10);
    cols.accepts_new.push(rnd() < 0.8);
    cols.created_at_s.push(base + i * 60);
  }
  return cols;
}

/** Slots: `days` days x `perDay` slots per provider, ~`booked` fraction taken. */
export function generateSlots(providerCount, { days = 14, perDay = 4, booked = 0.6, seed = 2 } = {}) {
  const rnd = mulberry32(seed);
  const cols = { provider_id: [], starts_at_s: [], is_booked: [] };
  const base = Date.UTC(2026, 11, 24) / 1000; // fixed anchor so runs are comparable
  for (let p = 1; p <= providerCount; p++) {
    for (let d = 0; d < days; d++) {
      for (let s = 0; s < perDay; s++) {
        cols.provider_id.push(p);
        cols.starts_at_s.push(base + d * 86400 + (8 + s * 2) * 3600);
        cols.is_booked.push(rnd() < booked);
      }
    }
  }
  return cols;
}

export function slice(cols, from, to) {
  const out = {};
  for (const k of Object.keys(cols)) out[k] = cols[k].slice(from, to);
  return out;
}
