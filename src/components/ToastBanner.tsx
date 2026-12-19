import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types';

interface ToastBannerProps {
  toast: ToastMessage | null;
  onClose: () => void;
}

export function ToastBanner({ toast, onClose }: ToastBannerProps) {
  if (!toast) {
    return null;
  }

  const toneBorder =
    toast.tone === 'success'
      ? 'border-emerald-200 dark:border-emerald-500/30'
      : toast.tone === 'error'
        ? 'border-red-200 dark:border-red-500/30'
        : 'border-slate-200 dark:border-slate-700';

  const Icon =
    toast.tone === 'success'
      ? CheckCircle2
      : toast.tone === 'error'
        ? AlertCircle
        : Info;

  const iconColor =
    toast.tone === 'success'
      ? 'text-emerald-600 dark:text-emerald-400'
      : toast.tone === 'error'
        ? 'text-red-600 dark:text-red-400'
        : 'text-slate-600 dark:text-slate-300';

  return (
    <div
      className="no-print fixed bottom-[72px] left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 lg:bottom-5"
      role="status"
      aria-live="polite"
    >
      <div
        className={`flex items-center justify-between gap-3 rounded-xl border bg-white px-4 py-3 text-slate-900 shadow-lg dark:bg-slate-900 dark:text-slate-100 ${toneBorder}`}
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <Icon className={`h-4.5 w-4.5 shrink-0 ${iconColor}`} strokeWidth={2.2} />
          <span className="truncate text-sm font-medium">{toast.text}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={toast.onAction}
              className="rounded-lg bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700 whitespace-nowrap"
            >
              {toast.actionLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق الإشعار"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
