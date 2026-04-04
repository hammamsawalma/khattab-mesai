import type { VercelRequest, VercelResponse } from '@vercel/node';

const PROJECT_ID = process.env.VERCEL_PROJECT_ID || 'prj_0eRF0xu63dQfZYzvSgOO6JZsmptW';
const TEAM_ID = process.env.VERCEL_TEAM_ID || 'team_rAPt4UHEMqyb8hYceDiJECtg';
const API_TOKEN = process.env.VERCEL_API_TOKEN || '';

const baseUrl = `https://api.vercel.com/v9/projects/${PROJECT_ID}/env`;
const teamQuery = TEAM_ID ? `?teamId=${TEAM_ID}` : '';
const headers = {
  Authorization: `Bearer ${API_TOKEN}`,
  'Content-Type': 'application/json',
};

async function getExistingSubs(): Promise<{ id: string; subs: any[] } | null> {
  try {
    const res = await fetch(`${baseUrl}${teamQuery}`, { headers });
    const data = await res.json();
    const existing = data.envs?.find((e: any) => e.key === 'PUSH_SUBSCRIPTIONS');
    if (existing) {
      // Decrypt by reading from process.env (only available after deploy)
      // For new additions, we fetch and rebuild
      return { id: existing.id, subs: [] };
    }
  } catch {}
  return null;
}

async function saveSubscriptions(subs: any[]): Promise<boolean> {
  if (!API_TOKEN) return false;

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
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'POST') {
    const subscription = req.body;
    if (!subscription?.endpoint) {
      return res.status(400).json({ error: 'Invalid subscription' });
    }

    // Get current subscriptions and add new one (avoid duplicates)
    const current = parseCurrentSubs();
    const exists = current.some((s: any) => s.endpoint === subscription.endpoint);
    if (!exists) {
      current.push(subscription);
    } else {
      // Update existing
      const idx = current.findIndex((s: any) => s.endpoint === subscription.endpoint);
      current[idx] = subscription;
    }

    const saved = await saveSubscriptions(current);
    return res.status(201).json({ message: 'Subscribed', saved, count: current.length });
  }

  if (req.method === 'GET') {
    const subs = parseCurrentSubs();
    return res.status(200).json({ subscriptionCount: subs.length });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
