import { useEffect, useState } from 'react';
import { Bell, CheckCircle2, Download, Laptop, Monitor, Share, Smartphone, X } from 'lucide-react';
import iphoneInstallGuideImg from '../assets/images/iphone_pwa_install_guide_1797682194255.jpg';
import { getPlatformLabel, type InstallPlatform } from '../hooks/useDesktopInstall';
import type { NotifState } from '../utils/alerts';

interface InstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPlatform: InstallPlatform;
  canInstallNative: boolean;
  isInstalled?: boolean;
  onNativeInstall: () => void;
  notificationsEnabled?: boolean;
  notifState?: NotifState;
  onEnableNotifications?: () => void;
}

export function InstallModal({
  isOpen,
  onClose,
  defaultPlatform,
  canInstallNative,
  isInstalled = false,
  onNativeInstall,
  notificationsEnabled = false,
  notifState = 'default',
  onEnableNotifications,
}: InstallModalProps) {
  const [tab, setTab] = useState<InstallPlatform>(defaultPlatform);

  useEffect(() => {
    if (isOpen) {
      setTab(defaultPlatform);
    }
  }, [isOpen, defaultPlatform]);

  if (!isOpen) {
    return null;
  }

  const notifsReady = notificationsEnabled && notifState === 'granted';

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[3px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="تحميل التطبيق Touzani"
    >
      <div
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-right shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-sm font-bold text-white shadow-md shadow-indigo-500/25"
              dir="ltr"
            >
              T.M
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                تحميل التطبيق — Touzani
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تم اكتشاف جهازك:{' '}
                <strong className="text-indigo-600 dark:text-indigo-400">
                  {getPlatformLabel(defaultPlatform)}
                </strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Installed Status or Direct Install CTA */}
        {isInstalled ? (
          <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            التطبيق مثبت بالفعل ويعمل كتطبيق مستقل على جهازك.
          </div>
        ) : (
          canInstallNative && (
            <button
              type="button"
              onClick={() => {
                onNativeInstall();
                onClose();
              }}
              className="mt-4 flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 via-indigo-600 to-violet-600 px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-indigo-500/25 transition-all hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
            >
              <Download className="h-4.5 w-4.5" />
              تثبيت التطبيق الآن (PWA مستقل)
            </button>
          )
        )}

        {/* Platform tabs */}
        <div className="mt-4 grid grid-cols-4 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          {(
            [
              { id: 'android', label: 'Android', icon: Smartphone },
              { id: 'ios', label: 'iPhone', icon: Share },
              { id: 'windows', label: 'Windows', icon: Monitor },
              { id: 'mac', label: 'Mac', icon: Laptop },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex min-h-[36px] items-center justify-center gap-1 rounded-lg px-1 text-[11px] font-semibold transition-colors ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Platform instructions */}
        <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200">
          {tab === 'ios' && (
            <div className="space-y-3">
              <p className="text-center text-[14px] font-bold text-slate-900 dark:text-slate-100">
                خطوات «إضافة إلى الشاشة الرئيسية» على iPhone
              </p>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700">
                <img
                  src={iphoneInstallGuideImg}
                  alt="شرح تثبيت التطبيق على iPhone من Safari عبر زر المشاركة ثم إضافة إلى الشاشة الرئيسية"
                  className="h-auto w-full object-cover"
                />
              </div>
              <ol className="space-y-2 text-[13px] text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2 rounded-lg bg-white px-3 py-2 shadow-xs dark:bg-slate-900/70">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                    1
                  </span>
                  <span>
                    افتح الموقع باستخدام متصفح <strong className="text-slate-900 dark:text-slate-100">Safari</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2 rounded-lg bg-white px-3 py-2 shadow-xs dark:bg-slate-900/70">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                    2
                  </span>
                  <span>
                    اضغط على <strong className="text-slate-900 dark:text-slate-100">زر المشاركة (Share)</strong> أسفل الشاشة.
                  </span>
                </li>
                <li className="flex items-start gap-2 rounded-lg bg-white px-3 py-2 shadow-xs dark:bg-slate-900/70">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                    3
                  </span>
                  <span>
                    مرّر للأسفل واختر <strong className="text-slate-900 dark:text-slate-100">إضافة إلى الشاشة الرئيسية</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2 rounded-lg bg-white px-3 py-2 shadow-xs dark:bg-slate-900/70">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                    4
                  </span>
                  <span>
                    اضغط <strong className="text-slate-900 dark:text-slate-100">إضافة (Add)</strong> وسيفتح التطبيق بشكل مستقل من الشاشة الرئيسية.
                  </span>
                </li>
              </ol>
            </div>
          )}

          {tab === 'android' && (
            <ol className="space-y-2 text-[13px]">
              <li>
                <strong>1.</strong> افتح الموقع من متصفح <strong>Google Chrome</strong> أو <strong>Edge</strong>.
              </li>
              <li>
                <strong>2.</strong> اضغط على زر <strong>تحميل التطبيق</strong> بالأعلى أو قائمة النقاط الثلاث <strong>(⋮)</strong>.
              </li>
              <li>
                <strong>3.</strong> اختر <strong>تثبيت التطبيق</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong> ليعمل كتطبيق مستقل.
              </li>
            </ol>
          )}

          {tab === 'windows' && (
            <ol className="space-y-2 text-[13px]">
              <li>
                <strong>1.</strong> في متصفح <strong>Chrome</strong> أو <strong>Edge</strong> اضغط على أيقونة التثبيت في شريط العنوان.
              </li>
              <li>
                <strong>2.</strong> أو افتح قائمة النقاط الثلاث <strong>(⋮)</strong> ثم اختر <strong>تثبيت Touzani</strong>.
              </li>
              <li>
                <strong>3.</strong> ستظهر أيقونة <strong>Touzani</strong> مباشرة على سطح المكتب ويعمل كبرنامج مستقل.
              </li>
            </ol>
          )}

          {tab === 'mac' && (
            <ol className="space-y-2 text-[13px]">
              <li>
                <strong>1.</strong> في متصفح <strong>Chrome</strong> أو <strong>Edge</strong> اضغط على أيقونة التثبيت في شريط العنوان.
              </li>
              <li>
                <strong>2.</strong> في متصفح <strong>Safari</strong> افتح قائمة <strong>ملف (File)</strong> ثم اختر <strong>إضافة إلى Dock (Add to Dock)</strong>.
              </li>
              <li>
                <strong>3.</strong> سيظهر تطبيق <strong>Touzani</strong> في شريط Dock ويمكنك تشغيله مباشرة كتطبيق مستقل.
              </li>
            </ol>
          )}
        </div>

        {/* Notifications Status & Quick Activation */}
        {onEnableNotifications && notifState !== 'unsupported' && (
          <div className="mt-3.5 flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-800/80">
            <div className="flex min-w-0 items-center gap-2.5">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                  notifsReady
                    ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400'
                    : 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-400'
                }`}
              >
                <Bell className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {notifsReady ? 'الإشعارات مفعّلة' : 'تفعيل إشعارات التطبيق'}
                </p>
                <p className="text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                  {notifsReady
                    ? 'جاهز لاستقبال تنبيهات المهام ورسائل Push.'
                    : notifState === 'denied'
                      ? 'الإشعارات محظورة — فعّلها من إعدادات المتصفح.'
                      : 'استقبل تنبيهات المهام حتى عند تصغير التطبيق.'}
                </p>
              </div>
            </div>
            {!notifsReady && notifState !== 'denied' && (
              <button
                type="button"
                onClick={onEnableNotifications}
                className="shrink-0 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white transition-colors hover:bg-emerald-700"
              >
                تفعيل
              </button>
            )}
          </div>
        )}

        <p className="mt-3 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
          ملاحظة: التطبيق جاهز كـ Service Worker لاستقبال إشعارات الخلفية (<span dir="ltr">Web Push</span>)، بينما يتطلب إرسال تنبيهات عند إغلاق التطبيق تماماً ربط خادم إشعارات خارجي (VAPID / FCM).
        </p>

        <button
          type="button"
          onClick={onClose}
          className="mt-3.5 min-h-[40px] w-full rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          إغلاق
        </button>
      </div>
    </div>
  );
}
