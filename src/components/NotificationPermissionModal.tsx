import { BellRing, Check, ShieldCheck, X } from 'lucide-react';

interface NotificationPermissionModalProps {
  isOpen: boolean;
  onAllow: () => void;
  onLater: () => void;
}

export function NotificationPermissionModal({
  isOpen,
  onAllow,
  onLater,
}: NotificationPermissionModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[3px]"
      onClick={onLater}
      role="dialog"
      aria-modal="true"
      aria-label="تفعيل الإشعارات والعمل في الخلفية"
    >
      <div
        className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onLater}
            aria-label="إغلاق"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mx-auto -mt-3 mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-lg shadow-emerald-500/25">
          <BellRing className="h-7 w-7 motion-safe:animate-pulse" strokeWidth={2} />
        </div>

        <h2 className="text-lg font-bold leading-snug text-slate-900 dark:text-slate-100">
          هل تسمح للتطبيق بإرسال الإشعارات والعمل في الخلفية؟
        </h2>

        <p className="mt-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
          ستصلك تنبيهات المهام والتحديثات فور حلول وقتها. على المتصفح تعمل الإشعارات طالما المتصفح مفتوح، وعند تثبيت التطبيق على Android أو الحاسوب يعمل Service Worker لاستقبال الإشعارات في الخلفية.
        </p>

        <div className="mt-4 flex items-center justify-center gap-1.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
          يمكنك إيقاف أو تشغيل الإشعارات في أي وقت من الإعدادات
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={onAllow}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl bg-gradient-to-l from-emerald-600 to-teal-600 px-4 py-2 text-sm font-bold text-white shadow-md shadow-emerald-500/25 transition-all hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
          >
            <Check className="h-4 w-4 shrink-0" strokeWidth={2.5} />
            سماح
          </button>
          <button
            type="button"
            onClick={onLater}
            className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            لاحقاً
          </button>
        </div>
      </div>
    </div>
  );
}
