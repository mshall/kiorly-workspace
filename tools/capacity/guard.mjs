// Localhost guard: the harness must never touch anything but a local database.
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

export class NonLocalDatabaseError extends Error {}

function isLocalHost(h) {
  return LOCAL_HOSTS.has(String(h).toLowerCase());
}

/**
 * Parse a postgres URL and return explicit connection fields, or throw.
 * Refuses: non-local host, host override in the query string (?host=...),
 * multi-host URLs, unix sockets, a missing host, and a database name that
 * does not start with `capacity` (the harness creates and drops its own schema).
 */
export function assertLocalDatabaseUrl(raw) {
  if (typeof raw !== 'string' || !raw) throw new NonLocalDatabaseError('no database url given');
  if (/^[a-z]+:\/\/[^/?#]*,/i.test(raw)) throw new NonLocalDatabaseError('multi-host urls are refused');
  let u;
  try {
    u = new URL(raw);
  } catch {
    throw new NonLocalDatabaseError('database url is not parseable');
  }
  if (u.protocol !== 'postgres:' && u.protocol !== 'postgresql:') {
    throw new NonLocalDatabaseError('only postgres urls are accepted');
  }
  if (!u.hostname) throw new NonLocalDatabaseError('url has no host (unix sockets are refused)');
  if (!isLocalHost(u.hostname)) throw new NonLocalDatabaseError(`refusing non-localhost database host "${u.hostname}"`);
  for (const key of ['host', 'hostaddr', 'service', 'socket']) {
    if (u.searchParams.has(key)) throw new NonLocalDatabaseError(`refusing "${key}" override in url`);
  }
  const database = decodeURIComponent(u.pathname.replace(/^\//, ''));
  if (!/^capacity[a-z0-9_]*$/i.test(database)) {
    throw new NonLocalDatabaseError('database name must start with "capacity" (disposable harness database only)');
  }
  return {
    host: u.hostname.replace(/^\[|\]$/g, ''),
    port: u.port ? Number(u.port) : 5432,
    user: decodeURIComponent(u.username || 'postgres'),
    password: decodeURIComponent(u.password || ''),
    database,
  };
}
