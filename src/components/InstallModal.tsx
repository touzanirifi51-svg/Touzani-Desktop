import { useEffect, useState } from 'react';
import { CheckCircle2, Download, Laptop, Monitor, Share, Smartphone, X } from 'lucide-react';
import iphoneInstallGuideImg from '../assets/images/iphone_pwa_install_guide_1797682194255.jpg';
import { getPlatformLabel, type InstallPlatform } from '../hooks/useDesktopInstall';

interface InstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPlatform: InstallPlatform;
  canInstallNative: boolean;
  isInstalled?: boolean;
  onNativeInstall: () => void;
}

export function InstallModal({
  isOpen,
  onClose,
  defaultPlatform,
  canInstallNative,
  isInstalled = false,
  onNativeInstall,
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

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[3px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="تثبيت تطبيق Touzani"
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
                تحميل وتثبيت Touzani
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                تم اكتشاف جهازك: <strong className="text-indigo-600 dark:text-indigo-400">{getPlatformLabel(defaultPlatform)}</strong>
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
              className="mt-4 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-l from-blue-600 via-indigo-600 to-violet-600 px-4 py-2 text-sm font-bold text-white shadow-md shadow-indigo-500/25 transition-all hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
            >
              <Download className="h-4.5 w-4.5" />
              حمّل وثبّت التطبيق الآن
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
                className={`inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg px-1 text-[11px] font-semibold transition-colors ${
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
                اضغط على زر المشاركة ثم أضف إلى الشاشة الرئيسية
              </p>
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-700">
                <img
                  src={iphoneInstallGuideImg}
                  alt="شرح تثبيت التطبيق على iPhone من Safari عبر زر المشاركة ثم أضف إلى الشاشة الرئيسية"
                  className="h-auto w-full object-cover"
                />
              </div>
              <ol className="space-y-1.5 text-[13px] text-slate-600 dark:text-slate-300">
                <li>
                  <strong className="text-slate-900 dark:text-slate-100">1.</strong> افتح التطبيق من متصفح <strong>Safari</strong>.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-slate-100">2.</strong> اضغط على <strong>زر المشاركة (Share)</strong> الموضّح أسفل الشاشة.
                </li>
                <li>
                  <strong className="text-slate-900 dark:text-slate-100">3.</strong> اختر <strong>أضف إلى الشاشة الرئيسية</strong> ثم اضغط <strong>إضافة</strong>.
                </li>
              </ol>
            </div>
          )}

          {tab === 'android' && (
            <ol className="space-y-2 text-[13px]">
              <li>
                <strong>1.</strong> افتح الموقع من متصفح <strong>Google Chrome</strong>.
              </li>
              <li>
                <strong>2.</strong> اضغط على زر <strong>حمّل التطبيق</strong> بالأعلى أو قائمة النقاط الثلاث <strong>(⋮)</strong>.
              </li>
              <li>
                <strong>3.</strong> اختر <strong>تثبيت التطبيق</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong> لتعمل الإشعارات حتى في الخلفية.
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
                <strong>3.</strong> سيظهر تطبيق <strong>Touzani</strong> في شريط Dock ويمكنك تشغيله مباشرة.
              </li>
            </ol>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 min-h-[40px] w-full rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          إغلاق
        </button>
      </div>
    </div>
  );
}
