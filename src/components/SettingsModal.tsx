import { useState } from 'react';
import {
  Bell,
  BellOff,
  Copy,
  Download,
  Phone,
  RefreshCw,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { ALARM_SOUND_META, SUPPORT_PHONE } from '../constants';
import type { AlarmSound } from '../types';
import {
  ensureWebPushSubscription,
  getStoredPushSubscription,
  type NotifState,
} from '../utils/alerts';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  notificationsEnabled: boolean;
  notifState: NotifState;
  onToggleNotifications: (next: boolean) => void;
  onTestNotification: () => void;
  alarmSound: AlarmSound;
  onChangeAlarmSound: (sound: AlarmSound) => void;
  onPreviewSound: (sound: AlarmSound) => void;
  checkingUpdate: boolean;
  hasPendingUpdate: boolean;
  onCheckUpdate: () => void;
  onApplyUpdate: () => void;
  showInstallAction: boolean;
  onOpenInstall: () => void;
  trashCount: number;
  onOpenTrashSupport: () => void;
  onCopySupport: () => void;
}

export function SettingsModal({
  isOpen,
  onClose,
  notificationsEnabled,
  notifState,
  onToggleNotifications,
  onTestNotification,
  alarmSound,
  onChangeAlarmSound,
  onPreviewSound,
  checkingUpdate,
  hasPendingUpdate,
  onCheckUpdate,
  onApplyUpdate,
  showInstallAction,
  onOpenInstall,
  trashCount,
  onOpenTrashSupport,
  onCopySupport,
}: SettingsModalProps) {
  const [pushCopyStatus, setPushCopyStatus] = useState<'idle' | 'copied' | 'unavailable'>('idle');

  if (!isOpen) {
    return null;
  }

  const effectiveOn = notificationsEnabled && notifState === 'granted';

  const handleCopyPushSub = async () => {
    const sub = getStoredPushSubscription() || (await ensureWebPushSubscription());
    if (!sub) {
      setPushCopyStatus('unavailable');
      window.setTimeout(() => setPushCopyStatus('idle'), 3000);
      return;
    }
    try {
      await navigator.clipboard.writeText(JSON.stringify(sub, null, 2));
      setPushCopyStatus('copied');
      window.setTimeout(() => setPushCopyStatus('idle'), 2500);
    } catch {
      setPushCopyStatus('unavailable');
      window.setTimeout(() => setPushCopyStatus('idle'), 3000);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="إعدادات التطبيق"
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-right shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">إعدادات التطبيق</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإعدادات"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-5">
          {/* Notifications Toggle Section */}
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    effectiveOn
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                      : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {effectiveOn ? <Bell className="h-4.5 w-4.5" /> : <BellOff className="h-4.5 w-4.5" />}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    إشعارات المهام والتحديثات
                  </p>
                  <p className="text-[11.5px] text-slate-500 dark:text-slate-400">
                    {notifState === 'denied'
                      ? 'الإشعارات محظورة من إعدادات المتصفح'
                      : notifState === 'unsupported'
                        ? 'المتصفح الحالي لا يدعم إشعارات سطح المكتب'
                        : effectiveOn
                          ? 'مفعّلة — ستصلك تنبيهات المهام والتحديثات'
                          : 'متوقفة — اضغط للتشغيل'}
                  </p>
                </div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={effectiveOn}
                aria-label="تشغيل أو إيقاف الإشعارات"
                onClick={() => onToggleNotifications(!effectiveOn)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                  effectiveOn ? 'bg-emerald-600' : 'bg-slate-300 dark:bg-slate-700'
                }`}
              >
                <span
                  className={`inline-block h-4.5 w-4.5 transform rounded-full bg-white shadow transition-transform ${
                    effectiveOn ? '-translate-x-5.5' : '-translate-x-1'
                  }`}
                />
              </button>
            </div>

            {effectiveOn && (
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={onTestNotification}
                  className="w-full rounded-xl border border-emerald-200 bg-emerald-50 py-2 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                >
                  إرسال إشعار تجريبي الآن
                </button>
                <button
                  type="button"
                  onClick={() => void handleCopyPushSub()}
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white py-2 text-[11.5px] font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {pushCopyStatus === 'copied'
                    ? 'تم نسخ اشتراك Web Push بنجاح'
                    : pushCopyStatus === 'unavailable'
                      ? 'يتطلب نسخة منشورة مفعّل بها Service Worker'
                      : 'نسخ اشتراك Web Push (JSON)'}
                </button>
              </div>
            )}

            <p className="rounded-xl bg-slate-50 px-3 py-2 text-[11.5px] leading-relaxed text-slate-500 dark:bg-slate-800/60 dark:text-slate-400">
              تعمل إشعارات المهام والتحديثات عندما يكون التطبيق مفتوحاً أو مصغّراً أو في الخلفية عبر Service Worker، مع تجهيز اشتراك <span dir="ltr">VAPID</span> محلياً لمرحلة الإرسال عند الإغلاق التام لاحقاً.
            </p>
          </section>

          {/* Alarm Sound */}
          <section className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400">
                <Volume2 className="h-3.5 w-3.5" />
                نغمة المنبه
              </span>
              <button
                type="button"
                onClick={() => onPreviewSound(alarmSound)}
                className="text-[11px] font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
              >
                تجربة الصوت
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {(['gentle', 'classic', 'digital'] as AlarmSound[]).map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    onChangeAlarmSound(s);
                    onPreviewSound(s);
                  }}
                  className={`rounded-lg border px-2 py-2 text-[11.5px] font-medium transition-colors whitespace-nowrap ${
                    alarmSound === s
                      ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                      : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400'
                  }`}
                >
                  {ALARM_SOUND_META[s].label}
                </button>
              ))}
            </div>
          </section>

          {/* Updates & Install */}
          <section className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
            <h3 className="text-xs font-semibold text-slate-600 dark:text-slate-400">
              التحديثات والتثبيت
            </h3>
            <div className="flex flex-wrap gap-2">
              {hasPendingUpdate ? (
                <button
                  type="button"
                  onClick={onApplyUpdate}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  تحديث التطبيق الآن
                </button>
              ) : (
                <button
                  type="button"
                  disabled={checkingUpdate}
                  onClick={onCheckUpdate}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
                  {checkingUpdate ? 'جاري الفحص...' : 'فحص التحديثات'}
                </button>
              )}

              {showInstallAction && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenInstall();
                  }}
                  className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                >
                  <Download className="h-3.5 w-3.5" />
                  تثبيت التطبيق
                </button>
              )}
            </div>
          </section>

          {/* 30-Day Trash Bin & Support Recovery */}
          <section className="border-t border-slate-100 pt-4 dark:border-slate-800">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTrashSupport();
              }}
              className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-right transition-colors hover:border-emerald-300 hover:bg-emerald-50/50 dark:border-slate-700 dark:bg-slate-800/70 dark:hover:border-emerald-500/40 dark:hover:bg-emerald-500/10"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-400">
                  <Trash2 className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                    سلة المحذوفات وطلبات الدعم
                  </p>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    استرجاع المهام المحذوفة خلال 30 يوماً
                  </p>
                </div>
              </div>
              {trashCount > 0 && (
                <span className="shrink-0 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700 tabular-nums dark:bg-rose-500/20 dark:text-rose-300">
                  {trashCount}
                </span>
              )}
            </button>
          </section>

          {/* Support */}
          <section className="flex items-center justify-between border-t border-slate-100 pt-3.5 text-xs dark:border-slate-800">
            <a
              href={`tel:${SUPPORT_PHONE}`}
              className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-emerald-700 dark:text-slate-400 dark:hover:text-emerald-400"
            >
              <Phone className="h-3.5 w-3.5" />
              <span>للدعم والاستفسار:</span>
              <span className="font-mono font-semibold tabular-nums" dir="ltr">
                {SUPPORT_PHONE}
              </span>
            </a>
            <button
              type="button"
              onClick={onCopySupport}
              aria-label="نسخ رقم الدعم"
              className="flex h-7 w-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <Copy className="h-3.5 w-3.5" />
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
