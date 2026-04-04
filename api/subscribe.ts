import type { VercelRequest, VercelResponse } from '@vercel/node';
import fs from 'fs';
import path from 'path';

const SUBS_FILE = '/tmp/push-subscriptions.json';

function readSubscriptions(): any[] {
  try {
    if (fs.existsSync(SUBS_FILE)) {
      return JSON.parse(fs.readFileSync(SUBS_FILE, 'utf-8'));
    }
  } catch {}
  return [];
}

function writeSubscriptions(subs: any[]) {
  fs.writeFileSync(SUBS_FILE, JSON.stringify(subs));
}

export default function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'POST') {
    const subscription = req.body;
    if (!subscription?.endpoint) {
      return res.status(400).json({ error: 'Invalid subscription' });
    }

    const subs = readSubscriptions();
    const exists = subs.some((s: any) => s.endpoint === subscription.endpoint);
    if (!exists) {
      subs.push(subscription);
      writeSubscriptions(subs);
    }

    return res.status(201).json({ message: 'Subscribed' });
  }

  if (req.method === 'DELETE') {
    const { endpoint } = req.body;
    const subs = readSubscriptions().filter((s: any) => s.endpoint !== endpoint);
    writeSubscriptions(subs);
    return res.status(200).json({ message: 'Unsubscribed' });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
