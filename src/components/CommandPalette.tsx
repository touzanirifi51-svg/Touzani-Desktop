import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Clock,
  Columns3,
  Download,
  Inbox,
  Moon,
  Plus,
  Printer,
  Search,
  Star,
  Sun,
  SunMedium,
  Table2,
  Timer,
} from 'lucide-react';
import { CATEGORY_META } from '../constants';
import type { SmartView, Task, ThemeMode, ViewMode } from '../types';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: Task[];
  theme: ThemeMode;
  pomodoroRunning: boolean;
  onQuickAdd: (text: string) => void;
  onSelectTask: (id: string) => void;
  onSelectSmartView: (view: SmartView) => void;
  onSelectViewMode: (mode: ViewMode) => void;
  onToggleTheme: () => void;
  onTogglePomodoro: () => void;
  onExport: () => void;
  onPrint: () => void;
}

interface CommandItem {
  id: string;
  group: string;
  label: string;
  hint?: string;
  icon: typeof Search;
  onSelect: () => void;
}

export function CommandPalette({
  isOpen,
  onClose,
  tasks,
  theme,
  pomodoroRunning,
  onQuickAdd,
  onSelectTask,
  onSelectSmartView,
  onSelectViewMode,
  onToggleTheme,
  onTogglePomodoro,
  onExport,
  onPrint,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    setQuery('');
    const t = window.setTimeout(() => inputRef.current?.focus(), 20);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  const items = useMemo<CommandItem[]>(() => {
    const q = query.trim().toLowerCase();
    const list: CommandItem[] = [];

    if (query.trim().length > 0) {
      list.push({
        id: 'quick-add',
        group: 'إجراء فوري',
        label: `إضافة مهمة: "${query.trim()}"`,
        icon: Plus,
        onSelect: () => {
          onQuickAdd(query.trim());
          onClose();
        },
      });
    }

    const actions: CommandItem[] = [
      {
        id: 'view-table',
        group: 'طرق العرض',
        label: 'عرض الجدول',
        hint: '1',
        icon: Table2,
        onSelect: () => {
          onSelectViewMode('table');
          onClose();
        },
      },
      {
        id: 'view-kanban',
        group: 'طرق العرض',
        label: 'عرض لوحة كانبان',
        hint: '2',
        icon: Columns3,
        onSelect: () => {
          onSelectViewMode('kanban');
          onClose();
        },
      },
      {
        id: 'view-timeline',
        group: 'طرق العرض',
        label: 'عرض الجدول الزمني',
        hint: '3',
        icon: Clock,
        onSelect: () => {
          onSelectViewMode('timeline');
          onClose();
        },
      },
      {
        id: 'view-analytics',
        group: 'طرق العرض',
        label: 'التحليلات ومعدلات الإنجاز',
        hint: '4',
        icon: BarChart3,
        onSelect: () => {
          onSelectViewMode('analytics');
          onClose();
        },
      },
      {
        id: 'nav-today',
        group: 'القوائم الذكية',
        label: 'الانتقال إلى: اليوم',
        icon: SunMedium,
        onSelect: () => {
          onSelectSmartView('today');
          onClose();
        },
      },
      {
        id: 'nav-scheduled',
        group: 'القوائم الذكية',
        label: 'الانتقال إلى: المجدولة',
        icon: CalendarClock,
        onSelect: () => {
          onSelectSmartView('scheduled');
          onClose();
        },
      },
      {
        id: 'nav-starred',
        group: 'القوائم الذكية',
        label: 'الانتقال إلى: المميزة بنجمة',
        icon: Star,
        onSelect: () => {
          onSelectSmartView('starred');
          onClose();
        },
      },
      {
        id: 'nav-all',
        group: 'القوائم الذكية',
        label: 'الانتقال إلى: جميع المهام',
        icon: Inbox,
        onSelect: () => {
          onSelectSmartView('all');
          onClose();
        },
      },
      {
        id: 'nav-done',
        group: 'القوائم الذكية',
        label: 'الانتقال إلى: المكتملة',
        icon: CheckCircle2,
        onSelect: () => {
          onSelectSmartView('completed');
          onClose();
        },
      },
      {
        id: 'action-pomodoro',
        group: 'أدوات سريعة',
        label: pomodoroRunning ? 'إيقاف مؤقت التركيز' : 'تشغيل مؤقت التركيز',
        icon: Timer,
        onSelect: () => {
          onTogglePomodoro();
          onClose();
        },
      },
      {
        id: 'action-theme',
        group: 'أدوات سريعة',
        label: theme === 'dark' ? 'التبديل للوضع النهاري' : 'التبديل للوضع الليلي',
        icon: theme === 'dark' ? Sun : Moon,
        onSelect: () => {
          onToggleTheme();
          onClose();
        },
      },
      {
        id: 'action-export',
        group: 'أدوات سريعة',
        label: 'حفظ نسخة احتياطية للفلاشة (JSON)',
        icon: Download,
        onSelect: () => {
          onExport();
          onClose();
        },
      },
      {
        id: 'action-print',
        group: 'أدوات سريعة',
        label: 'طباعة قائمة المهام',
        icon: Printer,
        onSelect: () => {
          onPrint();
          onClose();
        },
      },
    ];

    const filteredActions = q
      ? actions.filter((a) => a.label.toLowerCase().includes(q))
      : actions;

    list.push(...filteredActions);

    const matchingTasks = tasks
      .filter((t) =>
        q ? t.text.toLowerCase().includes(q) || t.notes.toLowerCase().includes(q) : true,
      )
      .slice(0, 8)
      .map<CommandItem>((task) => ({
        id: `task-${task.id}`,
        group: 'المهام',
        label: task.text,
        hint: task.time || CATEGORY_META[task.category].label,
        icon: task.done ? CheckCircle2 : Clock,
        onSelect: () => {
          onSelectTask(task.id);
          onClose();
        },
      }));

    list.push(...matchingTasks);
    return list;
  }, [
    query,
    tasks,
    theme,
    pomodoroRunning,
    onQuickAdd,
    onSelectTask,
    onSelectSmartView,
    onSelectViewMode,
    onToggleTheme,
    onTogglePomodoro,
    onExport,
    onPrint,
    onClose,
  ]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-slate-950/55 px-4 pt-[12vh] backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="لوحة الأوامر السريعة"
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
          <Search className="h-4.5 w-4.5 shrink-0 text-slate-400" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && items.length > 0) {
                items[0].onSelect();
              }
            }}
            placeholder="ابحث عن مهمة، أو نفّذ أمراً، أو اكتب مهمة جديدة..."
            className="flex-1 bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none dark:text-slate-100"
          />
          <kbd
            className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400"
            dir="ltr"
          >
            Esc
          </kbd>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-2">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={item.onSelect}
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-right text-sm text-slate-700 transition-colors hover:bg-emerald-50 hover:text-emerald-900 dark:text-slate-200 dark:hover:bg-emerald-500/15 dark:hover:text-emerald-200"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0 text-slate-400" strokeWidth={2} />
                  <span className="truncate font-medium">{item.label}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2 text-[11px] text-slate-400 dark:text-slate-500">
                  {item.hint && <span className="font-mono tabular-nums">{item.hint}</span>}
                  <span>{item.group}</span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
