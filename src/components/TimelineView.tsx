import { Check, Clock, Flag, Star } from 'lucide-react';
import { CATEGORY_META, PRIORITY_META } from '../constants';
import type { Task } from '../types';
import { formatShortDate } from '../utils/storage';

interface TimelineViewProps {
  tasks: Task[];
  currentHHMM: string;
  selectedTaskId: string | null;
  onSelectTask: (id: string) => void;
  onToggleDone: (id: string) => void;
}

interface TimeGroup {
  id: string;
  title: string;
  rangeHint: string;
  tasks: Task[];
}

export function TimelineView({
  tasks,
  currentHHMM,
  selectedTaskId,
  onSelectTask,
  onToggleDone,
}: TimelineViewProps) {
  const timed = [...tasks]
    .filter((t) => Boolean(t.time))
    .sort((a, b) => a.time.localeCompare(b.time));
  const untimed = tasks.filter((t) => !t.time);

  const morning = timed.filter((t) => Number(t.time.slice(0, 2)) < 12);
  const afternoon = timed.filter((t) => {
    const h = Number(t.time.slice(0, 2));
    return h >= 12 && h < 18;
  });
  const evening = timed.filter((t) => Number(t.time.slice(0, 2)) >= 18);

  const groups: TimeGroup[] = [
    { id: 'morning', title: 'الفترة الصباحية', rangeHint: '00:00 – 11:59', tasks: morning },
    { id: 'afternoon', title: 'فترة الظهيرة والعصر', rangeHint: '12:00 – 17:59', tasks: afternoon },
    { id: 'evening', title: 'الفترة المسائية', rangeHint: '18:00 – 23:59', tasks: evening },
    { id: 'anytime', title: 'مهام مرنة بدون وقت محدد', rangeHint: 'أي وقت', tasks: untimed },
  ].filter((g) => g.tasks.length > 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <span className="flex items-center gap-2 font-medium">
          <Clock className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          الترتيب الزمني حسب وقت التنبيه
        </span>
        <span className="font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400" dir="ltr">
          {currentHHMM}
        </span>
      </div>

      {groups.map((group) => (
        <section
          key={group.id}
          className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/80 px-5 py-3 dark:border-slate-800/80 dark:bg-slate-800/40">
            <h3 className="text-[13.5px] font-bold text-slate-800 dark:text-slate-200">
              {group.title}
            </h3>
            <span className="font-mono text-[11.5px] text-slate-500 tabular-nums dark:text-slate-400" dir="ltr">
              {group.rangeHint}
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {group.tasks.map((task) => {
              const cat = CATEGORY_META[task.category];
              const prio = PRIORITY_META[task.priority];
              const isPast = Boolean(task.time) && !task.done && task.time < currentHHMM;
              const isSelected = task.id === selectedTaskId;

              return (
                <div
                  key={task.id}
                  onClick={() => onSelectTask(task.id)}
                  className={`flex cursor-pointer items-center gap-4 px-5 py-3.5 transition-colors ${
                    isSelected
                      ? 'bg-emerald-50/60 dark:bg-emerald-500/10'
                      : 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40'
                  }`}
                >
                  {/* Time slot column */}
                  <div className="w-[62px] shrink-0 text-left" dir="ltr">
                    {task.time ? (
                      <span
                        className={`font-mono text-sm font-semibold tabular-nums ${
                          task.done
                            ? 'text-slate-400 dark:text-slate-500'
                            : isPast
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {task.time}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
                    )}
                  </div>

                  {/* Done Checkbox */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleDone(task.id);
                    }}
                    aria-label={task.done ? 'إلغاء الإنجاز' : 'تحديد كمنجزة'}
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition-colors ${
                      task.done
                        ? 'border-emerald-600 bg-emerald-600 text-white'
                        : 'border-slate-300 bg-white text-transparent hover:border-emerald-500 dark:border-slate-600 dark:bg-slate-800'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" strokeWidth={2.8} />
                  </button>

                  {/* Task Content */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span
                        className={`truncate text-[14px] font-medium ${
                          task.done
                            ? 'text-slate-400 line-through dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.text}
                      </span>
                      {task.starred && (
                        <Star className="h-3.5 w-3.5 shrink-0 text-amber-500" fill="currentColor" />
                      )}
                    </div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11.5px] text-slate-500 dark:text-slate-400">
                      <span className={`inline-flex items-center gap-1 ${cat.textClass}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${cat.dotClass}`} aria-hidden="true" />
                        {cat.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={`inline-flex items-center gap-0.5 ${prio.textClass}`}>
                        <Flag className="h-3 w-3" />
                        {prio.label}
                      </span>
                      {task.date && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span>{formatShortDate(task.date)}</span>
                        </>
                      )}
                      {isPast && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-medium text-amber-700 dark:text-amber-400">
                            مضى الوقت
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
