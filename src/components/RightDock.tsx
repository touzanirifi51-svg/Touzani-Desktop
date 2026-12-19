import { useState } from 'react';
import {
  Check,
  Copy,
  FileText,
  ListChecks,
  Pause,
  Play,
  PlayCircle,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Star,
  Timer,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import {
  ALARM_SOUND_META,
  CATEGORY_META,
  CATEGORY_ORDER,
  POMODORO_PRESETS,
  PRIORITY_META,
  STATUS_META,
} from '../constants';
import type {
  AlarmSound,
  DockTab,
  FocusStats,
  PomodoroMode,
  Task,
  TaskCategory,
  TaskPriority,
  TaskStatus,
} from '../types';
import { pad2 } from '../utils/storage';

interface RightDockProps {
  isOpen: boolean;
  onClose: () => void;
  activeTab: DockTab;
  onTabChange: (tab: DockTab) => void;
  // Task Inspector
  selectedTask: Task | null;
  onUpdateTask: (id: string, patch: Partial<Task>) => void;
  onAddSubtask: (taskId: string, text: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onDeleteSubtask: (taskId: string, subtaskId: string) => void;
  onDuplicateTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onFocusTask: (id: string) => void;
  // Scratchpad
  scratchpad: string;
  onScratchpadChange: (val: string) => void;
  // Pomodoro
  pomodoroMode: PomodoroMode;
  pomodoroSecondsLeft: number;
  pomodoroRunning: boolean;
  focusTaskId: string | null;
  activeTasks: Task[];
  focusStats: FocusStats;
  onChangePomodoroMode: (mode: PomodoroMode) => void;
  onTogglePomodoro: () => void;
  onResetPomodoro: () => void;
  onSelectFocusTask: (id: string | null) => void;
  // Alarm Sound
  alarmSound: AlarmSound;
  onChangeAlarmSound: (sound: AlarmSound) => void;
  onPreviewSound: (sound: AlarmSound) => void;
}

export function RightDock({
  isOpen,
  onClose,
  activeTab,
  onTabChange,
  selectedTask,
  onUpdateTask,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
  onDuplicateTask,
  onDeleteTask,
  onFocusTask,
  scratchpad,
  onScratchpadChange,
  pomodoroMode,
  pomodoroSecondsLeft,
  pomodoroRunning,
  focusTaskId,
  activeTasks,
  focusStats,
  onChangePomodoroMode,
  onTogglePomodoro,
  onResetPomodoro,
  onSelectFocusTask,
  alarmSound,
  onChangeAlarmSound,
  onPreviewSound,
}: RightDockProps) {
  const [subtaskDraft, setSubtaskDraft] = useState('');

  if (!isOpen) {
    return null;
  }

  const totalDuration = POMODORO_PRESETS[pomodoroMode].minutes * 60;
  const progress = totalDuration > 0 ? (totalDuration - pomodoroSecondsLeft) / totalDuration : 0;
  const radius = 66;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - Math.min(1, Math.max(0, progress)));

  const mins = pad2(Math.floor(pomodoroSecondsLeft / 60));
  const secs = pad2(pomodoroSecondsLeft % 60);

  const handleAddSubtaskSubmit = () => {
    if (!selectedTask) {
      return;
    }
    const clean = subtaskDraft.trim();
    if (!clean) {
      return;
    }
    onAddSubtask(selectedTask.id, clean);
    setSubtaskDraft('');
  };

  return (
    <aside
      className="no-print fixed inset-y-0 left-0 z-40 flex w-full max-w-[360px] shrink-0 flex-col border-r border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900 sm:w-[340px] xl:static xl:w-[320px] xl:shadow-none"
      aria-label="اللوحة الجانبية للأدوات"
    >
      {/* Tab Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-3 py-2.5 dark:border-slate-800/80">
        <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-0.5 dark:bg-slate-800">
          <button
            type="button"
            onClick={() => onTabChange('focus')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'focus'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <Timer className="h-3.5 w-3.5" />
            تركيز
          </button>
          <button
            type="button"
            onClick={() => onTabChange('notes')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'notes'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            ملاحظات
          </button>
          <button
            type="button"
            onClick={() => onTabChange('inspector')}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              activeTab === 'inspector'
                ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-slate-100'
                : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
            }`}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            التفاصيل
          </button>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق اللوحة الجانبية"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'focus' && (
          <div className="flex flex-col">
            {/* Mode Switcher */}
            <div className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-800/80">
              {(['focus', 'short_break', 'long_break'] as PomodoroMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => onChangePomodoroMode(mode)}
                  className={`rounded-lg py-1.5 text-[11.5px] font-semibold transition-colors whitespace-nowrap ${
                    pomodoroMode === mode
                      ? 'bg-white text-emerald-700 shadow-sm dark:bg-slate-900 dark:text-emerald-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {POMODORO_PRESETS[mode].label}
                </button>
              ))}
            </div>

            {/* Circular Timer Ring */}
            <div className="relative mx-auto my-6 flex h-44 w-44 items-center justify-center">
              <svg className="h-full w-full -rotate-90" viewBox="0 0 160 160" aria-hidden="true">
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  strokeWidth="8"
                  className="stroke-slate-100 dark:stroke-slate-800"
                />
                <circle
                  cx="80"
                  cy="80"
                  r={radius}
                  fill="none"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className={`transition-all duration-300 ${
                    pomodoroMode === 'focus' ? 'stroke-emerald-500' : 'stroke-blue-500'
                  }`}
                />
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span
                  className="font-mono text-3xl font-semibold tracking-tight text-slate-900 tabular-nums dark:text-slate-100"
                  dir="ltr"
                >
                  {mins}:{secs}
                </span>
                <span className="mt-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {POMODORO_PRESETS[pomodoroMode].label}
                </span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={onTogglePomodoro}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
              >
                {pomodoroRunning ? (
                  <>
                    <Pause className="h-4 w-4" strokeWidth={2.2} />
                    إيقاف مؤقت
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4" strokeWidth={2.2} />
                    ابدأ الجلسة
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={onResetPomodoro}
                aria-label="إعادة ضبط المؤقت"
                title="إعادة ضبط المؤقت"
                className="flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {/* Linked Task Selector */}
            <div className="mt-6">
              <label className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-400">
                المهمة الحالية للتركيز
              </label>
              <select
                value={focusTaskId ?? ''}
                onChange={(e) => onSelectFocusTask(e.target.value || null)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="">بدون مهمة محددة</option>
                {activeTasks.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.text}
                  </option>
                ))}
              </select>
            </div>

            {/* Today's Focus Stats */}
            <div className="mt-5 flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-3 text-xs dark:border-slate-800 dark:bg-slate-800/50">
              <span className="text-slate-600 dark:text-slate-400">جلسات اليوم</span>
              <span className="font-mono font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                {focusStats.sessions} جلسة · {focusStats.totalMinutes} د
              </span>
            </div>

            {/* Alarm Sound Preference */}
            <div className="mt-6 border-t border-slate-100 pt-5 dark:border-slate-800/80">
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
                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium transition-colors whitespace-nowrap ${
                      alarmSound === s
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-500/40 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-400'
                    }`}
                  >
                    {ALARM_SOUND_META[s].label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'notes' && (
          <div className="flex h-full flex-col">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                دفتر الملاحظات السريعة
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums dark:text-slate-500">
                {scratchpad.length} حرف
              </span>
            </div>
            <textarea
              value={scratchpad}
              onChange={(e) => onScratchpadChange(e.target.value)}
              placeholder="اكتب أفكارك السريعة، أرقام الهاتف، أو ملخص اجتماعك هنا... يُحفظ تلقائياً."
              className="min-h-[380px] w-full flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-[13.5px] leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-slate-900"
            />
          </div>
        )}

        {activeTab === 'inspector' && (
          <div>
            {!selectedTask ? (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <SlidersHorizontal className="mb-3 h-7 w-7 text-slate-300 dark:text-slate-600" />
                <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
                  اختر أي مهمة لعرض تفاصيلها
                </p>
                <p className="mt-1 text-xs text-slate-400 dark:text-slate-500">
                  يمكنك إضافة خطوات فرعية وملاحظات وتعديل الوقت من هنا.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Title & Star */}
                <div className="flex items-start gap-2">
                  <textarea
                    rows={2}
                    value={selectedTask.text}
                    onChange={(e) => onUpdateTask(selectedTask.id, { text: e.target.value })}
                    aria-label="عنوان المهمة"
                    className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateTask(selectedTask.id, { starred: !selectedTask.starred })
                    }
                    aria-label={selectedTask.starred ? 'إزالة النجمة' : 'تمييز بنجمة'}
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                      selectedTask.starred
                        ? 'border-amber-200 bg-amber-50 text-amber-500 dark:border-amber-500/30 dark:bg-amber-500/15'
                        : 'border-slate-200 bg-white text-slate-400 hover:text-amber-500 dark:border-slate-700 dark:bg-slate-800'
                    }`}
                  >
                    <Star
                      className="h-4 w-4"
                      fill={selectedTask.starred ? 'currentColor' : 'none'}
                    />
                  </button>
                </div>

                {/* Metadata Grid */}
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      التاريخ
                    </span>
                    <input
                      type="date"
                      value={selectedTask.date}
                      onChange={(e) =>
                        onUpdateTask(selectedTask.id, {
                          date: e.target.value,
                          lastAlertedKey: undefined,
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      dir="ltr"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      وقت المنبه
                    </span>
                    <input
                      type="time"
                      value={selectedTask.time}
                      onChange={(e) =>
                        onUpdateTask(selectedTask.id, {
                          time: e.target.value,
                          lastAlertedKey: undefined,
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 font-mono text-xs text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                      dir="ltr"
                    />
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      الحالة
                    </span>
                    <select
                      value={selectedTask.status}
                      onChange={(e) => {
                        const status = e.target.value as TaskStatus;
                        onUpdateTask(selectedTask.id, { status, done: status === 'done' });
                      }}
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      {(['todo', 'in_progress', 'done'] as TaskStatus[]).map((s) => (
                        <option key={s} value={s}>
                          {STATUS_META[s].label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="block">
                    <span className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                      الأولوية
                    </span>
                    <select
                      value={selectedTask.priority}
                      onChange={(e) =>
                        onUpdateTask(selectedTask.id, {
                          priority: e.target.value as TaskPriority,
                        })
                      }
                      className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    >
                      {(['low', 'medium', 'high'] as TaskPriority[]).map((p) => (
                        <option key={p} value={p}>
                          {PRIORITY_META[p].label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="block">
                  <span className="mb-1 block text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    التصنيف
                  </span>
                  <select
                    value={selectedTask.category}
                    onChange={(e) =>
                      onUpdateTask(selectedTask.id, {
                        category: e.target.value as TaskCategory,
                      })
                    }
                    className="w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {CATEGORY_ORDER.map((c) => (
                      <option key={c} value={c}>
                        {CATEGORY_META[c].label}
                      </option>
                    ))}
                  </select>
                </label>

                {/* Subtasks Checklist */}
                <div className="border-t border-slate-100 pt-4 dark:border-slate-800/80">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
                      <ListChecks className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                      المهام الفرعية
                    </span>
                    <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                      {selectedTask.subtasks.filter((s) => s.done).length}/
                      {selectedTask.subtasks.length}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    {selectedTask.subtasks.map((sub) => (
                      <div
                        key={sub.id}
                        className="flex items-center gap-2 rounded-lg bg-slate-50 px-2.5 py-1.5 dark:bg-slate-800/60"
                      >
                        <button
                          type="button"
                          onClick={() => onToggleSubtask(selectedTask.id, sub.id)}
                          aria-label={sub.done ? 'إلغاء إنجاز الخطوة' : 'إنجاز الخطوة'}
                          className={`flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded border transition-colors ${
                            sub.done
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : 'border-slate-300 bg-white text-transparent dark:border-slate-600 dark:bg-slate-900'
                          }`}
                        >
                          <Check className="h-3 w-3" strokeWidth={2.8} />
                        </button>
                        <span
                          className={`flex-1 text-xs break-words ${
                            sub.done
                              ? 'text-slate-400 line-through dark:text-slate-500'
                              : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {sub.text}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteSubtask(selectedTask.id, sub.id)}
                          aria-label="حذف المهمة الفرعية"
                          className="text-slate-400 hover:text-red-500"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="mt-2 flex gap-1.5">
                    <input
                      type="text"
                      value={subtaskDraft}
                      onChange={(e) => setSubtaskDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleAddSubtaskSubmit();
                        }
                      }}
                      placeholder="إضافة خطوة فرعية..."
                      className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      onClick={handleAddSubtaskSubmit}
                      aria-label="إضافة خطوة"
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Task Notes */}
                <div className="border-t border-slate-100 pt-4 dark:border-slate-800/80">
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                    ملاحظات إضافية
                  </label>
                  <textarea
                    rows={4}
                    value={selectedTask.notes}
                    onChange={(e) => onUpdateTask(selectedTask.id, { notes: e.target.value })}
                    placeholder="تفاصيل، روابط، أو نقاط تذكير..."
                    className="w-full resize-none rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-emerald-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-100 dark:focus:bg-slate-900"
                  />
                </div>

                {/* Action Footer */}
                <div className="grid grid-cols-3 gap-1.5 border-t border-slate-100 pt-4 dark:border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => onFocusTask(selectedTask.id)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 py-2 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300"
                  >
                    <PlayCircle className="h-3.5 w-3.5" />
                    تركيز
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateTask(selectedTask.id)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white py-2 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    نسخ
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteTask(selectedTask.id)}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-red-200 bg-red-50 py-2 text-[11px] font-semibold text-red-700 hover:bg-red-100 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    حذف
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
