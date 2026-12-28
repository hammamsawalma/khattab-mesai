import type { VercelRequest, VercelResponse } from '@vercel/node';
import webpush from 'web-push';
import { isAuthorizedCron } from '../_push.js';

const VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY || '';
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY || '';
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:h.sawalma@gmail.com';

function parseSubscriptions(): any[] {
  try {
    const raw = process.env.PUSH_SUBSCRIPTIONS;
    if (raw) return JSON.parse(raw);
    const old = process.env.PUSH_SUBSCRIPTION;
    if (old) return [JSON.parse(old)];
  } catch {}
  return [];
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!isAuthorizedCron(req.headers.authorization, process.env.CRON_SECRET)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  if (!VAPID_PUBLIC || !VAPID_PRIVATE) {
    return res.status(500).json({ error: 'VAPID keys not configured' });
  }

  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);

  const subscriptions = parseSubscriptions();
  if (subscriptions.length === 0) {
    return res.status(200).json({ message: 'No subscriptions found', sent: 0 });
  }

  const payload = JSON.stringify({
    title: 'Mesai Hatırlatma',
    body: 'Bugünkü mesai kaydını girmeyi unutmayın!',
    icon: '/icon-192.png',
    url: '/',
  });

  let sent = 0;
  const errors: string[] = [];

  for (const sub of subscriptions) {
    try {
      await webpush.sendNotification(sub, payload);
      sent++;
    } catch (err: any) {
      errors.push(`${err.statusCode || 'unknown'}: ${err.message?.slice(0, 50)}`);
    }
  }

  return res.status(200).json({ message: 'Done', sent, total: subscriptions.length, errors });
}
