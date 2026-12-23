// Query patterns measured. `$` params are drawn per iteration by `params(rnd)`.
import { SPECIALTIES, CITIES } from './generate.mjs';
const pick = (rnd, a) => a[Math.floor(rnd() * a.length)];
const S = 'capacity_synth';

export const QUERIES = [
  {
    name: 'search: specialty+city, top 20 by rating',
    sql: `SELECT id, name, rating FROM ${S}.providers WHERE specialty=$1 AND city=$2 AND accepts_new ORDER BY rating DESC, id LIMIT 20`,
    params: (r) => [pick(r, SPECIALTIES), pick(r, CITIES)],
  },
  {
    name: 'search: name prefix',
    sql: `SELECT id, name FROM ${S}.providers WHERE name LIKE $1 ORDER BY name LIMIT 20`,
    params: (r, n) => [`Provider ${String(1 + Math.floor(r() * n)).padStart(6, '0').slice(0, 5)}%`],
  },
  {
    name: 'list: keyset page of 50',
    sql: `SELECT id, name, specialty, city FROM ${S}.providers WHERE id > $1 ORDER BY id LIMIT 50`,
    params: (r) => [Math.floor(r() * 90)],
  },
  {
    name: 'list: count by specialty',
    sql: `SELECT specialty, count(*) FROM ${S}.providers WHERE city=$1 GROUP BY specialty`,
    params: (r) => [pick(r, CITIES)],
  },
  {
    name: 'availability: providers with a free slot in next 3 days',
    sql: `SELECT p.id, p.name FROM ${S}.providers p WHERE p.specialty=$1 AND p.city=$2 AND EXISTS (SELECT 1 FROM ${S}.slots s WHERE s.provider_id=p.id AND NOT s.is_booked AND s.starts_at >= $3 AND s.starts_at < $3 + interval '3 days') ORDER BY p.rating DESC LIMIT 20`,
    params: (r) => [pick(r, SPECIALTIES), pick(r, CITIES), new Date(Date.UTC(2026, 11, 24 + Math.floor(r() * 8)))],
  },
  {
    name: 'availability: one provider free slots, 14 days',
    sql: `SELECT starts_at FROM ${S}.slots WHERE provider_id=$1 AND NOT is_booked AND starts_at >= $2 ORDER BY starts_at`,
    params: (r, n) => [1 + Math.floor(r() * n), new Date(Date.UTC(2026, 11, 24))],
  },
];
