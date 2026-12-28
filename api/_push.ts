/** Shared checks for the push endpoints. Files starting with "_" are not deployed as routes. */
import { timingSafeEqual } from 'node:crypto';

export interface PushSubscriptionRecord {
  endpoint: string;
  expirationTime?: number | null;
  keys: { p256dh: string; auth: string };
}

/** Upper bound on stored devices, so the open sign-up cannot be used to fill the store. */
export const MAX_SUBSCRIPTIONS = 10;

/** The browser vendors' push services. Anything else is refused: the server sends requests to these addresses. */
const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/,
  /^jmt17\.google\.com$/,
  /^([a-z0-9-]+\.)*push\.apple\.com$/,
  /^([a-z0-9-]+\.)*push\.services\.mozilla\.com$/,
  /^([a-z0-9-]+\.)*notify\.windows\.com$/,
];

export function isPushEndpoint(value: unknown): value is string {
  if (typeof value !== 'string' || value.length > 1024) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:' || url.port || url.username || url.password) return false;
    return PUSH_HOSTS.some((host) => host.test(url.hostname));
  } catch {
    return false;
  }
}

const isKey = (value: unknown, bytes: number): value is string =>
  typeof value === 'string' &&
  /^[A-Za-z0-9_-]+={0,2}$/.test(value) &&
  Buffer.from(value, 'base64url').length === bytes;

/** Returns only the known fields of a valid subscription, or null. */
export function parseSubscription(body: unknown): PushSubscriptionRecord | null {
  const sub = body as Partial<PushSubscriptionRecord> | null | undefined;
  if (!sub || !isPushEndpoint(sub.endpoint)) return null;
  // Sizes fixed by RFC 8291: an uncompressed P-256 point and a 16-byte secret.
  if (!isKey(sub.keys?.p256dh, 65) || !isKey(sub.keys?.auth, 16)) return null;
  return {
    endpoint: sub.endpoint,
    expirationTime: typeof sub.expirationTime === 'number' ? sub.expirationTime : null,
    keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
  };
}

/** Browsers send Origin on POST and DELETE. This stops other websites, not a hand-written request. */
export function isSameOrigin(origin: string | undefined, host: string | undefined): boolean {
  if (!origin || !host) return false;
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** Vercel Cron sends `Authorization: Bearer <CRON_SECRET>`. Without a secret set, everything is refused. */
export function isAuthorizedCron(header: string | undefined, secret: string | undefined): boolean {
  if (!header || !secret) return false;
  const given = Buffer.from(header);
  const wanted = Buffer.from(`Bearer ${secret}`);
  return given.length === wanted.length && timingSafeEqual(given, wanted);
}
