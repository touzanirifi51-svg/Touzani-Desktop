import {
  Check,
  CheckCircle2,
  Clock,
  Flag,
  ListChecks,
  PlayCircle,
  Star,
  Trash2,
} from 'lucide-react';
import { CATEGORY_META, PRIORITY_META, STATUS_META } from '../constants';
import type { Task } from '../types';
import { formatShortDate } from '../utils/storage';

interface TaskTableViewProps {
  tasks: Task[];
  selectedTaskId: string | null;
  onSelectTask: (id: string) => void;
  onToggleDone: (id: string) => void;
  onToggleStar: (id: string) => void;
  onDelete: (id: string) => void;
  onFocusTask: (id: string) => void;
}

export function TaskTableView({
  tasks,
  selectedTaskId,
  onSelectTask,
  onToggleDone,
  onToggleStar,
  onDelete,
  onFocusTask,
}: TaskTableViewProps) {
  return (
    <>
      {/* Mobile Touch-Friendly Card List */}
      <div className="space-y-2.5 md:hidden">
        {tasks.map((task) => {
          const isSelected = task.id === selectedTaskId;
          const cat = CATEGORY_META[task.category];
          const prio = PRIORITY_META[task.priority];
          const st = STATUS_META[task.status];
          const subTotal = task.subtasks.length;
          const subDone = task.subtasks.filter((s) => s.done).length;
          const shortDate = formatShortDate(task.date);

          return (
            <article
              key={task.id}
              onClick={() => onSelectTask(task.id)}
              className={`rounded-2xl border bg-white p-3.5 transition-colors dark:bg-slate-900 ${
                isSelected
                  ? 'border-emerald-500 dark:border-emerald-500'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start gap-3">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleDone(task.id);
                  }}
                  aria-label={task.done ? `إلغاء إنجاز ${task.text}` : `إنجاز ${task.text}`}
                  aria-pressed={task.done}
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border-2 transition-colors ${
                    task.done
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-300 bg-white text-transparent dark:border-slate-600 dark:bg-slate-800'
                  }`}
                >
                  <Check className="h-4 w-4" strokeWidth={2.8} />
                </button>

                <div className="min-w-0 flex-1">
                  <p
                    className={`text-[15px] font-medium leading-snug break-words ${
                      task.done
                        ? 'text-slate-400 line-through dark:text-slate-500'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {task.text}
                  </p>

                  <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className={`inline-flex items-center gap-1 ${cat.textClass}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${cat.dotClass}`} aria-hidden="true" />
                      {cat.label}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={`inline-flex items-center gap-0.5 ${prio.textClass}`}>
                      <Flag className="h-3 w-3" strokeWidth={2} />
                      {prio.label}
                    </span>
                    {(task.time || shortDate) && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-mono font-medium tabular-nums ${
                            task.done
                              ? 'text-slate-400 dark:text-slate-500'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                          dir="ltr"
                        >
                          {task.time ? `${task.time}${shortDate ? ` · ${shortDate}` : ''}` : shortDate}
                        </span>
                      </>
                    )}
                    {subTotal > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 tabular-nums">
                          <ListChecks className="h-3 w-3" />
                          {subDone}/{subTotal}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div
                className="no-print mt-3 flex items-center justify-between border-t border-slate-100 pt-2 dark:border-slate-800/80"
                onClick={(e) => e.stopPropagation()}
              >
                <span className={`inline-flex items-center gap-1 text-xs font-semibold ${st.textClass}`}>
                  {task.status === 'done' ? (
                    <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={2.2} />
                  ) : (
                    <Clock className="h-3.5 w-3.5" strokeWidth={2.2} />
                  )}
                  {st.label}
                </span>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => onToggleStar(task.id)}
                    aria-label={task.starred ? `إزالة نجمة ${task.text}` : `تمييز ${task.text} بنجمة`}
                    className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                      task.starred
                        ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-500/15'
                        : 'text-slate-400 hover:bg-slate-100 dark:text-slate-500 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Star
                      className="h-4.5 w-4.5"
                      strokeWidth={2}
                      fill={task.starred ? 'currentColor' : 'none'}
                    />
                  </button>

                  {!task.done && (
                    <button
                      type="button"
                      onClick={() => onFocusTask(task.id)}
                      aria-label={`تركيز على ${task.text}`}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-emerald-50 hover:text-emerald-700 dark:text-slate-500 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-400"
                    >
                      <PlayCircle className="h-4.5 w-4.5" strokeWidth={2} />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onDelete(task.id)}
                    aria-label={`حذف ${task.text}`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 dark:text-slate-500 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-4.5 w-4.5" strokeWidth={2} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Desktop / Tablet Data Table */}
      <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 md:block">
        <table className="w-full min-w-[680px] border-collapse text-right">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/90 text-[12.5px] font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
              <th scope="col" className="w-[56px] px-4 py-3">
                إنجاز
              </th>
              <th scope="col" className="px-3 py-3">
                المهمة
              </th>
              <th scope="col" className="w-[100px] px-3 py-3">
                التصنيف
              </th>
              <th scope="col" className="w-[96px] px-3 py-3">
                الأولوية
              </th>
              <th scope="col" className="w-[132px] px-3 py-3">
                الموعد
              </th>
              <th scope="col" className="w-[126px] px-3 py-3">
                الحالة
              </th>
              <th scope="col" className="no-print w-[124px] px-4 py-3">
                إجراءات
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {tasks.map((task) => {
              const isSelected = task.id === selectedTaskId;
              const cat = CATEGORY_META[task.category];
              const prio = PRIORITY_META[task.priority];
              const st = STATUS_META[task.status];
              const subTotal = task.subtasks.length;
              const subDone = task.subtasks.filter((s) => s.done).length;
              const shortDate = formatShortDate(task.date);

              return (
                <tr
                  key={task.id}
                  onClick={() => onSelectTask(task.id)}
                  className={`group cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-emerald-50/60 dark:bg-emerald-500/10'
                      : 'hover:bg-slate-50/90 dark:hover:bg-slate-800/40'
                  }`}
                >
                  <td
                    className="px-4 py-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleDone(task.id)}
                      aria-label={task.done ? `إلغاء إنجاز ${task.text}` : `إنجاز ${task.text}`}
                      aria-pressed={task.done}
                      className={`flex h-6 w-6 items-center justify-center rounded-md border-2 transition-colors ${
                        task.done
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-300 bg-white text-transparent hover:border-emerald-500 dark:border-slate-600 dark:bg-slate-800'
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={2.8} />
                    </button>
                  </td>

                  <td className="px-3 py-3">
                    <div className="flex items-start gap-2">
                      <span
                        className={`text-[14px] font-medium leading-snug break-words ${
                          task.done
                            ? 'text-slate-400 line-through dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.text}
                      </span>
                    </div>
                    {(subTotal > 0 || task.notes.trim().length > 0) && (
                      <div className="mt-1 flex items-center gap-2.5 text-[11.5px] text-slate-500 dark:text-slate-400">
                        {subTotal > 0 && (
                          <span className="inline-flex items-center gap-1 tabular-nums">
                            <ListChecks className="h-3 w-3" />
                            {subDone}/{subTotal} فرعية
                          </span>
                        )}
                        {task.notes.trim().length > 0 && (
                          <span className="truncate max-w-[220px]">
                            {task.notes.trim()}
                          </span>
                        )}
                      </div>
                    )}
                  </td>

                  <td className="px-3 py-3">
                    <span className={`inline-flex items-center gap-1.5 text-[12.5px] font-medium ${cat.textClass}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${cat.dotClass}`} aria-hidden="true" />
                      {cat.label}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    <span className={`inline-flex items-center gap-1 text-[12.5px] font-medium ${prio.textClass}`}>
                      <Flag className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                      {prio.label}
                    </span>
                  </td>

                  <td className="px-3 py-3">
                    {task.time || shortDate ? (
                      <div className="flex flex-col text-[12px] leading-tight">
                        {task.time ? (
                          <span
                            className={`font-mono font-medium tabular-nums ${
                              task.done
                                ? 'text-slate-400 dark:text-slate-500'
                                : 'text-emerald-700 dark:text-emerald-400'
                            }`}
                            dir="ltr"
                          >
                            {task.time}
                          </span>
                        ) : null}
                        {shortDate && (
                          <span className="text-slate-500 dark:text-slate-400">{shortDate}</span>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400 dark:text-slate-500">—</span>
                    )}
                  </td>

                  <td className="px-3 py-3">
                    <span className={`inline-flex items-center gap-1 text-[12.5px] font-semibold whitespace-nowrap ${st.textClass}`}>
                      {task.status === 'done' ? (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                      ) : (
                        <Clock className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                      )}
                      {st.label}
                    </span>
                  </td>

                  <td
                    className="no-print px-4 py-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => onToggleStar(task.id)}
                        title={task.starred ? 'إزالة النجمة' : 'تمييز بنجمة'}
                        aria-label={task.starred ? `إزالة نجمة ${task.text}` : `تمييز ${task.text} بنجمة`}
                        className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors ${
                          task.starred
                            ? 'text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-500/15'
                            : 'text-slate-400 hover:bg-slate-100 hover:text-amber-500 dark:text-slate-500 dark:hover:bg-slate-800'
                        }`}
                      >
                        <Star
                          className="h-4 w-4"
                          strokeWidth={2}
                          fill={task.starred ? 'currentColor' : 'none'}
                        />
                      </button>

                      {!task.done && (
                        <button
                          type="button"
                          onClick={() => onFocusTask(task.id)}
                          title="التركيز على هذه المهمة بمؤقت بومودورو"
                          aria-label={`تركيز على ${task.text}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-emerald-50 hover:text-emerald-700 dark:text-slate-500 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-400"
                        >
                          <PlayCircle className="h-4 w-4" strokeWidth={2} />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onDelete(task.id)}
                        title="حذف المهمة"
                        aria-label={`حذف ${task.text}`}
                        className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:text-slate-500 dark:hover:bg-red-500/15 dark:hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={2} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
