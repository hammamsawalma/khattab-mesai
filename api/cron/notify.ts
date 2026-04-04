import type { VercelRequest, VercelResponse } from '@vercel/node';
import webpush from 'web-push';
import fs from 'fs';

const SUBS_FILE = '/tmp/push-subscriptions.json';

const VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY || '';
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY || '';
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:h.sawalma@gmail.com';

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);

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

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Verify this is called by Vercel Cron (or manual trigger)
  const authHeader = req.headers.authorization;
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}` && !process.env.VERCEL) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const subscriptions = readSubscriptions();

  if (subscriptions.length === 0) {
    return res.status(200).json({ message: 'No subscriptions', sent: 0 });
  }

  const payload = JSON.stringify({
    title: 'Mesai Hatırlatma',
    body: "Bugünkü mesai kaydını girmeyi unutmayın! 📝",
    icon: '/icon-192.png',
    url: '/',
  });

  const results = await Promise.allSettled(
    subscriptions.map((sub: any) =>
      webpush.sendNotification(sub, payload).catch((err) => {
        // Remove expired/invalid subscriptions
        if (err.statusCode === 410 || err.statusCode === 404) {
          return { expired: true, endpoint: sub.endpoint };
        }
        throw err;
      })
    )
  );

  // Clean up expired subscriptions
  const expiredEndpoints = results
    .filter((r) => r.status === 'fulfilled' && (r.value as any)?.expired)
    .map((r) => (r as any).value.endpoint);

  if (expiredEndpoints.length > 0) {
    const cleaned = subscriptions.filter(
      (s: any) => !expiredEndpoints.includes(s.endpoint)
    );
    writeSubscriptions(cleaned);
  }

  const sent = results.filter(
    (r) => r.status === 'fulfilled' && !(r as any).value?.expired
  ).length;

  return res.status(200).json({ message: 'Notifications sent', sent, total: subscriptions.length });
}
