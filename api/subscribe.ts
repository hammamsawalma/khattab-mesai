import type { VercelRequest, VercelResponse } from '@vercel/node';

const PROJECT_ID = process.env.VERCEL_PROJECT_ID || 'prj_Go4CK6R6tjsMFmnYACjWbiYHQSC8';
const TEAM_ID = process.env.VERCEL_TEAM_ID || 'team_rAPt4UHEMqyb8hYceDiJECtg';
const API_TOKEN = process.env.VERCEL_API_TOKEN || '';

async function saveSubscription(sub: any): Promise<boolean> {
  if (!API_TOKEN) return false;

  const baseUrl = `https://api.vercel.com/v9/projects/${PROJECT_ID}/env`;
  const teamQuery = TEAM_ID ? `?teamId=${TEAM_ID}` : '';
  const headers = {
    Authorization: `Bearer ${API_TOKEN}`,
    'Content-Type': 'application/json',
  };

  // Delete existing PUSH_SUBSCRIPTION if any
  try {
    const listRes = await fetch(`${baseUrl}${teamQuery}`, { headers });
    const data = await listRes.json();
    const existing = data.envs?.find((e: any) => e.key === 'PUSH_SUBSCRIPTION');
    if (existing) {
      await fetch(`${baseUrl}/${existing.id}${teamQuery}`, { method: 'DELETE', headers });
    }
  } catch {}

  // Create new env var
  const createRes = await fetch(`${baseUrl}${teamQuery}`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      key: 'PUSH_SUBSCRIPTION',
      value: JSON.stringify(sub),
      type: 'encrypted',
      target: ['production'],
    }),
  });

  return createRes.ok;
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

    const saved = await saveSubscription(subscription);
    return res.status(201).json({ message: 'Subscribed', saved });
  }

  if (req.method === 'GET') {
    const hasSub = !!process.env.PUSH_SUBSCRIPTION;
    return res.status(200).json({ hasSubscription: hasSub });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
