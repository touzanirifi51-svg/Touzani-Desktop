import { useEffect } from 'react';
import { AlarmClock, Check, Clock3 } from 'lucide-react';
import { CATEGORY_META } from '../constants';
import type { Task } from '../types';

interface AlarmModalProps {
  task: Task | null;
  queueCount: number;
  onDismiss: () => void;
  onMarkDone: (taskId: string) => void;
  onSnooze: (taskId: string) => void;
}

export function AlarmModal({
  task,
  queueCount,
  onDismiss,
  onMarkDone,
  onSnooze,
}: AlarmModalProps) {
  useEffect(() => {
    if (!task) {
      return;
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [task, onDismiss]);

  if (!task) {
    return null;
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="alarm-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-2xl dark:border-slate-700 dark:bg-slate-900">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400">
          <AlarmClock className="h-7 w-7" strokeWidth={1.9} />
        </div>

        <h2 id="alarm-modal-title" className="text-xl font-bold text-slate-900 dark:text-slate-100">
          حان وقت المهمة
        </h2>

        <div className="mt-2 flex items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          {task.time && (
            <span className="font-mono font-medium text-emerald-700 tabular-nums dark:text-emerald-400" dir="ltr">
              {task.time}
            </span>
          )}
          <span aria-hidden="true">·</span>
          <span>{CATEGORY_META[task.category].label}</span>
        </div>

        <p className="mt-4 text-lg font-semibold leading-relaxed text-slate-800 break-words dark:text-slate-100">
          {task.text}
        </p>

        {queueCount > 0 && (
          <p className="mt-2 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            توجد {queueCount} {queueCount === 1 ? 'مهمة أخرى' : 'مهام أخرى'} بانتظار التنبيه
          </p>
        )}

        <div className="mt-7 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onDismiss}
            className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-emerald-600 px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
          >
            تم، حسناً
          </button>

          <button
            type="button"
            onClick={() => onMarkDone(task.id)}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-2 text-sm font-semibold text-emerald-800 transition-colors hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300 dark:hover:bg-emerald-500/25 whitespace-nowrap shrink-0"
          >
            <Check className="h-4 w-4" strokeWidth={2.2} />
            إنجاز الآن
          </button>

          <button
            type="button"
            onClick={() => onSnooze(task.id)}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 whitespace-nowrap shrink-0"
          >
            <Clock3 className="h-4 w-4" strokeWidth={2} />
            غفوة 5 د
          </button>
        </div>
      </div>
    </div>
  );
}
