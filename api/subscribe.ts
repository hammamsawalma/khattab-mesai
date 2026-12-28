import type { VercelRequest, VercelResponse } from '@vercel/node';
import { MAX_SUBSCRIPTIONS, isPushEndpoint, isSameOrigin, parseSubscription } from './_push.js';

const PROJECT_ID = process.env.VERCEL_PROJECT_ID || '';
const TEAM_ID = process.env.VERCEL_TEAM_ID || '';
const API_TOKEN = process.env.VERCEL_API_TOKEN || '';

const baseUrl = `https://api.vercel.com/v9/projects/${PROJECT_ID}/env`;
const teamQuery = TEAM_ID ? `?teamId=${TEAM_ID}` : '';
const headers = {
  Authorization: `Bearer ${API_TOKEN}`,
  'Content-Type': 'application/json',
};

async function saveSubscriptions(subs: any[]): Promise<boolean> {
  if (!API_TOKEN || !PROJECT_ID) return false;

  // Delete existing
  try {
    const res = await fetch(`${baseUrl}${teamQuery}`, { headers });
    const data = await res.json();
    const existing = data.envs?.find((e: any) => e.key === 'PUSH_SUBSCRIPTIONS');
    if (existing) {
      await fetch(`${baseUrl}/${existing.id}${teamQuery}`, { method: 'DELETE', headers });
    }
    // Also clean up old singular key
    const oldKey = data.envs?.find((e: any) => e.key === 'PUSH_SUBSCRIPTION');
    if (oldKey) {
      await fetch(`${baseUrl}/${oldKey.id}${teamQuery}`, { method: 'DELETE', headers });
    }
  } catch {}

  const createRes = await fetch(`${baseUrl}${teamQuery}`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      key: 'PUSH_SUBSCRIPTIONS',
      value: JSON.stringify(subs),
      type: 'encrypted',
      target: ['production'],
    }),
  });

  return createRes.ok;
}

function parseCurrentSubs(): any[] {
  try {
    const raw = process.env.PUSH_SUBSCRIPTIONS;
    if (raw) return JSON.parse(raw);
    // Fallback to old singular key
    const old = process.env.PUSH_SUBSCRIPTION;
    if (old) return [JSON.parse(old)];
  } catch {}
  return [];
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store');

  if (req.method !== 'POST' && req.method !== 'DELETE') {
    res.setHeader('Allow', 'POST, DELETE');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!isSameOrigin(req.headers.origin, req.headers.host)) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const current = parseCurrentSubs();

  if (req.method === 'DELETE') {
    const endpoint = req.body?.endpoint;
    if (!isPushEndpoint(endpoint)) return res.status(400).json({ error: 'Invalid subscription' });
    const remaining = current.filter((s) => s.endpoint !== endpoint);
    const saved = remaining.length === current.length || (await saveSubscriptions(remaining));
    return res.status(200).json({ message: 'Unsubscribed', saved });
  }

  const subscription = parseSubscription(req.body);
  if (!subscription) return res.status(400).json({ error: 'Invalid subscription' });

  const next = current.filter((s) => s.endpoint !== subscription.endpoint);
  if (next.length >= MAX_SUBSCRIPTIONS) {
    return res.status(409).json({ error: 'Too many subscriptions', saved: false });
  }
  next.push(subscription);

  const saved = await saveSubscriptions(next);
  return res.status(201).json({ message: 'Subscribed', saved });
}
