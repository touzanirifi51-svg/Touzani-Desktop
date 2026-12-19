# دليل تفعيل الإشعارات والتطبيق مغلق تماماً (Web Push)

التطبيق جاهز بالكامل لاستقبال إشعارات الخلفية عبر `public/sw.js` باستخدام مفتاح **VAPID العام** المدمج، ويحفظ اشتراك المتصفح (`PushSubscription`) محلياً.

لإرسال إشعارات حقيقية عندما يكون التطبيق **مغلقاً تماماً** من خادم خارجي:

1. **انسخ اشتراك الجهاز**:
   من داخل تطبيق Touzani → **الإعدادات** → اضغط **نسخ اشتراك Web Push (JSON)** واحفظه في ملف باسم `subscription.json`.

2. **اضبط المفتاح الخاص (سري — لا تضعه داخل كود الواجهة أبداً)**:
   شغّل الأمر التالي على خادمك أو جهازك:
   ```bash
   npm install --no-save web-push
   VAPID_PRIVATE_KEY="ضع_مفتاحك_الخاص_هنا" \
     node scripts/send-web-push.mjs subscription.json "Touzani" "لديك مهمة جديدة الآن!" "/"
   ```

3. **الإرسال التلقائي**:
   يمكنك استدعاء نفس دالة `webpush.sendNotification(subscription, payload)` من أي Cloud Function أو خادم Node / Vercel API Route مع حفظ المفاتيح في متغيرات البيئة (Environment Variables).
