import type { VercelRequest, VercelResponse } from '@vercel/node';
import webpush from 'web-push';

const VAPID_PUBLIC = process.env.VAPID_PUBLIC_KEY || '';
const VAPID_PRIVATE = process.env.VAPID_PRIVATE_KEY || '';
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:h.sawalma@gmail.com';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!VAPID_PUBLIC || !VAPID_PRIVATE) {
    return res.status(500).json({ error: 'VAPID keys not configured' });
  }

  webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC, VAPID_PRIVATE);

  // Read subscription from env var (set by /api/subscribe)
  const subJson = process.env.PUSH_SUBSCRIPTION;
  if (!subJson) {
    return res.status(200).json({ message: 'No subscription found', sent: 0 });
  }

  let subscription: any;
  try {
    subscription = JSON.parse(subJson);
  } catch {
    return res.status(500).json({ error: 'Invalid subscription data' });
  }

  const payload = JSON.stringify({
    title: 'Mesai Hatırlatma',
    body: 'Bugünkü mesai kaydını girmeyi unutmayın!',
    icon: '/icon-192.png',
    url: '/',
  });

  try {
    await webpush.sendNotification(subscription, payload);
    return res.status(200).json({ message: 'Notification sent', sent: 1 });
  } catch (err: any) {
    return res.status(200).json({
      message: 'Send failed',
      error: err.message,
      statusCode: err.statusCode,
    });
  }
}
