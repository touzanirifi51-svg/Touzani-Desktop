// Standalone external Web Push sender for closed-app Touzani notifications.
// Usage:
//   npm install --no-save web-push
//   VAPID_PRIVATE_KEY="YOUR_PRIVATE_KEY" node scripts/send-web-push.mjs subscription.json "عنوان الإشعار" "نص الرسالة"

import fs from 'node:fs';
import process from 'node:process';

const VAPID_PUBLIC_KEY =
  process.env.VAPID_PUBLIC_KEY ||
  'BLryz8rZqLLz3eGEWY3ojMzUsy6QFDAca1ymiqilEmXy9DVhQivmvp0L1wgkYzDE977zEW0zByfABOM_AUJn2hk';
const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || '';
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:touzanirifi51@gmail.com';

const [, , subscriptionPath, titleArg, bodyArg, urlArg] = process.argv;

if (!VAPID_PRIVATE_KEY) {
  console.error('Error: Please set VAPID_PRIVATE_KEY in your environment before running this script.');
  process.exit(1);
}

if (!subscriptionPath || !fs.existsSync(subscriptionPath)) {
  console.error('Usage: node scripts/send-web-push.mjs <subscription.json> [title] [body] [url]');
  process.exit(1);
}

let webpush;
try {
  ({ default: webpush } = await import('web-push'));
} catch {
  console.error('Missing "web-push" package. Install it in your sender environment with: npm install --no-save web-push');
  process.exit(1);
}

webpush.setVapidDetails(VAPID_SUBJECT, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);

const subscription = JSON.parse(fs.readFileSync(subscriptionPath, 'utf8'));
const payload = JSON.stringify({
  title: titleArg || 'Touzani — تذكير',
  body: bodyArg || 'لديك تحديث أو مهمة تنتظرك في تطبيق توزاني.',
  tag: `touzani-push-${Date.now()}`,
  url: urlArg || '/',
});

const result = await webpush.sendNotification(subscription, payload);
console.log('Push notification sent successfully. Status:', result.statusCode);
