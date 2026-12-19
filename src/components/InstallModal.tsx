import { useState } from 'react';
import { Download, Monitor, Smartphone, X } from 'lucide-react';
import type { InstallPlatform } from '../hooks/useDesktopInstall';

interface InstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultPlatform: InstallPlatform;
  canInstallNative: boolean;
  onNativeInstall: () => void;
}

export function InstallModal({
  isOpen,
  onClose,
  defaultPlatform,
  canInstallNative,
  onNativeInstall,
}: InstallModalProps) {
  const [tab, setTab] = useState<InstallPlatform>(defaultPlatform);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="تثبيت تطبيق Touzani"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 text-right shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-sm font-bold text-white"
              dir="ltr"
            >
              T.M
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
                تثبيت تطبيق Touzani
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                أيقونة مباشرة على سطح المكتب أو الشاشة الرئيسية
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

        {canInstallNative && (
          <button
            type="button"
            onClick={() => {
              onNativeInstall();
              onClose();
            }}
            className="mt-4 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
          >
            <Download className="h-4 w-4" />
            تثبيت مباشر الآن
          </button>
        )}

        {/* Platform tabs */}
        <div className="mt-4 grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
          {(
            [
              { id: 'windows', label: 'ويندوز', icon: Monitor },
              { id: 'android', label: 'أندرويد', icon: Smartphone },
              { id: 'ios', label: 'آيفون', icon: Smartphone },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Platform instructions */}
        <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-200">
          {tab === 'windows' && (
            <ol className="space-y-2 text-[13px]">
              <li>1. في متصفح <strong>Chrome</strong> أو <strong>Edge</strong> اضغط على أيقونة التثبيت في يمين شريط العنوان.</li>
              <li>2. أو افتح قائمة النقاط الثلاث <strong>(⋮)</strong> ثم اختر <strong>تثبيت Touzani</strong>.</li>
              <li>3. ستظهر أيقونة <strong>Touzani</strong> مباشرة على سطح المكتب ويعمل التطبيق كبرنامج مستقل.</li>
            </ol>
          )}
          {tab === 'android' && (
            <ol className="space-y-2 text-[13px]">
              <li>1. افتح الموقع من متصفح <strong>Google Chrome</strong>.</li>
              <li>2. اضغط على قائمة النقاط الثلاث <strong>(⋮)</strong> في الأعلى.</li>
              <li>3. اختر <strong>تثبيت التطبيق</strong> أو <strong>إضافة إلى الشاشة الرئيسية</strong>.</li>
            </ol>
          )}
          {tab === 'ios' && (
            <ol className="space-y-2 text-[13px]">
              <li>1. افتح الموقع من متصفح <strong>Safari</strong>.</li>
              <li>2. اضغط على زر <strong>المشاركة (Share)</strong> أسفل الشاشة.</li>
              <li>3. اختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong> ثم <strong>إضافة</strong>.</li>
            </ol>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-4 w-full rounded-xl border border-slate-200 bg-white py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
        >
          إغلاق
        </button>
      </div>
    </div>
  );
}
