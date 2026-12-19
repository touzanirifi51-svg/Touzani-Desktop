import { useState } from 'react';
import {
  Check,
  Clock,
  Flag,
  ListChecks,
  Star,
} from 'lucide-react';
import { CATEGORY_META, PRIORITY_META, STATUS_META } from '../constants';
import type { Task, TaskStatus } from '../types';
import { formatShortDate } from '../utils/storage';

interface KanbanViewProps {
  tasks: Task[];
  selectedTaskId: string | null;
  onSelectTask: (id: string) => void;
  onChangeStatus: (id: string, status: TaskStatus) => void;
  onToggleStar: (id: string) => void;
}

const COLUMNS: TaskStatus[] = ['todo', 'in_progress', 'done'];

export function KanbanView({
  tasks,
  selectedTaskId,
  onSelectTask,
  onChangeStatus,
  onToggleStar,
}: KanbanViewProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
      {COLUMNS.map((status) => {
        const colTasks = tasks.filter((t) => t.status === status);
        const meta = STATUS_META[status];
        const isOver = dragOverCol === status;

        return (
          <div
            key={status}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOverCol(status);
            }}
            onDragLeave={() => {
              setDragOverCol((curr) => (curr === status ? null : curr));
            }}
            onDrop={(e) => {
              e.preventDefault();
              const droppedId = e.dataTransfer.getData('text/plain') || draggingId;
              setDragOverCol(null);
              setDraggingId(null);
              if (droppedId) {
                onChangeStatus(droppedId, status);
              }
            }}
            className={`flex min-h-[380px] flex-col rounded-2xl border p-3 transition-colors ${
              isOver
                ? 'border-emerald-400 bg-emerald-50/50 dark:border-emerald-500/60 dark:bg-emerald-500/10'
                : 'border-slate-200 bg-slate-100/70 dark:border-slate-800 dark:bg-slate-900/50'
            }`}
          >
            {/* Column Header */}
            <div className="mb-3 flex items-center justify-between px-1.5">
              <div>
                <h3 className={`text-[13.5px] font-bold ${meta.textClass}`}>
                  {meta.label}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {meta.columnHint}
                </p>
              </div>
              <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                {colTasks.length}
              </span>
            </div>

            {/* Cards */}
            <div className="flex flex-1 flex-col gap-2.5">
              {colTasks.map((task) => {
                const cat = CATEGORY_META[task.category];
                const prio = PRIORITY_META[task.priority];
                const subTotal = task.subtasks.length;
                const subDone = task.subtasks.filter((s) => s.done).length;
                const isSelected = task.id === selectedTaskId;

                return (
                  <article
                    key={task.id}
                    draggable
                    onDragStart={(e) => {
                      setDraggingId(task.id);
                      e.dataTransfer.setData('text/plain', task.id);
                      e.dataTransfer.effectAllowed = 'move';
                    }}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDragOverCol(null);
                    }}
                    onClick={() => onSelectTask(task.id)}
                    className={`cursor-pointer rounded-xl border bg-white p-3.5 transition-all dark:bg-slate-900 ${
                      isSelected
                        ? 'border-emerald-500 shadow-sm dark:border-emerald-500'
                        : 'border-slate-200 hover:border-slate-300 dark:border-slate-800 dark:hover:border-slate-700'
                    } ${draggingId === task.id ? 'opacity-50' : 'opacity-100'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h4
                        className={`text-[13.5px] font-medium leading-snug break-words ${
                          task.done
                            ? 'text-slate-400 line-through dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.text}
                      </h4>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleStar(task.id);
                        }}
                        aria-label={task.starred ? 'إزالة النجمة' : 'تمييز بنجمة'}
                        className={`shrink-0 rounded p-0.5 transition-colors ${
                          task.starred
                            ? 'text-amber-500'
                            : 'text-slate-300 hover:text-amber-500 dark:text-slate-600'
                        }`}
                      >
                        <Star
                          className="h-3.5 w-3.5"
                          fill={task.starred ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>

                    {/* Clean unboxed metadata row */}
                    <div className="mt-2.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11.5px] text-slate-500 dark:text-slate-400">
                      <span className={`inline-flex items-center gap-1 ${cat.textClass}`}>
                        <span className={`h-1.5 w-1.5 rounded-full ${cat.dotClass}`} aria-hidden="true" />
                        {cat.label}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={`inline-flex items-center gap-0.5 ${prio.textClass}`}>
                        <Flag className="h-3 w-3" />
                        {prio.label}
                      </span>
                      {(task.time || task.date) && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums" dir="ltr">
                            <Clock className="h-3 w-3" />
                            {task.time || formatShortDate(task.date)}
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

                    {/* Quick status shift buttons (also accessible without mouse drag) */}
                    <div
                      className="no-print mt-3 flex items-center gap-1.5 border-t border-slate-100 pt-2.5 dark:border-slate-800/80"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {status !== 'todo' && (
                        <button
                          type="button"
                          onClick={() => onChangeStatus(task.id, 'todo')}
                          className="rounded-md px-2 py-1 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                        >
                          للانتظار
                        </button>
                      )}
                      {status !== 'in_progress' && (
                        <button
                          type="button"
                          onClick={() => onChangeStatus(task.id, 'in_progress')}
                          className="rounded-md px-2 py-1 text-[11px] font-medium text-blue-700 transition-colors hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-500/15"
                        >
                          بدء التنفيذ
                        </button>
                      )}
                      {status !== 'done' && (
                        <button
                          type="button"
                          onClick={() => onChangeStatus(task.id, 'done')}
                          className="mr-auto inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-emerald-700 transition-colors hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-500/15"
                        >
                          <Check className="h-3 w-3" strokeWidth={2.5} />
                          إنجاز
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}

              {colTasks.length === 0 && (
                <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-slate-300/80 px-4 py-10 text-center text-xs text-slate-400 dark:border-slate-700 dark:text-slate-500">
                  اسحب مهمة إلى هنا
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
