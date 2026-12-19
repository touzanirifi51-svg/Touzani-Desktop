import { forwardRef, useState } from 'react';
import { Calendar, Clock, Flag, Folder, Plus } from 'lucide-react';
import { CATEGORY_META, CATEGORY_ORDER, PRIORITY_META } from '../constants';
import type { TaskCategory, TaskPriority } from '../types';
import { getDateKey } from '../utils/storage';

interface QuickAddBarProps {
  defaultCategory: TaskCategory | null;
  defaultStarred: boolean;
  onAdd: (payload: {
    text: string;
    time: string;
    date: string;
    priority: TaskPriority;
    category: TaskCategory;
    starred: boolean;
  }) => void;
  onEmptySubmit: () => void;
}

export const QuickAddBar = forwardRef<HTMLInputElement, QuickAddBarProps>(
  function QuickAddBar({ defaultCategory, defaultStarred, onAdd, onEmptySubmit }, ref) {
    const [text, setText] = useState('');
    const [time, setTime] = useState('');
    const [date, setDate] = useState(() => getDateKey());
    const [priority, setPriority] = useState<TaskPriority>('low');
    const [category, setCategory] = useState<TaskCategory>(defaultCategory ?? 'personal');

    const handleSubmit = () => {
      const trimmed = text.trim();
      if (!trimmed) {
        onEmptySubmit();
        return;
      }
      onAdd({
        text: trimmed,
        time,
        date,
        priority,
        category: defaultCategory ?? category,
        starred: defaultStarred || priority === 'high',
      });
      setText('');
      setTime('');
      setPriority('low');
    };

    const effectiveCategory = defaultCategory ?? category;

    return (
      <section
        aria-label="إضافة مهمة سريعة"
        className="no-print rounded-2xl border border-slate-200 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)] dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <input
            ref={ref}
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                handleSubmit();
              }
            }}
            placeholder="اكتب مهمة جديدة واضغط Enter..."
            aria-label="نص المهمة الجديدة"
            className="min-h-[42px] flex-1 rounded-xl border border-transparent bg-slate-50 px-3.5 py-2 text-[14.5px] text-slate-900 placeholder:text-slate-400 transition-colors focus:border-emerald-500 focus:bg-white focus:outline-none dark:bg-slate-800/70 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
          />

          <button
            type="button"
            onClick={handleSubmit}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4 shrink-0" strokeWidth={2.5} />
            إضافة
          </button>
        </div>

        {/* Inline metadata pickers */}
        <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 dark:border-slate-800/80">
          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
            <Calendar className="h-3.5 w-3.5 text-slate-400" />
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              aria-label="تاريخ المهمة"
              className="bg-transparent font-mono text-xs text-slate-700 focus:outline-none dark:text-slate-200"
              dir="ltr"
            />
          </label>

          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
            <Clock className="h-3.5 w-3.5 text-slate-400" />
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              aria-label="وقت التنبيه"
              title="وقت التنبيه (اختياري)"
              className="bg-transparent font-mono text-xs text-slate-700 focus:outline-none dark:text-slate-200"
              dir="ltr"
            />
          </label>

          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
            <Flag className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              aria-label="الأولوية"
              className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none dark:text-slate-200"
            >
              {(['low', 'medium', 'high'] as TaskPriority[]).map((p) => (
                <option key={p} value={p} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100">
                  أولوية {PRIORITY_META[p].label}
                </option>
              ))}
            </select>
          </label>

          <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-300">
            <Folder className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={effectiveCategory}
              onChange={(e) => setCategory(e.target.value as TaskCategory)}
              disabled={defaultCategory !== null}
              aria-label="التصنيف"
              className="bg-transparent text-xs font-medium text-slate-700 focus:outline-none disabled:opacity-70 dark:text-slate-200"
            >
              {CATEGORY_ORDER.map((cat) => (
                <option key={cat} value={cat} className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100">
                  {CATEGORY_META[cat].label}
                </option>
              ))}
            </select>
          </label>

          <span className="mr-auto hidden text-[11px] text-slate-400 dark:text-slate-500 xl:inline">
            اختصار: اضغط <kbd className="rounded border border-slate-200 px-1 font-mono text-[10px] dark:border-slate-700">N</kbd> للكتابة السريعة
          </span>
        </div>
      </section>
    );
  },
);
